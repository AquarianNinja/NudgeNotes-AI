# Adversarial review: diarization tables (integration-diarization, diar-compute, diar-overlap)

Date: 2026-12-14. Scope: every shard in `tables/integration-diarization.d/`, `tables/diar-compute.d/` and
`tables/diar-overlap.d/`. Rules: `workstreams/_SCORING-BRIEF.md` §5, `workstreams/_AGENT-BRIEF.md` §2–3 and
`data/scoring/wiring-decisions.md` (W13 for diar-overlap).

**Result: PASS WITH FIXES.** 29 edits in 19 shard files: 7 to diar-overlap (2 of them new rows), 2 diar-compute rows
removed, and 19 to integration-diarization (18 status changes and 1 evidence fix), plus 1 note-only addition.
`python -I scripts/derive_scores.py --check` reports `problems: 0` after the edits. All 122 integration-diarization
models still get a score (at least 5 assessed items each). diar-compute now has 110 models and diar-overlap 120.

## 1. Method

1. **Mechanical checks** (a script run outside the repo, over every shard):
   * headers are exact;
   * checklist item names are exactly the 10 in §5, and every model has all 10;
   * statuses are in `yes|no|unknown|n/a`;
   * values are numeric and fall on the rubric levels;
   * no duplicate `model_id` (value tables) or `model_id,item` (checklist) rows across shards;
   * every model is in the catalogue and planned for that table in that shard (`_plan.json`);
   * every planned model has a row or an explanation;
   * every `S-…` id resolves in `data/source-registry.csv` (including `also_ids`) or `data/partials/WS13-tables*-sources.csv`;
   * every `B-…` id resolves in `data/model-benchmarks.csv`.
2. **Rubric review**. I re-read every diar-overlap and diar-compute note against the §5 rubric, and read the notes for
   all 1,220 checklist rows item by item, looking for cross-shard differences in convention.
3. **Re-opened documentation (live, 2026-12-14) for every diar-overlap score of 4 or 6** (31 rows), and for the 3:
   * Hugging Face cards: Sortformer v1, v2 and v2.1, Multitalker Parakeet, Nemotron-3-Diarization and its
     ASR_INTEGRATION_GUIDE, DiariZen v1, v2 and README, pyannote 2.x, 3.1, community-1 and segmentation-3.0;
   * papers: Sortformer, Nemotron 3 Diarization, VibeVoice-ASR-Streaming, LS-EEND, diart, MOSS Transcribe Diarize
     (PDF), HINTT, ESPnet SpeechLM, EEND-TA, USTC, NTT, STCON (PDF) and the BUT/JHU abstract;
   * pyannoteAI: the Precision-2 and Precision-3 posts, the models page, the streaming and per-speaker tutorials, and
     the speaker-configuration page;
   * code and configs: the 3D-Speaker README, the CHiME-8 NeMo config, the NOTSOFAR baseline page and the sherpa-onnx
     docs and `offline-speaker-diarization-pyannote-impl.h`.

   I also re-read these focus items:
   * the pyannote.audio README, CHANGELOG and `telemetry/config.yaml` at tags 4.0.0, 4.0.4 and 4.2.0;
   * the NVIDIA Open Model License and the Trustworthy AI terms;
   * the MAI-Transcribe page, the Amazon Transcribe FAQ and diarization page, the IBM `speakers.md` docs source and the
     Nemotron 3.5 Transcribe card.

   No blocked site was needed for an edit. The Soniox changelog page renders client-side, so the quote recorded for it
   was used and marked not re-verified.

## 2. Mechanical findings

