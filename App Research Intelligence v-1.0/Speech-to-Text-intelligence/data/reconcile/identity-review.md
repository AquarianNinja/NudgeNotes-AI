# WS12 identity review: adversarial check of the dedupe and orphan decisions (2026-12-14)

**Verdict: PASS-WITH-FIXES.** Three decisions were refuted and fixed:

1. The grok-voice-transcribe-2.0 merge would have replaced 8 fields of the verified record with older values.
2. One orphan id that should have been aliased was left as an orphan.
3. Two route enum values were invalid.

One convention deviation is logged for the coordinator but not changed. Every other alias, re-key, new record and override held up, sometimes with caveats that the batch logs already state. `scripts/merge_data.py` was **not** run. The shared catalog, benchmark, registry and existing partial files were **not** edited.

## 1. Method

- **Contract.** Sections 2 and 3 of `workstreams/_AGENT-BRIEF.md`, plus the WS12 decision rules in `workflows/scripts/stt-identity-and-conflicts-wf_2848b056-e0f.js`:
  - same = same weights or same vendor API model version;
  - new-record status is `official-verified` only if an official page confirms the model id.
- **Merge simulation.** Scratch scripts in `%TEMP%\stt-identity-review`, deleted at the end, copied the record-merge logic of `merge_data.py`: canon(), first non-empty scalar in partial-file order, key-matched route merge, list unions, and override application. The merge was run twice:
  - (a) with `model-aliases.json` only, giving each canonical record before the WS12 aliases;
  - (b) with all alias files, giving the merged result.
  
  For every canonical record touched by a WS12 alias, every field was compared between (a) and (b), overrides included. Every `routes`, `strengths` and `weaknesses` override was compared object by object with (a) and (b).
- **Structural checks across all files together:**
  - `model-aliases.json`, `data/aliases/*.json`, `data/rekeys/*.csv` and `data/overrides/*.json`;
  - the new records in `data/partials/WS12-orphans{A,B}-models.json`, against the WS11-cloud2b key set and the brief's enums;
  - the new sources CSVs: header, `source_type`, tier and id collisions;
  - every cited source id, resolved against the new CSVs or `data/source-registry.csv`.
- **Evidence re-opened on 2026-12-14** with curl `--ssl-no-revoke`:
  - Gemini 3.5 Transcribe model page and Gemini deprecations;
  - StepFun StepAudio 2.5 ASR model and pricing pages;
  - Reson8 models page;
  - Coval runner adapters: `reson8.py` and its commit history, `assemblyai.py`, `zoom.py`, `guava.py`, `polyai.py`, and the Coval dialog-owl-1.0 page;
  - WildASR-public `run_eval/eval.py` and `plans.json`;
  - FunASR `name_maps_from_hub.py`, plus the HF `funasr/paraformer-zh` config and configuration.json;
  - Picovoice speaker-diarization-benchmark `engine.py` and `requirements.txt`;
  - HumeAI `probe_decoder_memorization.py`;
  - CAFE arXiv 2411.13424v1 (abstract and PDF);
  - pyannoteAI models.md;
  - vendor pages: Sprag pricing.md and /v1/models, Yoob llms.txt, Saidwire pricing and changelog, Rime pricing, AirCaps limits and models, the Intron homepage and voice-ai page, AWS Bedrock pricing, ElevenLabs models, MS Learn MAI-Transcribe, AssemblyAI streaming model selection, Zoom speech configuration;
  - HF Hub API for 20 repos: Sortformer v2/v2.1, DiariZen v1/v2, distil-large-v3/v3.5, canary-1b/-flash/-v2, cohere-transcribe-2.0/-nano, Kimi-Audio base/instruct, higgs v1/v2, Qwen2-Audio-7B/-Instruct, wav2vec2-large-960h-lv60, Musci-ASR-qwen-1019-hf, funasr/paraformer-zh.
- **Not re-verified (blocked).** docs.sarvam.ai returned HTTP 503 from the corporate filter. For pages the batches already logged as blocked, the batches' registry snapshots were relied on and were not retried: deepgram.com, developers.deepgram.com, docs.together.ai, docs.grok.com/docs.x.ai, build.nvidia.com, poly.ai, dev.meta.ai model page and modelscope.cn.

