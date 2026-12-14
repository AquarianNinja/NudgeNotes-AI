# Adversarial group review B (attempt 1, 2026-12-13)

Scope: `data/scoring/groups/diar.json`, `assemblyai.json`, `multi.json`, `local.json`, `zz-coverage.json`.
Method: every group previewed with `python -I scripts/derive_scores.py --groups data\scoring\groups --preview <id>` plus a
scratch helper (outside the repo) that lists, per group, every selected row with dataset, subset, condition,
normalisation, evaluator, hardware, tier, source and the fields that vary inside the group; alias duplicates checked
against `alias_of` / `resolves_to` / `consolidate_with` in `data/model-catalog.json`.
Each entry: group, defect class (a-i from the review brief), evidence, fix.

## zz-coverage.json

* `zz-indic-diarbench-wder` — no defect. One harness (S-WS05-061), one condition string, chart-only; the tier C Sarvam
  row is the co-authoring vendor inside the same harness (not a separate self-benchmark), which is acceptable for a
  chart-only group. No change.

## Cross-file relevance-level consistency (defect class d)

A scratch check listed every dataset whose rows are selected by groups with different `relevance_level`s. Two scored
datasets carried different meeting-relevance weights depending on which evaluator published them:

* **VoxConverse** — level 3 in `diar-openbench-voxconverse-der`, `diar-openbench-voxconverse-spkcount`,
  `diar-pyannote-self-voxconverse-der` and `diar-but-self-voxconverse-der` (rationale: spontaneous multi-party
  broadcast/debate talk used as a many-speaker stress condition), but level 4 in `assemblyai-batch-voxconverse-der` and
  `local-picovoice-voxconverse-der`. The local rationale justified level 4 with "~94 % broadcast", a figure that WS05
  (§4.2, G3) gives for the ETH 5+ speaker bin, not for VoxConverse itself.
  **Fix:** `assemblyai-batch-voxconverse-der` 4 -> 3 and `local-picovoice-voxconverse-der` 4 -> 3, with rationales updated.
* **MSDWild** — level 3 in `diar-openbench-msdwild-der`, `diar-openbench-msdwild-spkcount`, `diar-pyannote-self-msdwild-der`
  and `diar-but-self-msdwild-der` (in-the-wild video conversation = stress condition), but level 2 in
  `assemblyai-batch-msdwild-der`. **Fix:** `assemblyai-batch-msdwild-der` 2 -> 3, with the rationale updated.
* Checked and left as they are, because the subsets really differ: AMI SDM (1) vs IHM/MHM (2); AliMeeting far/ch1 (1) vs near (2);
  NOTSOFAR-1 SDM/SC (1) vs NVIDIA-paper "MHM" (2); the ETH 5+ bin (3, ~94 % VoxConverse) vs the 2-4 speaker bins (2);
  multi-qwen-fa raw (4) vs concat-300 s (3), both chart-only.

## diar.json (51 groups, all previewed)

* **OpenBench DER / speaker-count (22 groups).** One harness (S-WS05-018), one condition string (no collar, pyannote
  global aggregation, vendor defaults), one row per model, macro-average rows not selected (subset `^$`, dataset anchored).
  Tier B (cloud APIs) and tier C (Argmax SpeakerKit builds) come from the **same** vendor-run harness, which brief rule 4
  allows. The Deepgram exclusions on AISHELL-4 / AliMeeting are attributed by the source (language auto-detect failure on
  Mandarin). The large Sortformer v2.1 values (Earnings-21 DER 45, speaker count 2 %) reflect its 4-speaker cap, not a
  condition mismatch. No change.