| Check | Result |
|---|---|
| Headers | exact in all 107 shard files (105 before the 2 new files) |
| Item names / statuses | all valid; every checklist model has all 10 items |
| Duplicates across shards | none |
| Evidence ids | all `S-` and `B-` ids resolve |
| Rows in an unplanned shard or table | none |
| Off-rubric diar-overlap value | **1** (`microsoft/vibevoice-asr-streaming-7b` = 3): fixed (E1) |
| Off-anchor diar-compute values (4, 6, 8) | 12 rows; each note justifies the interpolation between anchors, so they were kept (see §5) |
| Rows with empty tier/evidence | 51 checklist rows, all `unknown` or `n/a`, plus 9 with tier `U` (T10, T25). Not scored, so cosmetic only |
| Planned models with no row | diar-compute: speechmatics/enhanced, speechmatics/standard (explained, T04); nvidia/nemo-clustering-msdd (explained, T07); deepgram/nova-2, nova-3, nova-3-multi (T14); speechbrain/ecapa-sc-ami (T35); mlc-slm2/moss-transcribe-diarize-system and stcon/notsofar1-system (T39); espnet/speechlm-diarization (T40); ibm ×2 (removed by this review, E8–E9). diar-overlap: revai/reverb-diarization-v2 (T19); mlc-slm2/moss-transcribe-diarize-system (T39). |

The shard-agent skipped lists passed to this review were cut off at 20,000 characters, after T09. For the T14–T40
omissions I checked the shards' own checklist notes, and each omission is justified:
* Deepgram self-hosting exists, but its docs were blocked (HTTP 503), so the compute class cannot be established.
* No compute figure exists for ecapa-sc-ami, the STCON system, ESPnet SpeechLM or the MOSS team system.
* Rev does not restate how reverb-diarization-v2 handles overlap.
* No document addresses overlap for the MOSS team system.

## 3. Edits (every change; each edited row's note also carries a `[Review 2026-12-14 …]` suffix)