## 2. Structural results (checks 2 to 4)

| check | result |
|---|---|
| Alias cycles, across all 6 alias files together | none (canon() walk from every key) |
| Id aliased to two different canonicals | none. 6 keys repeat with identical targets: reson8/reson8, nvidia/nemotron-asr-streaming, azure/speech-to-text, facebook/omniasr-llm-7b, openmoss-team/moss-transcribe-diarize-pro, bytedance/doubao-asr-1.0 |
| Alias target that is not a catalog id, new record or alias target | none. The targets of all 29 unique alias keys are catalog ids, or a new WS12 record for the alias added here |
| Contradiction with `model-aliases.json` | none. No WS12 key is re-mapped, and no WS12 target is aliased elsewhere |
| Re-keys | 82 rows in 5 files (71 unique benchmark ids). Header exact; every id exists in exactly one partial row. The 11 Coval grok rows appear in both dedupe-A and dedupe-C with the same target. 4 rows target ids with no record: mlc-slm-2026/baseline-vibevoice-lora (1), microsoft/azure-speech (2), facebook/wav2vec2-large-960h-lv60 (1). These are intentional, and those rows are never ranked |
| Overrides | all keys resolve to merged records and are already canonical. Field overlaps: reson8/resonant-1 (alias_of, routes) and nemotron-speech-streaming-en-0.6b (3 fields) are identical in dedupe-A and dedupe-B. assemblyai-stt-3-7-realtime `notes` is set by conflicts-A and dedupe-B; dedupe-B sorts later and keeps every conflicts-A sentence except the withdrawn "kept in one record" sentence (verified sentence by sentence) |
| Override routes | every route object is identical to the pre-alias catalog, except the intended changes: (1) deepgram/nova-3 Together `model_identifier` split, and the matching new route on nova-3-multi; (2) assemblyai-stt-3-7-realtime, where the Agent id is removed from 2 `model_identifier`s and the Agent price / Voice Focus are removed from `price_notes`. Every dropped route duplicates a kept one or belongs to another record that already holds it (scribe_v3_live, voxtral realtime-3-0 and qwen3-asr-flash-realtime keep their own routes) |
| Override strengths/weaknesses | items are copied exactly. The drops are only the stated ones: alias bookkeeping ("not a distinct model"), stale or contradicted items, and items about rows that were re-keyed away |
| New records | both files are valid JSON lists with 13 records. The key set equals WS11-cloud2b; musci also has a complete `local` object. Top-level enums are valid. All source ids resolve; the 66 new ids collide with nothing. Both sources CSVs parse with the exact header. File A uses CRLF and B uses LF, and both parse. **Two route `streaming` values were "unknown"** (fixed, see section 3) |
| Post-fix simulation | 373 models (379 − 19 aliased + 13 new). 48 orphan rows over 16 ids remain, down from 315 / 40, all of them intentional leaves or unversioned rows |

## 3. Refuted items and fixes

