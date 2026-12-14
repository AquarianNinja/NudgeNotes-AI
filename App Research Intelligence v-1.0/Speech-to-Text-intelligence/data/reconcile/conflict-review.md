# Conflict-resolution review (WS12, adversarial pass)

Date: 2026-12-14. Reviewer scope: the field-conflict resolutions for the 42 models in `data/reconcile/conflicts.json` (487 conflicts), written by shards A, B and C in `data/overrides/conflicts-{A,B,C}.json`, `data/reconcile/conflict-resolutions-{A,B,C}.md` and `data/partials/WS12-conflicts{A,B,C}-sources.csv`.
Verdict: **PASS-WITH-FIXES**. 8 problems found and fixed: 7 field values changed (WhisperX weights_available and native_diarization, Cohere Transcribe 2 Nano openness, Flux English native_diarization, Whisper large-v2 language count, Whisper large-v3 release date, restored fact in VibeVoice-ASR-Streaming notes), 8 missing license_code values added for open-source decisions, and companion texts (notes, diarization_notes, weights_url) updated to match. No problem found in coverage, JSON types, enum values, route copies or source-id resolution.
Nothing was run or benchmarked. `scripts/merge_data.py` was not run, and no catalog, benchmark, registry or existing partial file was edited. Scratch files were kept outside the repo and deleted at the end.

## 1. Method

- **Coverage (check 4).** Parsed the three logs and matched every `(model, field)` pair, with multiplicity, against `conflicts.json`.
- **Types and enums (check 2).** For every override field: the JSON type is compared with the catalog field, enum values with the brief section 4.2 schema, and the field with the model's conflict list. Route overrides are diffed key by key against the catalog routes. Every cited source id is resolved against `data/source-registry.csv` and all `data/partials/*-sources.csv`.
- **Fact retention (check 2).** An automated scan of all free-text conflicts (notes, diarization/deprecation/hallucination notes, keyword_prompting, long_form, architecture, version, languages, parameters, license_weights) lists every source id and number on either side that is missing from the final text. Each of the 39 hits was read by hand.
- **Key decisions (check 1).** All 109 category, lifecycle, licence, openness, weights_available, commercial_use and language-count conflicts (103 distinct model/field pairs) were re-verified against the cited sources, re-opened on 2026-12-14:
  - Hugging Face Hub API (`/api/models/<id>`) for all 23 open-weight repos: licence tag, gating, sha, lastModified, language tags, safetensors parameter count and repo file list.
  - Model-card READMEs: Voxtral Mini 4B Realtime, Voxtral Mini 3B, Cohere Transcribe 2 and 2 Nano (plus both `config.json` files), MOSS-Transcribe-Diarize, Nemotron 3.5 ASR Streaming, Multitalker Parakeet, Whisper large-v2 and large-v3, Qwen3-ASR 0.6B and 1.7B, Parakeet Ultra, VibeVoice-ASR, Parakeet TDT v2 and v3, Canary-Qwen.
  - GitHub licence API for openai/whisper, QwenLM/Qwen3-ASR, OpenMOSS/MOSS-Transcribe-Diarize, mistralai/mistral-common, microsoft/VibeVoice, m-bain/whisperX and huggingface/transformers. Also the raw header of transformers `cohere_asr_v2/modeling_cohere_asr_v2.py` and the transformers `cohere_asr` directory.
  - WhisperX: README, `alignment.py` and PyPI JSON.
  - Mistral `llms.txt` model cards (Voxtral Mini Transcribe Realtime 26.02 and 3.0).
  - Zoom: speech-configuration.md and the developer changelog.
  - AssemblyAI: streaming speaker-diarization.md and llms/models.md.
  - ElevenLabs: models page and speech-to-text page.
  - Meta: dev.meta.ai docs overview.md, models.md, speech-to-text and pricing pages.
  - OpenAI: deprecations page (table parsed by column) and speech-to-text guide.
  - Cohere: docs transcribe.md.
  - Speechmatics: models.md.
  - Soniox: models page.
  - Gladia: models.md and pricing.
  - Google: Chirp 3 page.
  - Deepgram: AsyncAPI spec, Python SDK v2 client and CHANGELOG, skills SKILL.md, and the GitHub commit dates of the last two.
  - openai/whisper GitHub releases v20231106 and v20240930, and CHANGELOG.md.