| # | Table / shard | Model (item) | Old → new | Reason |
|---|---|---|---|---|
| E1 | diar-overlap T24 | microsoft/vibevoice-asr-streaming-7b | 3 → 2 | 3 is not a rubric level. The report says 'no timestamps are emitted', so the output cannot contain overlapping segments and the 4-level is not met. The report names long overlaps as a limitation ('performance degrades when multiple speakers overlap for long periods'), which is the 2-level. Re-read live. |
| E2 | diar-overlap T05 | microsoft/mai-transcribe-2 | 2 → 0 | The only overlap mention is 'Noise robustness: Maintains transcription quality on audio … including … overlapping speech' (page re-read live). That is a transcription-robustness claim: no handling is described and no limitation is named. The documented output is 'partitioned into segments by language and speaker', which is the 0-level. |
| E3 | diar-overlap T05 | microsoft/mai-transcribe-2.5 | 2 → 0 | Same page and same reading. |
| E4 | diar-overlap T17 | soniox/stt-rt-v5 | 2 → 0 | Same reading for the changelog claim 'Better robustness on … overlapping speech' (one speaker per token). Consistent with stt-async-v5/v6 and stt-rt-v6 in the same shard. Changelog not re-verified (client-rendered). |
| E5 | diar-overlap T32 | amazon/transcribe | 0 → 2 | The FAQ (re-read live) says 'overlapping speakers … may affect the accuracy of service output'. That names overlap as a limitation, the 2-level, scored like AssemblyAI ('can reduce diarization accuracy') and Nemotron 3.5 ('Targeted testing is recommended for … overlapping speakers'). |
| E6 | diar-overlap T03 (new file) | openai/gpt-4o-transcribe-diarize | (no row) → 0 | diarized_json documents one speaker per segment and no overlap detection, which is exactly the brief's 0-level. Gladia, Zoom, Azure, Google, Deepgram and ElevenLabs are scored 0 on the same evidence. Leaving this model out removed the overlap criterion from its board score while its peers took 0. Segments overlapping in time would not change the level, because no overlap-aware mechanism is documented. Evidence S-WS01A-017; S-WS01A-001. |
| E7 | diar-overlap T37 (new file) | openmoss/moss-transcribe-diarize-pro | (no row) → 0 | The docs give one speaker per segment, plus a robustness claim ('strong … overlapping-audio processing ability') with no mechanism: the 0-level, as in E2–E4. Evidence S-WS11CLOUD8-020; S-WS11CLOUD8-021. |
| E8 | diar-compute T15 | ibm/watson-speech-to-text | 1 → row removed | IBM is not cloud-only. The speaker-labels doc (`speakers.md`, tagged IBM Cloud **and** Cloud Pak for Data / Software Hub; re-read) covers the self-managed Watson Speech Services cartridge, whose hardware sizing is unreadable. 1 (= cloud-only) is wrong and the class cannot be established, so the row is left out, as T04 did for Speechmatics Enhanced/Standard. T15.csv is now header-only. |
| E9 | diar-compute T33 | ibm/watson-stt-lsm | 1 → row removed | Same as E8. |
| E10–E15 | integration-diarization T05, T34 | azure-llm-speech, mai-transcribe-2, mai-transcribe-2.5, meta/muse-voice-transcribe-1.0, naver/clova-speech, spacexai/grok-voice-transcribe-2.0 (`no_default_telemetry`) | no → n/a | These are pure cloud services with no local route. Every other cloud-only row (40+ in 20 shards) uses n/a: the item covers egress from a local runtime, and sending audio to the API is covered by offline_verified and data_controls. A 'no' penalised these six against their peers. azure-transcribe keeps 'no' because its containers report usage and removing that needs approved disconnected containers. |
| E16–E18 | integration-diarization T13, T30 | voxtral-mini-transcribe-3-0, voxtral-mini-transcribe-realtime-3-0, voxtral-small-transcribe-3-0 (`overlap_handling_documented`) | no → yes | The docs state 'Overlapping speech … is not supported in this version'. That documents how overlap is handled, the convention used for Doubao, AssemblyAI, IBM, AmiVoice, Cntxt, Modulate, Lokutor, Sprag, WhisperX and ecapa-sc-ami (see §4). |
| E19 | integration-diarization T33 | bytedance/seed-asr-2.0 (`overlap_handling_documented`) | no → yes | The same Volcengine guide sentence ('overlapping speakers currently cannot be distinguished') is scored yes for doubao and doubao-asr in T26. T33 itself marks documented limitations yes for IBM LSM and Lokutor. |
| E20–E21 | integration-diarization T24 | gnani/prisma-v2.5, prisma-v3.0 (`overlap_handling_documented`) | no → yes | The page documents one speaker_id per segment and names overlap as the hardest case. This matches AssemblyAI pre-recorded, which is scored yes. |
| E22 | integration-diarization T24 | microsoft/vibevoice-asr (`overlap_handling_documented`) | no → yes | The report documents the behaviour ('does not explicitly handle overlapping speech … tends to transcribe the dominant speaker'). Its streaming sibling in the same shard is scored yes. |
| E23 | integration-diarization T39 | narcotic-sh/senko (`overlap_handling_documented`) | no → yes | The README FAQ answers the overlap question directly: no overlapping segments, dominant speaker reported. |
| E24 | integration-diarization T09 | nvidia/nvidia-nemotron-3.5-transcribe-30b-a4b (`overlap_handling_documented`) | no → yes | The card lists overlapping speakers under Technical Limitations (re-read live). The row's own diar-overlap 2 rests on that statement. |
| E25 | integration-diarization T32 | amazon/transcribe (`overlap_handling_documented`) | no → yes; evidence + S-WS09-325 | The FAQ limitation (E5), now cited. |
| E26 | integration-diarization T39 | mlc-slm2/hintt (`overlap_handling_documented`) | yes → no | The HINTT paper never discusses overlap; the yes came only from the DiariZen backend card. T38 and T39 mark the VibeVoice-based team systems no in the same situation, where the system's own documents are silent. The diar-overlap value 4 is unchanged. |
| E27 | integration-diarization T37 | openmoss/moss-transcribe-diarize-pro (`overlap_handling_documented`) | unknown → no | Aligned with MAI-Transcribe-2/2.5 and Soniox stt-rt-v5, which are in the same situation (robustness claim only). |
| E28 | integration-diarization T07 | nvidia/diar_streaming_sortformer_4spk-v2.1 (`licence_commercial_clear`) | yes (kept); note extended | The licence text was re-read ('Last Modified: October 24, 2025'). The note now records two conditions it missed: NVIDIA may update the Agreement, and continued use requires compliance; and models NVIDIA marks 'Special-Purpose' must not be used for unintended applications (this card has no such mark). The Trustworthy AI terms (2024-06-27) prohibit only unlawful uses, so no field-of-use clause applies to a meeting app. |