| # | item | problem found | fix (file) |
|---|---|---|---|
| R1 | xai/grok-voice-transcribe-2.0 → spacexai/grok-voice-transcribe-2.0 (dedupe-A) | The identity is correct: same API id on api.x.ai. The merge is not. The variant record sits in `WS01A-models.json`, which sorts before `WS11-cloud1-models.json`, so the first non-empty rule lets the older WS01A record win on 8 scalar fields of the official-verified WS11 record. dedupe-A restored only `notes` and `routes`. Without a fix, `confidence` would drop from high to medium, and `developer`, `version`, `deprecation_notes`, `languages`, `diarization_notes`, `keyword_prompting` and `long_form` would become the shorter WS01A texts. The weakness union would also add "Data-use, retention and residency terms not verified", which the WS11 record's verified ZDR, ToS and residency findings contradict. | `data/overrides/dedupe-A.json`: added those 8 fields to the existing spacexai/grok-voice-transcribe-2.0 patch, copied exactly from WS11-cloud1-models.json. Set `weaknesses` to the WS11 list, which drops the contradicted item plus two near-duplicates (Pipecat TTFS 1,126 ms and max speakers/duration, both already in WS11 items). `strengths` keeps the union. A raw diff confirmed only additions. Logged in `dedupe-A.md`. |
| R2 | mlc-slm-2026/moss-transcribe-diarize-team "leave" (orphans-B) | orphans-A created mlc-slm2/moss-transcribe-diarize-system at the same time as batch B ran, for the same system: MLC-SLM 2 Task 1 rank-1 team, Whisper-large-v3 + Qwen3-8B, Eval tcpMER 14.93, from the same organiser paper (arXiv 2609.27514 = S-WS07-016 = S-WS05-067). The reason given for "leave" ("unreleased challenge team system") is the same one used to create the record. This is the same pattern as the cake-by-vpbank → cake-vpbank alias. | `data/aliases/orphans-B.json`: added `mlc-slm-2026/moss-transcribe-diarize-team` → `mlc-slm2/moss-transcribe-diarize-system`, with an `_identity_review` note. B-WS07-054 duplicates B-WS05-872 and should be counted once. Like every challenge system, the record is never ranked. Logged in `orphans-B.md` and `orphans-A.md` (follow-up 1 done). |
| R3 | route `streaming` on intron/sahara-v2.5 (orphans-A) and sarvam/saaras-v3 (orphans-B) | Both were "unknown". The brief's route enum is native or none, and the catalog stores an unknown route mode as null. | Set to `null` in `data/partials/WS12-orphansA-models.json` and `WS12-orphansB-models.json`; a raw diff shows one line changed in each. The record-level `streaming: unknown` is valid and was kept. Logged in `orphans-A.md` and `orphans-B.md`. |
| R4 (not fixed) | Canonical-id convention | Four canonical ids that WS12 aliased into do not follow the section-3 convention: meta/omniasr_llm_7b (HF id facebook/omniasr-llm-7b), usefulsensors/moonshine-streaming (HF redirects to moonshine-ai/moonshine-streaming; orphans-B aliases the HF id onto it, the reverse of every other usefulsensors→moonshine-ai alias), google/gemini-3-pro (API id gemini-3-pro-preview) and google/gemini-3.6 (API id gemini-3.6-flash). Each is a pre-existing official-verified record whose notes already admit the deviation. The WS12 rule said to prefer the existing official-verified record, so the aliases themselves are correct. | **Not changed.** A rename alias would point at an id that is not a catalog id (check 2). It must also remove the reverse alias in the same edit, or canon() splits the ids. Examples: delete `moonshine-ai/moonshine-streaming` → `usefulsensors/...` from orphans-B.json before adding the reverse, and delete both `facebook/omniasr-llm-7b` entries (dedupe-A, orphans-B) before renaming meta/omniasr_llm_7b. This is left to the coordinator as one step. |

## 4. Decisions tested and not refuted

### 4.1 Aliases that merge records with rows or prices

There are 28 unique aliases before the one added in R2.