* **NVIDIA paper (5 groups).** One table (S-WS05-024), one reference type and collar per group; DiariZen (offline) vs Sortformer
  v2.1 / Nemotron 3 at 30.4 s latency is the comparison the paper makes (co-authored by BUT, DiariZen's developer). FA groups
  at x0.5, as in OpenBench. No change.
* **ETH (4 groups).** Disjoint speaker-count partitions of one independent study, x0.5 each, chunked Sortformer v2 rows
  excluded, 1-speaker and language partitions not used. No change.
* **pyannote-self (12) and BUT-self (8).** Vendor self-benchmarks, tagged chart-only, so they feed no board. No change.
* Outlier, alias and route checks: no model has more than one row in any group; there are no alias pairs.

## assemblyai.json (81 groups, all previewed)

* Every batch group selects exactly one table of S-WS03-031 (one evaluator string, one condition string, one Whisper
  normaliser, one subset list) with one row per model. Composite "mean [...]" rows are not selected. Clean and verbatim
  copies of the same set are split: clean is scored, verbatim is chart-only. Streaming diarization groups use one
  S-WS05-028 table; the Deepgram "Nova-3 Multi" rows are excluded. cpWER on the same audio as DER is at x0.5.
* **Fixed:** `assemblyai-batch-msdwild-der` and `assemblyai-batch-voxconverse-der` relevance levels (see the cross-file section).
* Outliers checked against WS03 C10/C11 and the CSV notes, and kept: GPT-4o Transcribe AMI-headset 36.9 / CORAAL 34.4,
  Gemini 3.5 Transcribe Earnings-22 full 22.6 (empty transcripts on long files: a real long-form failure, which is
  what the longform tag measures), Grok numbers 22.1, Gladia noisy 40.0 / CS EN-ES 90.7, Deepgram Japanese CER 86.6,
  Speechmatics Chinese CER 57.2. All of them come from the same harness and configuration (defaults, language
  auto-detect), and no source attributes them to a harness artefact. They stay as open doubts (below), not exclusions.

## multi.json (19 groups, all previewed)

* No defect found. Varying `normalization` / `condition` strings are "as above" copies of one paper pipeline (checked
  row by row for HiKE, CS-Dialogue, Perle, Okocha, SRB). The English-only and auto-LID rows are already excluded in
  Okocha, and the harness-collapse rows in AfriSpeech-Dialog (WS07 C10). The SRB and Perle composites are handled
  correctly: components are used where they are published, and the composite only where they are not. Indic DiarBench
  is chart-only, because every system's aggregate covers a different language subset.
* `multi-afriswitch-cs-wer` and `multi-edacc-wer` have fewer than 3 catalogued models, so they contribute nothing (as the
  curator noted).

## local.json (28 groups, all previewed)

* **Fixed:** `local-picovoice-voxconverse-der` relevance level 4 -> 3. The rationale cited a wrong figure.
* Speed groups each have one hardware class and one direction (Ryzen 9 5900X core-hours, M5 Pro RTFx, H100 32-stream
  RTFx, phone RTF). The NIM row B-WS01C-036 is the without-diarization value (notes: with diarization = B-WS01C-037, not
  selected). Batch and streaming Picovoice engines are kept apart. The regexes give one row per model (whisper.cpp
  streaming is not caught by the batch pattern). Quantised-WER groups use one recipe each.
## Open doubts (not fixed: no evidence of a condition mismatch, or the fix lies outside the group files)

1. **One service under two ids across groups (h, catalogue level).** `amazon/transcribe` (AssemblyAI batch WER/DER) and
   `aws/transcribe` (OpenBench, AssemblyAI streaming, Picovoice, Indic DiarBench) are separate catalogued records for
   Amazon Transcribe. No single group holds both, but the diarization board will list the service twice. A catalogue
   alias or merge is needed. Related orphans that are probably keyed to the wrong id: `microsoft/azure-batch-transcription`,
   `microsoft/azure-speech-to-text`, `mistral/voxtral-mini-2602`, `usefulsensors/moonshine-streaming-{tiny,small,medium}`
   (the catalogue consolidates these under `moonshine-ai/...`), `google/gemini-3-pro`. These rows are ignored for scoring today.
2. **Sortformer v2.1 0 % speaker-count on AISHELL-4 (B-WS05-526)** is excluded only because the scorer rejects values <= 0.
   That works in the model's favour. A higher-is-better ratio could score 0 -> 0 if the scorer allowed it (coordinator decision).
3. **AMI IHM and SDM speaker-count groups** (`diar-openbench-ami-ihm-fa-spkcount`, `-sdm-fa-spkcount`) score the same
   meetings twice at full weight (the DER twins are at x0.5 each, for the FA-reference reason). Not changed. Consider x0.5 each.
4. **AssemblyAI AMI diarization microphone is not stated** (batch and streaming DER/cpWER, level 1). I read the vendor page
   (https://www.assemblyai.com/benchmarks, characters 0-300k of ~333k). It describes AMI only as "small groups of colleagues
   in real design and project meetings, in instrumented rooms". The same vendor's WER table uses "AMI (headset)". Level 1 is
   kept because the brief's level 1 also covers meeting-like sets with an unknown mic. If the set turns out to be the
   headset mix, use level 2.
5. **Default-settings / auto-detect outliers in AssemblyAI tables** (Deepgram Japanese CER 86.6, Speechmatics Chinese CER 57.2,
   Grok Chinese CER 49.9, Gladia CS EN-ES 90.7, GPT-4o Transcribe AMI 36.9 / CORAAL 34.4, Grok numbers 22.1). Same harness
   and configuration, so they are kept. They may reflect language-ID or code-switching flags that are off by default, not
   model quality.
6. **OpenBench Deepgram CALLHOME 66 / MSDWild 65 DER.** These may be the same language auto-detect artefact that the source
   attributes for AISHELL-4 / AliMeeting (both sets are multilingual), but the source does not say so. Kept.
7. **`local-picovoice-stream-word-emission-latency`** measures per-word emission delay (possibly of partial words), not final-
   transcript latency after end of speech (brief rule 7). It is the only on-device latency evidence, and its rationale
   states the difference. Kept.
8. **AssemblyAI DER collar.** WS03 says 0.25 s and overlap not scored; WS05 says undisclosed. Every row in each group comes
   from one harness, so comparability holds either way.
9. **`multi-okocha-enyo-cs-wer`.** Most catalogued systems (Qwen3-ASR, Granite-Speech) do not list Yoruba. The values (66-74 %)
   mostly measure English spans, so the group says little about code-switching (scores 9.2-10).
10. **`multi-srb-audioproc-nwerd` tagged telephony** is a proxy (resampling, gain and filtering, not codecs or phone lines),
    as WS06 also uses it.