Effect on integration-diarization scores (yes / assessed):

| Model | Before | After |
|---|---|---|
| amazon/transcribe | 7.5 | 8.8 |
| bytedance/seed-asr-2.0 | 6.2 | 7.5 |
| gnani/prisma-v2.5 and v3.0 | 4.0 | 6.0 |
| microsoft/vibevoice-asr | 6.7 | 7.8 |
| narcotic-sh/senko | 5.6 | 6.7 |
| nemotron-3.5-transcribe | 7.8 | 8.9 |
| voxtral-mini-transcribe-3-0 | 2.5 | 3.8 |
| voxtral-mini-transcribe-realtime-3-0 | 3.8 | 5.0 |
| voxtral-small-transcribe-3-0 | 2.5 | 3.8 |
| azure-llm-speech | 5.0 | 5.7 |
| mai-transcribe-2 and 2.5 | 3.8 | 4.3 |
| meta/muse | 5.0 | 5.7 |
| naver/clova | 4.3 | 5.0 |
| spacexai/grok | 5.6 | 6.2 |
| moss-transcribe-diarize-pro | 2.9 | 2.5 |
| mlc-slm2/hintt | 2.9 | 1.4 |

diar-overlap changes (identity transform):

| Model | Before | After |
|---|---|---|
| vibevoice-asr-streaming-7b | 3 | 2 |
| MAI-2 and MAI-2.5 | 2 | 0 |
| Soniox stt-rt-v5 | 2 | 0 |
| Amazon Transcribe | 0 | 2 |
| gpt-4o-transcribe-diarize | no score | 0 |
| moss-transcribe-diarize-pro | no score | 0 |

The two IBM models lose their diar-compute value of 1, and the criterion is renormalised for them.

## 4. Conventions applied (so later edits stay consistent)

* **diar-overlap 2 vs 0.**
  * 2 needs documented heuristic handling (for example a dominant-speaker rule) or overlap **named as a limitation**
    of the output.
  * A claim that the model is *robust* to overlapping speech, with no mechanism or attribution behaviour, is neither.
    It falls back to whatever the documented output shows, usually 0: one speaker per segment or word, with no overlap
    detection.
  * Implicit remedies, such as channel diarization for overlap (Speechmatics, Rev, IBM multichannel), are not counted.
* **diar-overlap 0 vs leave out.** A documented one-speaker-per-segment or per-word schema is already the brief's
  0-level. Leave a model out only when nothing at all is documented about how speakers are attributed.
* **`overlap_handling_documented`.**
  * yes when the system's **own** official documentation states how overlapping speech is handled. This includes
    'not supported', 'cannot be distinguished', 'assigned to one speaker' and a named limitation.
  * no when that documentation is silent, gives only a schema, or makes only a robustness claim.
  * Behaviour inherited from a component's card can support a diar-overlap value (VibeVoice-based teams 2, HINTT 4),
    but it does not make the item yes.
* **`no_default_telemetry`** is n/a for pure cloud services. Where a self-hosted route exists, it is scored on that
  route.

## 5. Re-opened 4/6 scores: verified and kept