| alias (rows moved) | test | result |
|---|---|---|
| reson8/resonant-1-realtime (29), reson8/reson8 (10) → resonant-1 | Reson8 models page (re-read): "Requests without a model parameter are transcribed by resonant-1". Coval `realtime` sends no model. AssemblyAI's run (eval_date 2026-10) used default settings. | Holds. reson8/reson8 is medium confidence: the evaluator never names the model. dedupe-A and dedupe-B quote different run windows (2026-08-20..10-15 vs 2026-09-01..18); the rows say 2026-10. That does not change the result. |
| reson8/rumble-2-realtime (32) → rumble-2 | Coval `realtime-global` sends no model to api.global.reson8.dev, and its own code comment says "same model behind a US East edge". That conflicts with Coval's "Rumble-2" label and the documented resonant-1 default. However, on all 8 shared Coval WER datasets the global rows are 9–35% lower WER than the `realtime` (resonant-1) rows (for example pooled 1.699 vs 2.28), and final latency is 28 vs 145 ms. That mirrors AA's rumble-2-realtime vs resonant-1-realtime gap. | Holds (plausible). The pooled WER (1.699 vs 2.28) favours a different model behind the global edge, and latency alone could be the edge. Caveat for synthesis: Coval's Rumble-2 attribution rests on its display label, and the request carried no model parameter. |
| xai/grok-voice-transcribe-2.0 (1) | same API id | Identity holds; merge fixed in R1 |
| azure/speech-to-text (15) → microsoft/azure-transcribe | AssemblyAI and Indic DiarBench rows set no enhanced model. The 2 Picovoice 2023 rows are re-keyed away. Override routes compared. | Holds |
| zoom/scribe (11), zoom/scribe-live (18) → zoom-scribe-en | Coval `zoom.py` (re-read): `_zoom_model()` returns `zoom-scribe-en` for registry id `scribe`. Zoom doc: automatic selection never picks a premium model. | Holds. scribe-live is medium (price-inferred). |
| mistral/voxtral-mini-transcribe-3-0 (14), aws/transcribe (41) | namespace-equivalent ids; route overrides compared | Holds |
| qwen/qwen2-audio (50) → qwen2-audio-7b | WildASR `eval.py` (re-read): `if "qwen2-audio" in model_name: hf_model_id = "Qwen/Qwen2-Audio-7B"` via Qwen2AudioPretrainedClient. HF has a separate -Instruct repo, so the base is distinct and named. | Holds (the public code may differ from the code behind the paper). Nit: the inherited weakness "Evaluator did not state base vs Instruct" is literally true of the paper and was left. |
| usefulsensors/moonshine-tiny, -base (0 rows) | HF redirect, same sha | Holds |
| google/speech-to-text-legacy (1), google/speech-to-text-enhanced (2) → latest-long | Picovoice `engine.py` (re-read): `GoogleSpeechToTextEnhancedEngine` sends `model="latest_long", use_enhanced=True` | Holds |
| assemblyai/universal-streaming (11) | Coval `assemblyai.py` (re-read): `_SPEECH_MODEL_MAP` maps "universal-streaming" to "universal-streaming-english" | Holds (the pre-2026-05-26 caveat is kept on the record) |
| funasr/paraformer (1) → paraformer-zh | FunASR map (re-read): HF `paraformer` → funasr/paraformer-zh, and MS `paraformer` → iic/…paraformer-large (not SeACo). HF paraformer-zh `configuration.json` maps to that same MS id, and its config says `model: Paraformer`. | Holds. Both hubs' short name resolve to the record's checkpoint; only MS `paraformer-zh` is SeACo. |
| meta/muse-voice-transcribe, xai/grok-stt, nvidia/nemotron-asr-streaming (0–2 rows) | product label / NIM container of the same model | Holds. The NIM merge fills `local.vram_gb` with the NIM support-matrix GPU memory. That text is explicitly scoped to NIM, scoring does not read `vram_gb` (`derive_scores.py` uses `ram_gb` and `disk_size_mb`), so it was left. |
| google/gemini-3-pro-preview (51) → gemini-3-pro | WildASR `plans.json` (re-read) uses `gemini-3-pro-preview`; the target's merge_hint asks for this alias | Holds, with the stated risk that calls after 2026-03-09 were served by 3.1-pro-preview |
| google/gemini-3.5-transcribe-live (39) → gemini-3.5-transcribe | Google model page (re-read): one model, "Gemini 3.5 Transcribe", whose Versions list `gemini-3.5-transcribe` (Unary) and `gemini-3.5-transcribe-live` (Live API), "across its two endpoints" | Holds. Google itself presents one model with two endpoints, unlike the separate gemini-transcribe-1 / -live-1 records. |
| stepfun/stepaudio-2.5-asr-stream (18) | StepFun model page (re-read): "StepAudio 2.5 ASR offers two access methods… (model stepaudio-2.5-asr) and … WebSocket streaming (model stepaudio-2.5-asr-stream)". Pricing $0.05/h vs $0.40/h matches the record's two routes. | Holds |
| bytedance/doubao-asr-1.0 (7), mlc-slm-2026/cake-by-vpbank (1), openmoss-team/moss-transcribe-diarize-pro (4), facebook/omniasr-llm-7b (9), google/gemini-3.6-flash (1), moonshine-ai/moonshine-streaming (1, re-keyed anyway) | record notes and merge_hints, row labels | Holds. For the id convention, see R4. |