- **Sample of the other decisions (check 1).** A seeded random sample (seed 20261214) of 80 of the 378 non-key conflicts (21%), plus a full pass over all capability-enum conflicts (streaming, batch, native_diarization, timestamps, punctuation_casing, language_detection, code_switching): 145 of the 378 non-key decisions (38%) in total. Values were checked against the pages above where the fact appears there (for example parameter counts against Hub safetensors totals, revision shas and dates against the Hub API, the Soniox model table, Meta file limits, Speechmatics feature parity and the Parakeet v3 chunked-streaming section).
- **Consistency (check 3).** Sibling and same-rule comparisons across shards for category, openness, lifecycle, native_diarization, streaming, language counts and release-date method. Board eligibility was simulated with `scripts/common.py` `eligibility()` (an import only, which writes nothing) for the records whose gating fields changed.
- **Not re-verified (blocked by the corporate filter, HTTP 503):** developers.deepgram.com (diarization page, models overview), mistral.ai/news/voxtral and dev.meta.ai/models/muse-voice-transcribe. The dev.meta.ai/docs/* pages were reachable.

## 2. Results by check

### Check 4: coverage
All 487 conflicts have a line: A 162, B 163, C 162, with no model in two shards and no missing pair. Extra lines are the logged consequential fields (Voxtral and Whisper large-v2 `routes`, and the shard C `license_code` and `deprecation_notes` rows) and this review's addenda.

### Check 2: types, enums, routes, sources
- 250 override fields before review (79 + 91 + 80). Every field keeps the catalog type and every enum value is valid. Shard C's `license_code` additions fill null fields.
- `routes` overrides:
  - mistralai/voxtral-mini-4b-realtime-2602: only route[0] `price_notes` changed. Route[3] (Mistral, from WS01C) already carried the deprecation, so "both Mistral routes" holds.
  - openai/whisper-large-v2: only route[0] and route[1] `price_notes` changed.
  - In both, every other route key is identical and in the same order.
- All cited source ids resolve. All three WS12 sources CSVs parse with the standard header.
- Fact-retention scan: 38 of 39 hits are re-wordings that keep the fact, for example "~2.07B" becoming "2,065,804,048", or a fact moved to `notes` (Flux sibling languages, the Zoom `whisper` model, the MOSS 14-language challenge scope). One real loss was fixed (fix F8).

### Check 1: key decisions
Confirmed on the live sources, except the 8 fixes below:
- **Licence fields (21 conflicts).** All Hub licence tags match: apache-2.0 (Voxtral 3B, Small and 4B; Qwen3-ASR 0.6B and 1.7B; MOSS; Cohere 03-2026, 2.0 and 2.0 Nano), mit (Phi-4-multimodal, VibeVoice x2, Whisper large-v3-turbo), cc-by-4.0 (Canary-Qwen, Parakeet v2 and v3, Parakeet Ultra), openmdw-1.1 (both Nemotron 3.5 models) and nvidia-open-model-license (Nemotron Speech Streaming en, Multitalker). The Whisper large-v2 and v3 HF tag (apache-2.0) versus README MIT contradiction is preserved, and the README line is confirmed.
- **Code licences.** MIT (openai/whisper, VibeVoice), Apache-2.0 (Qwen3-ASR, MOSS, mistral-common, transformers) and BSD-2-Clause (whisperX) are confirmed by the GitHub licence API.
- **Openness (14 conflicts).** All open-source decisions meet the brief rule (OSI licence on weights and code). One sibling inconsistency was fixed (F3).
- **Category (14 conflicts).** All 13 "ASR product with optional diarization stays dedicated-asr with native_diarization yes" decisions follow rule 2, and the vendor pages confirm that diarization is an option or mode:
  - Meta: PUSH_TO_TALK (default) / ENDPOINTING / DIARIZATION.
  - Speechmatics: "Speaker and channel".
  - ElevenLabs: diarization is one Scribe v3 feature.
  - AssemblyAI, Gladia and Google: an add-on or flag.
  - WhisperX -> asr+diarization-service is justified (README: "fast automatic speech recognition ... with word-level timestamps and speaker diarization"), but its companion fields were inconsistent (F1, F2).
- **Lifecycle (8 conflicts).** Confirmed:
  - Voxtral Mini 4B Realtime 2602 is GA. The weights have no deprecation, and only the Mistral API model is Deprecated 2026-10-31 and Retired 2027-04-30; the replacement, Realtime 3, is Public Preview with licence "Premier".
  - Whisper large-v2 is GA. whisper-1 shutdown is 2027-02-26, notice 2026-08-26.
  - Zoom en, en-pro and multilingual are GA. The changelog entry "general availability of Zoom AI Services" was published 2026-03-18, and the model table has no preview label.
  - Meta Muse Voice Transcribe is GA. "... Muse Voice Transcribe, and SAM ship production capabilities through Model API", and only Muse Wonder is in preview. GA is inferred, so medium confidence.
  - ElevenLabs scribe_v2 is GA ("Scribe v2 remains available").
  - Deepgram flux-general-en is GA. Not re-verifiable (blocked).
  - Also confirmed: gpt-4o-transcribe-diarize shutdown is Feb 26, 2027 (the shutdown date is the first column of the table).
- **commercial_use (14 conflicts).** All are "yes" for paid commercial APIs against WS05 "unknown" placeholders. Correct.
- **weights_available (1 conflict).** WhisperX, fixed (F1).
- **Language counts (30 conflicts).** Confirmed:

  | Model(s) | Count | Evidence |
  |---|---|---|
  | Voxtral 4B | 13 | 13 tags |
  | Voxtral 3B and Small | 8 | 8 tags and card list |
  | Qwen3-ASR | 52 | 30 + 22 |
  | Cohere x3 | 14 | 14 tags and docs |
  | Parakeet v3 and Ultra | 25 | |
  | Canary-Qwen | 1 | |
  | MOSS | 50+ | card; metadata has only en/zh, and 14 is the MLC-SLM scope |
  | Nemotron 3.5 ASR | 40 locales (19+13+8; 32 usable) | card; metadata has 35 codes |
  | Nemotron 3.5 30B | 40 | 40 tags |
  | VibeVoice-ASR | 50+ | 51 tags |
  | VibeVoice-ASR-Streaming | 10 | 10 tags |
  | Zoom multilingual | 10 languages / 12 locales | |
  | Meta | 25 | |
  | Flux multi | 10 | skills guide |
  | ElevenLabs | 90+ | |
  | Whisper large-v3 and turbo | 99 | 99 tags |
  | Multitalker | 1 (inferred) | the card states no language, and its training sets are English |

  One cross-shard inconsistency was fixed (F5).

### Check 1: sampled decisions
Of the 145 non-key decisions examined, 143 were confirmed. Two were changed:
- F6, a release-date method inconsistency found in the random sample.
- F4, from the capability-enum pass.

Spot-checks that matched the live pages:
- Hub safetensors totals (Cohere 2,065,804,048 / 2,147,302,279 / 456,018,823; Qwen 938,008,576 / 2,349,217,408; MOSS 908,513,280; VibeVoice 8,674,021,857; Voxtral 4,676,271,104 / 4,429,679,360) and revision shas and dates.
- Parakeet v3 release date 08/14/2025, and its chunked-streaming section, which gives `simulated`.
- Soniox stt-async-v6 "Async / Active".
- Meta file endpoint caps: 32 MB (HTTP 413) and 10 min (HTTP 400).
- Speechmatics Enhanced and Standard are "feature-identical".
- Whisper large-v3-turbo release v20240930.
- The ElevenLabs Scribe v3 / v3 Live split.

### Check 3: consistency across shards
- **Same rule for ASR-with-diarization products.** Applied identically in A, B and C (13 kept dedicated-asr). WhisperX is the only reclassification, and the decision is explicit and justified in the A log. The review aligned its companion fields with the category and with the precedent cascades (F1, F2).
- **Openness rule.** All three shards apply "OSI licence on weights and code = open-source". The Nano/2.0 sibling split is fixed (F3). The license_code gaps on A and B open-source records are fixed (F7).
- **Deepgram Flux.** B left en at `unknown` and C set multi to `no` on the same evidence. This is aligned to `no` (F4).
- **Whisper family.** Language count and release-date method are aligned (F5, F6).

## 3. Edits made (every edit)

| # | File | Model . field | Before -> after | Reason and evidence |
|---|---|---|---|---|
| F1 | overrides/conflicts-A.json | m-bain/whisperx . weights_available | false -> **true** (+ `weights_url` new: repo URL with the list of third-party downloads) | WhisperX ships no weights of its own, but every weight it needs is publicly downloadable (faster-whisper Whisper conversions, wav2vec2 aligners, pyannote community-1, gated) and it runs locally (README, alignment.py, PyPI re-read 2026-12-14). The precedent cascades in the same category (microsoft/notsofar1-baseline, chime8/nemo-dasr-baseline) carry `true`. With `false`, the `requires_local_artifact` gate in `scripts/common.py` excluded WhisperX from local-desktop, local-server, value-local and overall-production-local. Simulated: excluded -> eligible. |
| F2 | overrides/conflicts-A.json | m-bain/whisperx . native_diarization | no -> **yes** | Not a listed conflict, but a direct consequence of the category decision. It was the only `asr+diarization-service` record with `no`. Diarization is a built-in, optional stage (`--diarize`, `whisperx.diarize.DiarizationPipeline`, `assign_word_speakers`), and optional diarization is `yes` on every other ASR record. `diarization_notes` already says the weights are third-party pyannote. |
| F1/F2 | overrides/conflicts-A.json | m-bain/whisperx . notes | decision sentences rewritten | All earlier facts kept. The WS12 DECISION header now reads weights_available = true and native_diarization = yes, marked as revised by this review. |
| F3 | overrides/conflicts-A.json | coherelabs/cohere-transcribe-2.0-nano . openness | open-weight (kept) -> **open-source**; `license_code` null -> Apache-2.0 (Transformers cohere_asr_v2); notes sentence rewritten | Same conflict pair as the sibling coherelabs/cohere-transcribe-2.0, which shard C set to open-source. The Nano `config.json` declares model_type `cohere_asr_v2` (new source S-WS12CONFA-027), the same as 2.0. The Transformers `modeling_cohere_asr_v2.py` header reads "Copyright 2026 Cohere and the HuggingFace Inc. team ... Apache License, Version 2.0" (S-WS12CONFC-004, re-read). The card's "open-weight" wording is kept in notes. |
| F4 | overrides/conflicts-B.json | deepgram/flux-general-en . native_diarization | unknown (kept) -> **no**; `diarization_notes` "Flag stays unknown." replaced by the verdict and root cause | Aligned with deepgram/flux-general-multi (shard C, `no`). Evidence re-read 2026-12-14: the AsyncAPI spec (synced 2026-12-11) has no diarize parameter on /v2/listen; the SDK v2 `connect()` has none either; the Deepgram skills guide (2026-10-29) says Flux has "no diarization" and "Speaker labels and summaries are a Nova job" (S-WS11CLOUD3A-026). The contrary diarization page (S-WS01A-093, blocked) stays recorded. Likely root cause: its streaming diarize_model values (latest / v1) are /v1/listen parameters. The diarization board and rubric score are unchanged (both excluded / word-timestamp score). |
| F5 | overrides/conflicts-C.json | openai/whisper-large-v2 . languages | "98 (OpenAI guide ...); HF metadata 99" -> **"99 (HF card language metadata ...); ... OpenAI guide: 'Whisper supports 98 languages' ..."** | Rule 5 (official current list). The same family's large-v3 (shard B) and large-v3-turbo (shard C) use 99 from card metadata. The v2 card says the non-English training data "represents 98 different languages", plus English. The guide's 98 is kept in the text. |
| F6 | overrides/conflicts-B.json (+ partials/WS12-conflictsB-sources.csv S-WS12CONFB-005) | openai/whisper-large-v3 . release_date | 2023-11-07 -> **2023-11-06**; notes sentence rewritten | The openai/whisper GitHub release v20231106 (published 2023-11-06T18:16Z; CHANGELOG "large-v3 (#1761)") is the earliest official date. Shard C used the same rule for large-v3-turbo (v20240930). The HF repo was created a day later. |
| F7 | overrides/conflicts-A.json, conflicts-B.json | license_code of 8 records (Voxtral 4B Realtime, Qwen3-ASR-0.6B, Phi-4-multimodal [A]; MOSS, Voxtral Mini 3B, Whisper large-v3, Qwen3-ASR-1.7B [B]; plus Nano under F3) | null or "not re-verified" -> verified SPDX id + repo + source id | Shards A and B set openness `open-source` without recording the code licence the rule depends on; shard C recorded it for its four. Each value was re-checked on 2026-12-14 with the GitHub licence API (mistral-common, QwenLM/Qwen3-ASR, OpenMOSS, openai/whisper) or the Hub file list (Phi-4: MIT LICENSE and modeling_phi4mm.py in the repo). Sources: S-WS09-073, S-WS09-036, S-WS09-231, S-WS12CONFB-001, S-WS01A-114, S-WS09-030. |
| F8 | overrides/conflicts-C.json | microsoft/vibevoice-asr-streaming-7b . notes | the merged text dropped WS05's "technical report arXiv 2609.02812 (v1 2026-09-02, v2 2026-09-10)" | Restored with S-WS05-092 (check 2: keep every sourced fact). |
| - | partials/WS12-conflictsA-sources.csv | S-WS12CONFA-027 added | - | CohereLabs/cohere-transcribe-2.0-nano config.json (model_type cohere_asr_v2). |
| - | partials/WS12-conflictsB-sources.csv | S-WS12CONFB-005 added | - | openai/whisper release v20231106 (CHANGELOG large-v3). |
| - | reconcile/conflict-resolutions-{A,B,C}.md | affected rows | rows rewritten as "REVISED by WS12 conflict review"; "WS12 conflict review edits" section appended to each log | So that each log still has one current line per conflict. |

Override field counts after review: A 79 -> 87, B 91 -> 96 (release_date of large-v3 changed in place), C 80 -> 80 (two values changed). All three files are valid JSON, ASCII, and in their original indentation.

## 4. Decisions confirmed despite challenge (not changed)

- **WhisperX category** stays `asr+diarization-service` (not alignment and not os-engine). The A log states the decision prominently. The WS05 and WS06 report texts still need updating, and must now use weights_available **true** and native_diarization **yes**.
- **Voxtral Mini 4B Realtime** stays `dedicated-asr` (not audio-llm): the card and the Mistral model card list transcription only.
- **Cohere Transcribe 03-2026 language_detection** stays "no" (docs: "It doesn't detect the language automatically").
- **Gladia live diarization** is priced but undocumented, and AssemblyAI STT-3.7-Realtime's DER appears in models.md but not on the benchmarks page. Both contradictions are preserved correctly (pricing page re-read: "Live diarization", "Real-time 0.11 EUR/hr").
- **Parakeet TDT v3 streaming** `simulated` (new) is supported by the card's NeMo chunked-streaming script.

## 5. Follow-ups for the coordinator (fields outside the conflict list; not edited here)

1. **Openness catalog-wide.** One rule should be applied to all records. Shard B counted 70 open-source against 46 open-weight among permissive-licence records. Within the 42 models, coherelabs/cohere-transcribe-03-2026 stays `open-weight` although its weights are Apache-2.0 and its HF repo ships Cohere modelling code (`modeling_cohere_asr.py`; transformers also has `cohere_asr`). The repo is gated (auto), so the file headers could not be read (HTTP 401); `license_code` stays null.
2. **Category siblings.** These records outside the 42 still carry `asr+diarization-service` for ASR products with optional diarization, contrary to rule 2:
   - soniox/stt-async-v5 (while stt-async-v6 is dedicated-asr)
   - aws/transcribe
   - azure/speech-to-text
   - mistral/voxtral-mini-transcribe-3-0

   In the other direction, openmoss-team/moss-transcribe-diarize and microsoft/vibevoice-asr are `audio-llm` while their primary output is a speaker-attributed transcript from one joint model, and openmoss/moss-transcribe-diarize-pro is `asr+diarization-service`. None of this changes diarization-board eligibility, because all these records have native_diarization yes.
3. **Streaming siblings.** openai/whisper-large-v2 and nvidia/parakeet-tdt-0.6b-v2 stay `none`, while v3/turbo and Parakeet v3 are `simulated`. The v2 cards do not document chunked streaming (the Parakeet v2 card has no streaming section).
4. **deepgram/flux-general-multi lifecycle** is `unknown`, while flux-general-en is `GA`, on the same WS10 reading of the models overview (2026-12-13). Re-check both when developers.deepgram.com is reachable, together with the diarization page.
5. **Blocked sources, not re-verified today:**
   - Deepgram docs (nova-3 diarization_notes and notes, Flux lifecycle and diarization page).
   - mistral.ai/news (Voxtral 3B release date 2025-07-15; Voxtral 4B punctuation).
   - dev.meta.ai/models/muse-voice-transcribe.
6. **Route override freeze.** The `routes` overrides for Voxtral 4B Realtime and Whisper large-v2 freeze the 2026-12-14 route lists. Refresh them if a partial changes those routes.