| Model(s) | Value | What the re-read confirmed |
|---|---|---|
| nvidia/diar_sortformer_4spk-v1 | 6 | Card: 4 sigmoid outputs per frame. The Sortformer paper (arXiv 2409.06656) reports multi-speaker ASR with Sortformer supervision on LibriSpeechMix 2-mix and 3-mix ('harsh overlap speech'), with serialized SOT-style output. Caveat kept: that is a research system, and the Sortformer was fine-tuned on LibriSpeechMix for it. |
| diar_streaming_sortformer_4spk-v2 / v2.1 | 6 | Cards: T×S per-speaker activity probabilities; 'All evaluations include overlapping speech'. The Multitalker Parakeet card evaluates cpWER with 'Streaming Sortformer v2' and loads v2.1 in its example. It says the pipeline 'achieves state-of-the-art performance in handling fully overlapped speech'. |
| nvidia/nemotron-3-diarization | 6 | Card: `[T, 8]` per-speaker probabilities. The paper's activity loss includes an overlapping-speech class, and it reports downstream tcpWER with DiCoW and Multitalker-Parakeet. The ASR guide keeps a separate transcription stream per speaker. |
| pyannoteai/precision-2 / precision-3 | 6 | Precision-3 post: 'Missed detection in crosstalk regions 3.30 vs 4.09' and 'Speaker confusion in crosstalk regions 1.26 vs 1.59'. These are developer-published overlap-region DER components (protocol and collar not stated). The default output 'may include overlapping speech segments'. |
| microsoft/notsofar1-baseline, chime8/nemo-dasr-baseline, but-jhu, ntt, stcon, ustc-nercslip | 6 | Each documents a separation or target-speaker front end before per-speaker ASR: CSS N=3 overlap-free streams; GSS (`infer_overlap: True`); STNO-conditioned target-speaker Whisper; GSS/SE 'on each enhanced signal'; G-TSE ('especially in conversations with highly overlapped speech'); GSS/JDS after 'overlap segment detection'. |
| espnet/speechlm-diarization | 6 | The paper publishes an overlap-region DER of 46.01% vs 12.26% in single-speaker regions. Not released. |
| pyannote 2.x, 3.1, community-1 | 4 | Cards: 'evaluation of overlapped speech' and the Hub tag overlapped-speech-detection. The segmentation-3.0 powerset classes include speaker pairs. community-1 adds a separate exclusive (non-overlapping) output. |
| DiariZen ×3, LS-EEND, diart, 3D-Speaker, MOSS open model, EEND-TA, TRASR, MSDD | 4 | All confirmed. The DiariZen README example output overlaps (0.0–2.7 s spk0 vs 0.8–13.6 s spk3). 3D-Speaker: '--include_overlap' and segmentation-3.0 as the 'overlapping speech detection module'. MOSS Figure 2 shows overlapping turns ([1.11]–[1.34] S02 vs [1.20]–[1.44] S03). |
| pyannoteai/live-1 | 4 (weakest) | 'Trained and validated on overlapping speech'. The per-speaker tutorial says simultaneous speakers make several streams active at once ('each active stream receives the same mixed frame'), so the output is multi-label, but the mechanism is not disclosed. Kept. |
| k2-fsa/sherpa-onnx-speaker-diarization | 4 (caveat) | The docs name the segmentation-3.0 port, whose card documents the overlap classes. Overlapping output is established from the official C++ source (powerset-to-multi-label mapping and per-frame speaker count), not from the user docs. Kept, because the code is the developer's own official artefact. |
| mlc-slm2/hintt | 4 (inherited) | The paper runs the 'DiariZen inference pipeline' and transcribes each diarized segment, so DiariZen's overlapping segments carry through. Kept; only the checklist item changed (E26). |

## 6. Focus items