### 4.2 New records (13)

| record | test | result |
|---|---|---|
| sprag/rhythm | pricing.md: Rhythm $0.075/h batch, realtime "25% over the batch rates". /v1/models lists `rhythm`, owned_by sprag. | Holds: official-verified, prices correct |
| yoob/yoob-asr-turbo-v1 | llms.txt: Turbo $0.15/h files, $0.40/h live; id `yoob-asr-turbo-v1` | Holds |
| saidwire/saidwire-en-2026-10-30 | pricing: $0.25/audio hour (streaming and files). Changelog: "Model saidwire-en version 2026-10-30". | Holds. The id is pinned to the build that Coval keys. |
| rime/stt | pricing: Rime STT $0.002/min Flex (route $0.12/h); no model ids exist | Holds (programme slug, like reverie/stt) |
| aircaps/aircaps-live-1 | limits: "AirCaps AI Live-1 $0.20"; models page names the id | Holds |
| guava/daytona-stt, polyai/dialog-owl-1.0 | Coval `guava.py` default `daytona-stt`; `polyai.py` default `dialog-owl-1.0` and Owl WebSocket host; Coval Owl page measured 2026-11-22..26 | Holds as leaderboard-only, low confidence, no prices |
| amazon/nova-2-pro | Bedrock pricing lists "Amazon Nova 2 Pro (Preview)"; no AWS page shows the model id | Holds as leaderboard-only and preview. The per-hour price is correctly null. |
| musci-research/musci-asr-qwen-1019-hf | HF API: sha 90caacb671…, created 2026-10-27, apache-2.0, not gated, base_model Musci-ASR-qwen-1019 | Holds |
| intron/sahara-v2.5, intron/sahara-v2 | homepage promotes "Sahara v2.5"; voice-ai page names "Sahara-v2" with its version history | Holds. Both are low confidence, and the API exposes no version parameter. v2 lifecycle is unknown and probably superseded. Route enum fixed (R3). |
| sarvam/saaras-v3 | WS01B snapshot S-WS01B-065 ("saaras:v4 default (v3 legacy)"); docs.sarvam.ai blocked on 2026-12-14 | Holds: not re-verified (blocked). Route enum fixed (R3). |
| mlc-slm2/moss-transcribe-diarize-system | organiser paper; same pattern as cake-vpbank | Holds. It is the target of the R2 alias. |

### 4.3 Re-keys (20 decisions, 71 unique rows)

The following were confirmed from the re-opened evidence:

- **pyannote 3.1 (4 rows).** `engine.py` uses `checkpoint_path="pyannote/speaker-diarization-3.1"`, and `requirements.txt` pins `pyannote.audio==3.1.1`.
- **kimi-audio-7b → -Instruct and moonshine-streaming-medium (1 row each).** `probe_decoder_memorization.py` lines 71 and 91.
- **B-WS06-105 → whisper-large-v3 ("probable").** The CAFE v1 PDF introduction reads "By upgrading to the Whisper large-v3 model … led to … WER of 0.538" and §4 "we upgraded to the Whisper large-v3 model". Note that the arXiv abstract field says only "Whisper large-v2,3".
- **Coval grok rows (11).** These rest on xai.py sending no model, and on 1.0's end of life on 2026-10-02.
- **Checked against row model_revision and notes:** AssemblyAI Agent rows (8, model_revision names the Agent id), nova-3-multi (11), DiariZen v2 (7), higgs v2 (1), omniasr ambiguous record (1), vibevoice baseline (1), the Azure, Whisper, wav2vec2 and Sarvam re-keys of orphans-A (10), and the Picovoice Azure, Gladia Voxtral and Speechmatics re-keys of orphans-B (12).

No re-key conflicts with another file, and none moves a row twice.

### 4.4 Distinct, leave and uncertain decisions sampled (18 of about 55)

Confirmed by re-opened evidence:

