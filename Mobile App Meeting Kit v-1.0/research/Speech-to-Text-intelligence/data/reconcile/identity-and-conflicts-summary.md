# Identity and conflict reconciliation (WS12): final summary

Date: 2026-12-14. This is the final merge step of the identity and conflicts workflow. All WS12 alias, re-key, override and partial files were validated: they parse, and no syntax fixes were needed. `python -I scripts/merge_data.py`, `scripts/dedupe_candidates.py` and `scripts/derive_scores.py --check` were run. The field conflicts created by the merge were resolved, and the merge was re-run. Nothing was benchmarked. No vendor service was called in this step.

## 1. Final stats (merge of 2026-12-14, after all WS12 files)

| measure | before WS12 (merge 2026-12-13 23:57) | after WS12 | note |
|---|---|---|---|
| Models (one record per underlying model) | 379 | **371** | 21 variant records folded into canonicals (31 unique alias keys in `data/aliases/`, plus the 27 in `model-aliases.json`); 13 new records |
| By verification status | 373 official-verified / 6 leaderboard-only | 362 / 9 | new leaderboard-only: guava/daytona-stt, polyai/dialog-owl-1.0, amazon/nova-2-pro, mlc-slm2/*; reson8/reson8 merged away |
| Cloud ASR, official-verified, not retired (spec target ≥ 30) | 172 | **166** (151 not deprecated) | PASS. 164 if the 10 `count_as_distinct_model: false` records are left out (section 5, item 2) |
| Local ASR, downloadable, official-verified (spec target ≥ 10) | 151 | **147** | PASS. 140 without the non-distinct records |
| Benchmark rows | 7,183 | 7,183 | 15 exact duplicates dropped; **81 row re-keys applied** (71 WS12 dedupe/orphan + 10 post-merge) |
| Sources (unique URLs) | 1,985 | 2,059 | +74 from the WS12 partials (conflicts A/B/C, orphans A/B); 0 missing source ids |
| Records excluded (not-found) | 9 | 9 | aggregate/ffasr-15-leading-systems, anonymous/commercial-engine-2023, chime-8-dasr/participants, dns-challenge-2022/personalized-track-entries, facebook/wav2vec2, facebook/wav2vec2-(variant-per-paper), funasr/paraformer-zh-small, multiple-(4-asr-systems), openai/whisper-(variant-per-paper) |
| Field conflicts | 487 on 42 models | 666 on 58 models | **all decided**: 487 by shards A/B/C plus the review, and 179 post-merge entries (167 new plus 12 repeats of decided pairs) in `conflict-resolutions-postmerge.md` |
| Override fields | 0 | 381 in 7 files | conflicts-A 87, -B 96, -C 80, -postmerge 54; dedupe-A 19, -B 25, -C 20 |
| Orphan benchmark rows | 315 rows / 40 ids | **48 rows / 16 ids** | every id is a documented leave, uncertain or record-less re-key target (section 3) |
| Display-name duplicates | 2 | **0** | |
| Shared provider routes | 7 | **1** | legitimate (section 3) |
| Dedupe candidate pairs (`dedupe_candidates.py`) | 105 | 86 | 85 were already adjudicated by dedupe A/B/C. The 1 new pair (intron/sahara-v2 vs -v2.5) is distinct: separate vendor version names, confirmed by the identity review |

By category: dedicated-asr 238, audio-llm 56, diarization 26, preprocessing 17, asr+diarization-service 12, alignment 8, vad 8, os-engine 6.

## 2. What changed

- **Aliases.** 31 unique WS12 alias keys, none contradicting another file or `model-aliases.json`, and no cycles. Among them:
  - Reson8 realtime labels go to resonant-1 / rumble-2.
  - Zoom `scribe` and `scribe-live` go to zoom-scribe-en.
  - `aws/transcribe` goes to amazon/transcribe, and `azure/speech-to-text` to microsoft/azure-transcribe.
  - The Google V1 configuration labels go to speech-to-text / latest-long.
  - Namespace twins: mistral→mistralai, xai→spacexai, usefulsensors→moonshine-ai.
  - The NIM name nemotron-asr-streaming goes to the HF model.
  - Orphan labels: gemini-3-pro-preview, gemini-3.5-transcribe-live, stepaudio-2.5-asr-stream, doubao-asr-1.0, MLC-SLM 2 team systems.

  The 2 post-merge aliases are soniox/realtime → soniox/stt-rt-v5 and ms-notsofar1-baseline → microsoft/notsofar1-baseline. Both are WS11 alias records whose own notes and `alias_of` already resolved them. The candidate list missed them because the ids share no tokens.
- **New records (13).** From the orphan batches, each verified on an official page or marked leaderboard-only: sprag/rhythm, yoob/yoob-asr-turbo-v1, saidwire/saidwire-en-2026-10-30, rime/stt, aircaps/aircaps-live-1, intron/sahara-v2.5, intron/sahara-v2, sarvam/saaras-v3, musci-research/musci-asr-qwen-1019-hf, amazon/nova-2-pro, guava/daytona-stt, polyai/dialog-owl-1.0, mlc-slm2/moss-transcribe-diarize-system.
- **Row re-keys (81 unique).** Examples: AssemblyAI Agent rows to -realtime-agent; Nova-3 Multi; DiariZen v2; the Coval grok rows to grok-voice-transcribe-2.0; pyannote 3.1; the Picovoice, Gladia and Speechmatics label rows; and, post-merge, the AssemblyAI 'Soniox Realtime' streaming rows B-WS05-711..720 moved from the WS05 bundle soniox/stt-async-v5 to soniox/stt-rt-v5.
- **Conflict decisions with the largest effect:**
  - Shards and review:
    - WhisperX is an asr+diarization-service with weights_available true and native_diarization yes.
    - Voxtral Mini 4B Realtime is GA and open-source (only the hosted API model is deprecated).
    - Qwen3-ASR, Phi-4-multimodal, both Cohere Transcribe 2 models, MOSS, Voxtral 3B and Whisper large-v3 are open-source under the brief's OSI rule.
    - Zoom en, en-pro and multilingual are GA; Muse Voice Transcribe is GA (medium confidence).
    - Deepgram Flux en and multi have native_diarization no.
    - Whisper large-v2 covers 99 languages; Whisper large-v3 was released 2023-11-06.
  - Post-merge: no canonical capability, lifecycle, licence or verification value was changed by a merge. Merged variant facts were appended to notes and diarization/long-form text. Facts about another record were moved there (Voxtral realtime diarization).
- **Duplicate fixes after the merge.**
  - soniox/stt-async-v5 is narrowed to the async model: the stt-rt-v5 route is dropped, streaming is none, and the category is dedicated-asr per rule 2.
  - The duplicated stt-rt-v6 route is removed from soniox/stt-async-v6, as shard B asked.

## 3. Checks

- **Shared routes.** 1 remains, `Replicate (openai/whisper legacy multi-size version) :: openai/whisper:30414ee7...`, on openai/whisper-tiny, -base and -medium. It is legitimately distinct: one Replicate legacy version hash serves three different checkpoints, selected with the input `model`. The others were resolved:
  - `reson8 :: resonant-1` and `rumble-2`: aliases.
  - `soniox :: stt-rt-v5`: alias.
  - `soniox :: stt-rt-v6`: route fix.
  - `meta :: muse-voice-transcribe-1.0`: alias (dedupe-C).
  - `alibaba-cloud-model-studio :: qwen3-asr-flash-realtime`: route fix (dedupe-C).
- **Display-name duplicates:** none. Both grok pairs (xai/spacexai grok-voice-transcribe-2.0 and grok-stt) were merged.
- **Orphan ids (48 rows):**

  | id | rows | status (log) |
  |---|---|---|
  | aggregate/ffasr-15-leading-systems | 9 | leave: an aggregate, excluded record (orphans-A) |
  | pyannoteai/hosted-api | 8 | leave: README column 'pyannoteAI' 2024-05..2025-02, model not identifiable (orphans-A) |
  | microsoft/azure-speech | 7 | leave: Azure generation unknown (5 Picovoice batch rows + 2 Picovoice diarization rows; orphans-B, dedupe-C) |
  | speechmatics/unspecified | 4 | leave: Gladia rows that do not match its 2026 report (orphans-B) |
  | mistralai/unspecified-voxtral | 4 | leave: the same Gladia issue (orphans-B) |
  | microsoft/azure-speech-to-text | 3 | leave: B-WS07-093/-101/-116, generation not stated (orphans-A) |
  | sarvam/saaras | 2 | leave: B-WS01B-059/-060, version unresolved (orphans-A) |
  | mlc-slm-2026/baseline-vibevoice-lora | 2 | leave: challenge LoRA baseline, not a released model (orphans-B, dedupe-A) |
  | chime-8-dasr/participants | 2 | leave: aggregate, excluded record (orphans-A) |
  | multiple-(4-asr-systems) | 1 | leave: aggregate, excluded record (orphans-A) |
  | assemblyai/universal-1 | 1 | leave: research version, "not exactly the same as those deployed" (orphans-B) |
  | dns-challenge-2022/personalized-track-entries | 1 | leave: aggregate, excluded record (orphans-A) |
  | openai/gpt-4o-variant-unresolved | 1 | uncertain: candidate gpt-4o-transcribe-diarize (orphans-B) |
  | anonymous/commercial-engine-2023 | 1 | leave: anonymised engine, excluded record (orphans-A) |
  | facebook/wav2vec2 | 1 | leave: the EdAcc authors' own fine-tune, excluded record (orphans-B) |
  | facebook/wav2vec2-large-960h-lv60 | 1 | re-key target without a record. It is a real HF checkpoint, and dedupe-C and the identity review recommend creating one |

- **Records excluded:** the 9 not-found aggregates and labels listed in section 1. They are kept in `excluded_records`.
- **Rows re-keyed:** 81. No re-key conflicts across files, and no row is moved twice. The 11 Coval grok rows appear in both dedupe-A and dedupe-C with the same target.
- **Spec targets:** cloud 166 ≥ 30 PASS; local 147 ≥ 10 PASS.
- **`derive_scores.py --check`:**
  - All 248 scoring groups resolve, and 247 contribute. multi-edacc-wer does not contribute, because only 1 of its 3 models has a catalog record.
  - 4 other groups each carry 1–2 orphan models (local-picovoice-voxconverse-der, multi-afrispeech-dialog-wer, multi-afrispeech200-afri-wer, multi-svarah-wer).
  - The problem list has 20 entries:
    - 19 are references to the 8 scoring tables that are not built yet, as expected: price-cloud-batch, price-cloud-stream, integration-cloud, integration-local, integration-diarization, attribution-stream, language-coverage, diar-compute.
    - 1 is a wiring gap: the diarization/overlap criterion's tag 'diar-overlap' matches no group.
  - Every board/criterion has data except the table-fed cost, integration and coverage criteria, which are 0 models until the tables exist, and diarization/overlap.

## 4. Logs

- Dedupe: [dedupe-A.md](dedupe-A.md), [dedupe-B.md](dedupe-B.md), [dedupe-C.md](dedupe-C.md); candidates [dedupe-candidates.csv](dedupe-candidates.csv)
- Orphans: [orphans-A.md](orphans-A.md), [orphans-B.md](orphans-B.md); candidates [orphan-candidates.csv](orphan-candidates.csv)
- Identity review (adversarial): [identity-review.md](identity-review.md)
- Conflict shards: [conflict-resolutions-A.md](conflict-resolutions-A.md), [conflict-resolutions-B.md](conflict-resolutions-B.md), [conflict-resolutions-C.md](conflict-resolutions-C.md)
- Conflict review (adversarial): [conflict-review.md](conflict-review.md)
- Post-merge resolutions and duplicate fixes: [conflict-resolutions-postmerge.md](conflict-resolutions-postmerge.md)
- Machine-readable outputs:
  - [conflicts.json](conflicts.json) and [../merge-report.md](../merge-report.md);
  - the inputs `../aliases/*.json`, `../rekeys/*.csv`, `../overrides/*.json` and `../partials/WS12-*`.

## 5. Remaining issues (for the coordinator and the synthesis writers)

1. **Canonical-id convention (identity review R4, not changed).** meta/omniasr_llm_7b (HF id facebook/omniASR-LLM-7B), usefulsensors/moonshine-streaming (HF redirects to moonshine-ai/...), google/gemini-3-pro (API id gemini-3-pro-preview) and google/gemini-3.6 (API id gemini-3.6-flash) break brief section 3. A rename must remove the reverse aliases in the same edit.
2. **Records flagged `count_as_distinct_model: false` are still counted.** No script reads the flag. merge_data's spec counts and the scoring eligibility both include them. The 10 records:
   - Build or route records: fluidinference/paraformer-large-zh-coreml, fluidinference/parakeet-realtime-eou-120m-coreml, fluidinference/phonon-2-coreml and k2-fsa/zipformer-streaming-(qualcomm/zipformer). Their notes say "consolidate as a route, count once".
   - Family or label records: alphacephei/vosk-model-small, elevenlabs/scribe, facebook/omniasr_llm_7b, sarvam/asr-pipeline, spacexai/grok-stt and usefulsensors/moonshine-streaming.

   Either exclude the flag in `scripts/common.py` eligibility and the VT-09 counts, or alias the 4 build records, using overrides for their `local` fill (for example the CoreML ram_gb 0.38).
3. **Same datapoint counted twice.** merge_data keeps these pairs because their evaluator or subset strings differ, so scoring and synthesis must count each once:
   - B-WS07-054=B-WS05-872, B-WS07-055=B-WS05-874, B-WS07-052=B-WS05-847, B-WS07-048=B-WS05-838 and B-WS07-045=B-WS05-826;
   - B-WS07-141=B-WS03-1798, B-WS01A-019=B-WS03-3167, B-WS01A-042=B-WS03-3314 and B-WS05-877=B-WS07-056;
   - B-WS06-052/053=B-WS05-854/856;
   - B-WS05-757/758 duplicate B-WS03-3808/3809/4521/4562;
   - B-WS01A-045=B-WS03-3321.
4. **Row `model_revision` texts that merge hints requested are not applied**, because re-keys change only `model_id` and notes. Examples: Coval and AA rows for zoom, reson8 and universal-streaming, the Picovoice Google rows, B-WS03-3150 sweep date unknown, and the soniox/stt-rt-v4 rows after 2026-06-30 that the WS03 audit says are stt-rt-v5.
5. **Orphans needing a record:** facebook/wav2vec2-large-960h-lv60 (1 Svarah row). The other leaves are documented above.
6. **Whole-field overrides freeze lists.** routes, strengths and weaknesses are frozen on 20 records: those set by dedupe-A/B/C, conflicts-A/C (Voxtral 4B Realtime, Whisper large-v2) and post-merge (soniox/stt-async-v5 and -v6). Re-run a merge simulation whenever a partial feeding those records changes.
7. **Not re-verified (blocked by the corporate filter, HTTP 503):**
   - developers.deepgram.com: Nova-3 diarization and notes, and the lifecycle and diarization page of Flux en and multi (flux-general-multi lifecycle still unknown);
   - mistral.ai/news: the Voxtral Mini 3B release date, and Voxtral 4B punctuation still unknown;
   - dev.meta.ai/models/muse-voice-transcribe;
   - docs.sarvam.ai (saaras-v3);
   - build.nvidia.com;
   - docs.grok.com / docs.x.ai;
   - docs.inworld.ai;
   - modelscope.cn.
8. **Contradictions preserved on purpose:**
   - Gladia live diarization is priced, but no API parameter is documented.
   - AssemblyAI STT-3.7-Realtime DER appears in models.md, but not on the benchmarks page.
   - Zoom's sync limit is 100 MB vs 300 MB.
   - The Whisper HF tag says Apache-2.0, while the README says MIT.
   - The Nemotron NIM page footer names OpenMDW-1.1.
   - Reson8 price: AA $1.34/h vs the vendor's EUR 0.16/0.24 per h.
   - Qwen3-ASR punctuation_casing 'yes' rests on an output-template example only.
9. **Consistency follow-ups (conflict review section 5):**
   - Apply one openness rule catalog-wide. Permissive-licence records split 70 open-source vs 46 open-weight; coherelabs/cohere-transcribe-03-2026 is open-weight with a gated repo.
   - Category reverse direction: moss-transcribe-diarize and vibevoice-asr are audio-llm, but moss-transcribe-diarize-pro is asr+diarization-service.
   - Streaming siblings: Whisper large-v2 and Parakeet TDT v2 are `none`, while v3 and turbo are `simulated`.
10. **Synthesis caveats:**
    - Coval's Rumble-2 attribution rests on its display label ('realtime-global' sends no model).
    - The reson8/reson8 → resonant-1 mapping is medium confidence.
    - zoom/scribe-live is mapped from the price tier.
    - The WildASR Gemini 3 Pro rows may have been served by 3.1-pro-preview after 2026-03-09.
    - The qwen2-audio WildASR checkpoint comes from public code, which may differ from the paper's code.
    - The WhisperX decision must be reflected in the WS05/WS06 report texts.
    - AA rows are internal-use only (no-AA variant).
11. **Scoring wiring:** `derive_scores.py --check` reports 19 missing-table references to 8 tables (expected until the scoring-tables workflow runs) and the unmatched tag 'diar-overlap' (diarization/overlap has no group).