* **pyannote 4.x telemetry.**
  * `telemetry/config.yaml` has `metrics_enabled: true` (endpoint `otel.pyannote.ai`) at tags 4.0.0, 4.0.4 and
    4.2.0, so telemetry is **on by default**, although the README calls it 'optional … you can choose to send'.
  * It sends the pipeline origin, file duration and speaker-count settings, not audio.
  * The documented switches `PYANNOTE_METRICS_ENABLED=0` and `set_telemetry_metrics(False, save_choice_as_default=True)`
    remove it, so `yes` is correct under the brief's rule for community-1, for 3.1 when run on 4.x, and for WhisperX.
  * 2.x and 3.x (pyannote 2.x and 3.1, DiariZen's vendored 3.1.1, senko's pinned 3.4.0, diart's recommended <3.1)
    have no telemetry module: correct.
  * 3D-Speaker stays `unknown`: it imports an unpinned pyannote.audio, and modelscope/funasr egress is unknown.
* **NVIDIA licences.**
  * Sortformer v1 is CC-BY-NC-4.0 ('no': correct) and v2 is CC-BY-4.0 ('yes': correct; card § Licence re-read).
  * v2.1 is under the NVIDIA Open Model License: commercial use is explicit, and the only conditions are
    guardrails, AI ethics (unlawful uses only), attribution notice, unilateral updates and export. 'yes' is kept with
    the extended note (E28).
  * Nemotron-3-Diarization and Nemotron 3.5 Transcribe are under OpenMDW-1.1 ('yes': correct).
  * The MSDD NGC checkpoint is covered only by the NGC Terms of Use ('unknown': correct).
* **diar-compute.**
  * Every cloud-only (1) row was checked for a documented self-managed route that includes diarization. Only IBM had
    one (E8–E9).
  * Zoom On-Prem, Smallest self-host, AmiVoice Private, RTZR, Gnani and Sprag do not document diarization or hardware
    on the customer route, so 1 stands for them.

## 7. Open problems (not edited; judgement or counsel needed)

1. **Cloud `licence_commercial_clear` conventions differ.** Google (T10, T12, T33) uses `n/a`, while other cloud
   shards assess the terms of service. Clauses against competing products or using outputs to train models are scored
   **yes** for OpenAI, Speechmatics, AssemblyAI and AWS. They are scored **no** for Alibaba (broader, affiliate-wide),
   Soniox ('develop any … speech system'), Tencent ('competitive with the Services') and Smallest (output resale). These
   are legal readings; counsel should set one rule before the integration ranking is published.
2. **The spread between diar-compute 7 and 8.** sherpa-onnx and senko score 8 ('faster than real time on CPU, no RAM
   figure'). LS-EEND (CPU RTFx about 75), diart, 3D-Speaker (CPU RTF 0.03) and community-1 score 7 with comparable
   evidence. 8 is not an anchor. Harmonise to one value if this criterion decides a ranking.
3. **picovoice/falcon diar-compute 10.** The rubric says 'offline'. Inference is on device ('running 100% offline'),
   but the SDK needs an online AccessKey check, so it cannot run air-gapped (offline_verified = no). Kept, because the
   criterion measures compute; review if 'offline' is meant as 'air-gapped'.
4. **Rubric gap for serialized multi-talker ASR without timestamps** (VibeVoice-ASR-Streaming). The model transcribes
   overlapping talkers one after another, but the scale has no level for that without overlapping segments, so it
   scores 2 (E1). Consider a rubric amendment if such models matter.
5. **revai/reverb-diarization-v2 has no diar-overlap row** (T19). Rev's paper says v1 shares the pyannote 3.0
   architecture but does not restate how overlap is handled for v2, so the row is left out. Inheriting from the
   architecture, as the T38/T39 team systems do, would give 4. This is a conservative choice; I left it.
6. **Skipped lists for T10–T40 were not visible** (the workflow's 20,000-character cap). The omissions were judged
   from the shards' own notes (§2).

## 8. Final checks

* `python -I scripts/derive_scores.py --check`: `problems: 0`. diarization/compute_offline has 110 models,
  diarization/overlap 120 and diarization/integration 122.
* Re-running the mechanical checks after the edits: no duplicates, no unresolved evidence, no bad items or statuses,
  and no off-rubric diar-overlap values. The remaining off-anchor diar-compute values are justified (see §5 and §7.2).
* Files touched:
  * diar-overlap.d: T03 (new), T05, T17, T24, T32, T37 (new).
  * diar-compute.d: T15, T33.
  * integration-diarization.d: T05, T07, T09, T13, T24, T30, T32, T33, T34, T37, T39.
* No catalogue, benchmark, source-registry or partials file was edited; `merge_data.py` was not run.