- **HF repos with separate shas and dates:** Sortformer v2 (CC-BY-4.0) vs v2.1 (other); DiariZen 2025-04-15 vs 2025-12-09; distil-large-v3 vs v3.5; canary-1b / -flash / -v2; cohere-transcribe-2.0 vs -nano; Kimi-Audio base vs Instruct; higgs v1 vs v2; Qwen2-Audio-7B vs -Instruct.
- **Separate vendor ids:**
  - ElevenLabs: scribe_v2, scribe_v2_realtime, scribe_v3 and scribe_v3_live, with "Scribe v2 remains available" and "Scribe v2 Realtime remains available";
  - AssemblyAI: three STT-3.7 speech_model values;
  - MS Learn: MAI-Transcribe-2 and -2.5;
  - Zoom: zoom-scribe-en vs -en-pro.
- **Route fixes:** voxtral-mini-transcribe-3-0 vs realtime-3-0 and qwen3-asr-flash vs -realtime (each realtime record keeps its own route).
- **Leaves:** pyannoteai/hosted-api (docs list precision-3, precision-2, community-1 and live-1, with no precision-1), and the 5 aggregate ids (excluded_records).
- **mlc-slm-2026/moss-transcribe-diarize-team:** refuted (R2).

## 5. Notes for the coordinator and synthesis

- **Count once.** These pairs are the same datapoint, and `merge_data.py` keeps both because the evaluator and subset strings differ:
  - B-WS07-054 = B-WS05-872 (now on one record);
  - B-WS07-055 = B-WS05-874;
  - B-WS07-052 = B-WS05-847;
  - B-WS07-048 = B-WS05-838;
  - B-WS07-045 = B-WS05-826;
  - B-WS07-141 = B-WS03-1798;
  - B-WS01A-019 = B-WS03-3167;
  - B-WS01A-042 = B-WS03-3314;
  - B-WS05-877 = B-WS07-056.
- **Still without a record:** facebook/wav2vec2-large-960h-lv60 (1 Svarah row; a real HF checkpoint, sha 8e7d14742e, apache-2.0; dedupe-C recommends a record), microsoft/azure-speech (7 rows of unknown generation) and mlc-slm-2026/baseline-vibevoice-lora (2 rows; challenge baseline, not ranked).
- **Whole-field overrides.** The routes, strengths and weaknesses overrides replace the whole field. Re-run a merge simulation if any partial feeding these records changes: nova-3, nova-3-multi, resonant-1, rumble-2, grok-voice-transcribe-2.0, zoom-scribe-en, amazon/transcribe, voxtral-mini-transcribe-3-0, scribe_v3, stt-3-7-realtime, azure-transcribe, speech-to-text, latest-long, universal-streaming-english, qwen3-asr-flash and paraformer-zh.
- **Synthesis caveats:**
  - Reson8 Rumble-2 attribution of the Coval `realtime-global` rows (section 4.1).
  - WildASR Gemini 3 Pro timing.
  - zoom/scribe-live mapping inferred from price.
  - reson8/reson8 at medium confidence.
  - Price contradictions, where the route price follows the vendor and AA's figure is AA's own normalisation: AA vs vendor for Sprag ($0.30 vs $0.075/h) and Yoob ($0.10 vs $0.15/$0.40), and AA's $0.18/h for the StepFun stream vs StepFun's $0.40/h.

## 6. Edit log

| file | change |
|---|---|
| `data/overrides/dedupe-A.json` | spacexai/grok-voice-transcribe-2.0: added `developer`, `confidence`, `version`, `deprecation_notes`, `languages`, `diarization_notes`, `keyword_prompting`, `long_form` and `weaknesses`, copied exactly from WS11-cloud1-models.json (R1). Additions only. |
| `data/aliases/orphans-B.json` | added alias `mlc-slm-2026/moss-transcribe-diarize-team` → `mlc-slm2/moss-transcribe-diarize-system` and an `_identity_review` note (R2) |
| `data/partials/WS12-orphansA-models.json` | intron/sahara-v2.5 route `streaming` "unknown" → null (R3). One line. |
| `data/partials/WS12-orphansB-models.json` | sarvam/saaras-v3 route `streaming` "unknown" → null (R3). One line. |
| `data/reconcile/dedupe-A.md`, `orphans-A.md`, `orphans-B.md` | appended an "Identity review amendment" section describing the changes above |
| `data/reconcile/identity-review.md` | this file |
