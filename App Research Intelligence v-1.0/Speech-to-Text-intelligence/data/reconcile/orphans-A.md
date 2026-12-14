# WS12 orphans batch A: decisions

Date 2026-12-14. Orphan benchmark model_ids with no catalog record. Batch A has 20 ids and 169 rows. Contract: workstreams/_AGENT-BRIEF.md §2-3. New sources are S-WS12ORPHA-001..042 in data/partials/WS12-orphansA-sources.csv.

Outputs: data/aliases/orphans-A.json (3 aliases), data/rekeys/orphans-A.csv (10 rows), data/partials/WS12-orphansA-models.json (7 new records), data/partials/WS12-orphansA-sources.csv (42 sources).

| id | rows | decision | target | reason | evidence |
| --- | ---: | --- | --- | --- | --- |
| google/gemini-3-pro-preview | 51 | alias | google/gemini-3-pro | Same model: gemini-3-pro-preview is the API id of the catalog record google/gemini-3-pro (Gemini 3 Pro Preview, retired 2026-03-09), whose merge_hint asks for exactly this alias. WildASR's public eval code names model_name 'gemini-3-pro-preview'. Attribution risk: the repo's first commit and the paper are dated 2026-03-26, 17 days after the shutdown, and no run dates are given; any calls after 2026-03-09 were served by gemini-3.1-pro-preview. Per the record's merge_hint, not re-keyed to 3.1 without run-date evidence. B-WS07-052 (Indic DiarBench cpWER 58.9) duplicates B-WS05-847 (count once). | S-WS12ORPHA-032; S-WS12ORPHA-033; catalog google/gemini-3-pro merge_hint |
| sprag/rhythm | 18 | new-record | sprag/rhythm | Sprag's own speech-recognition model with no catalog record. Model id 'rhythm' confirmed by the model page, docs and GET /v1/models (tokenizer Qwen3). Its language coverage matches Qwen3-ASR (30 languages + 22 Chinese dialects), but no lineage is stated, so it stays separate. Contradiction: Sprag lists $0.075/h batch and $0.094/h realtime; AA lists $0.30/h. | S-WS12ORPHA-001..006 |
| yoob/yoob-asr-turbo-v1 | 18 | new-record | yoob/yoob-asr-turbo-v1 | Yoob's default STT model (legacy id yoob-asr-1); docs confirm the id, 28 languages, word timings, realtime and files, and no diarization (separate yoob-diarize-v1). Contradiction: Yoob lists $0.15/h files and $0.40/h live; AA lists $0.10/h. Accurate finals have been on by default for English since 2026-11-18. | S-WS12ORPHA-007..010 |
| guava/daytona-stt | 14 | new-record | guava/daytona-stt | A streaming STT component of Guava's Daytona voice stack, benchmarked by Coval with vendor-provided credentials. The id appears only in Coval's open runner and leaderboard; Guava publishes no standalone STT product, endpoint or price. | S-WS12ORPHA-011..017 |
| saidwire/saidwire-en-2026-10-30 | 14 | new-record | saidwire/saidwire-en-2026-10-30 | Saidwire Wire-1, an English-only real-time STT API launched 2026-10-28; the changelog confirms model saidwire-en version 2026-10-30, and Saidwire links Coval's page for this exact id. $0.25/h; no speaker labels. | S-WS12ORPHA-017..022 |
| rime/stt | 7 | new-record | rime/stt | Rime's speech-to-text service (launched 2026-10-20; 13 languages since 2026-11-26) has no model ids; the service selects the recognizer. Docs, changelog and pricing confirm the product. The Pipecat run (2026-11-23..26) straddles the 2026-11-26 update. | S-WS12ORPHA-023..028 |
| intron/sahara-v2.5 | 1 | new-record | intron/sahara-v2.5 | Intron's current ASR release, confirmed on its official homepage (63 languages; 12 bilingual language-mixing models). The API identifier is not verified. The only row is a vendor-authored AfriSwitch result (Tier C). Distinct from Sahara V2, which batch B creates. | S-WS12ORPHA-029; S-WS12ORPHA-030; S-WS12ORPHA-042 |
| mlc-slm2/moss-transcribe-diarize-system | 1 | new-record | mlc-slm2/moss-transcribe-diarize-system | Rank-1 MLC-SLM 2 Task 1 team system (Whisper-large-v3 encoder + Qwen3-8B, end-to-end speaker tokens, tcpMER 14.93). It is not the released 0.9B checkpoint, and it follows the challenge-system precedent of mlc-slm2/cake-vpbank. Batch-B orphan mlc-slm-2026/moss-transcribe-diarize-team (B-WS07-054) is the same system; alias it here after merge. | S-WS12ORPHA-031 (= S-WS05-067 / S-WS07-016) |
| aggregate/ffasr-15-leading-systems | 9 | leave | - | An aggregate over 15 systems (catalog excluded_records), not one model; it cannot be split per model. | catalog excluded_records |
| pyannoteai/hosted-api | 8 | leave | - | The 8 DER values (AISHELL-4 11.9 ... VoxConverse 9.4) come from the pyannote README column labelled only 'pyannoteAI', present from 2024-05-10 to 2025-02-12. They were replaced on 2025-03-14 and 2025-06-12, and the column became 'precision-2' only on 2025-09-15. A Precision-1 existed ('silently released') but no source ties this column to it, and it is not Precision-2 or -3. The generation cannot be pinned, so no rekey; do not create a precision-1 record from this alone. | S-WS12ORPHA-034; S-WS12ORPHA-035; S-WS12ORPHA-036 |
| bytedance/doubao-asr-1.0 | 7 | alias | bytedance/doubao-asr | Same model: catalog record bytedance/doubao-asr is Doubao ASR 1.0, and its notes say the 7 Qwen-team rows fit it. Caveat: only the Qwen card's song table writes '-1.0'. The same alias already exists in data/aliases/dedupe-A.json and is repeated here identically. | catalog bytedance/doubao-asr notes; rows B-WS01B-045..051; data/aliases/dedupe-A.json |
| microsoft/azure-speech-to-text | 6 | rekey | microsoft/azure-transcribe (2 rows); azure/speech-to-text (1 row); 3 rows left | Partial. B-WS07-043/-145 (Perle, May 2026, SDK v1.x, no model parameter, before SDK 1.52 model selection) go to microsoft/azure-transcribe, as the confirmed microsoft/azure-speech-realtime alias did. B-WS07-048 (Indic DiarBench) goes to azure/speech-to-text with the same paper's rows; it duplicates B-WS05-838 and chains to microsoft/azure-transcribe via dedupe-C. Left as orphans: B-WS07-093 (Svarah 2023, generation unknown) and B-WS07-116/-101 (AfriSpeech-MultiBench gives no model, mode or date). | S-WS12ORPHA-039; S-WS12ORPHA-040; S-WS05-061; data/reconcile/alias-verdicts.json |
| openai/whisper-(variant-per-paper) | 4 | rekey | openai/whisper-large-v3 | B-WS06-063/064/065: Huo et al. name 'Whisper large-v3', and the Table 3 values match. B-WS06-105 (CAFE WER 0.538) is a probable rekey: the paper upgraded to large-v3 before the WhisperOriginal decoding that produced 0.538, but Table 8 does not label the checkpoint. Follows the excluded-record recommendation. | S-WS12ORPHA-037; S-WS12ORPHA-038 |
| sarvam/saaras | 4 | rekey | sarvam/asr-pipeline (2 rows); 2 rows left | Partial. B-WS07-045/-053 are Indic DiarBench 'Sarvam ASR' (version unresolved), the system behind sarvam/asr-pipeline; B-WS07-045 duplicates B-WS05-826. B-WS01B-059/-060 stay orphans: the Pulse card's FLEURS-Indic columns say only 'Sarvam' and 'Sarvam code-switch', while other tables in the same card name 'Saras V3' or 'Saaras v4', so the version cannot be inferred. | S-WS05-061; S-WS07-017; S-WS12ORPHA-041 |
| chime-8-dasr/participants | 2 | leave | - | Aggregate of CHiME-8 DASR challenge entries (catalog excluded_records), not one model. | catalog excluded_records |
| anonymous/commercial-engine-2023 | 1 | leave | - | The paper anonymises the commercial engine (catalog excluded_records); its identity cannot be recovered. | catalog excluded_records |
| dns-challenge-2022/personalized-track-entries | 1 | leave | - | Set of DNS Challenge 2022 submissions (catalog excluded_records), not one model. | catalog excluded_records |
| facebook/wav2vec2-(variant-per-paper) | 1 | rekey | facebook/wav2vec2-large-960h-lv60-self | Huo et al. name 'wav2vec 2.0-large-960h-lv60-self' as the primary wav2vec 2.0 recognizer. Raw Table 3 row 'VB FRCRN w2v2 .85 17.13 10.20 10.42' matches B-WS06-066 (10.20); the robust checkpoint is the separate w2v2-R row. | S-WS12ORPHA-037 |
| mlc-slm-2026/cake-by-vpbank | 1 | alias | mlc-slm2/cake-vpbank | Same challenge system. The target's merge_hint names this id. B-WS07-055 duplicates B-WS05-874 (15.84; count once). | catalog mlc-slm2/cake-vpbank merge_hint; S-WS07-016 |
| multiple-(4-asr-systems) | 1 | leave | - | A mean semWER delta across 4 ASR systems (catalog excluded_records); it cannot be split per model. | catalog excluded_records |

## Rekeyed rows

| benchmark_id | from | to |
| --- | --- | --- |
| B-WS07-043 | microsoft/azure-speech-to-text | microsoft/azure-transcribe |
| B-WS07-145 | microsoft/azure-speech-to-text | microsoft/azure-transcribe |
| B-WS07-048 | microsoft/azure-speech-to-text | azure/speech-to-text |
| B-WS06-063 | openai/whisper-(variant-per-paper) | openai/whisper-large-v3 |
| B-WS06-064 | openai/whisper-(variant-per-paper) | openai/whisper-large-v3 |
| B-WS06-065 | openai/whisper-(variant-per-paper) | openai/whisper-large-v3 |
| B-WS06-105 | openai/whisper-(variant-per-paper) | openai/whisper-large-v3 |
| B-WS06-066 | facebook/wav2vec2-(variant-per-paper) | facebook/wav2vec2-large-960h-lv60-self |
| B-WS07-045 | sarvam/saaras | sarvam/asr-pipeline |
| B-WS07-053 | sarvam/saaras | sarvam/asr-pipeline |

Rows still orphaned after this batch: B-WS07-093, B-WS07-116 and B-WS07-101 (microsoft/azure-speech-to-text); B-WS01B-059 and B-WS01B-060 (sarvam/saaras); and every row of the six 'leave' ids (22 rows). That is 27 rows in total.

Row check: 169 orphan rows = 51 + 7 + 1 aliased (59) + 10 re-keyed + 73 on new records + 27 left.

## Caveats and follow-ups

- **Duplicate rows (count once).** These pairs record the same value from the same paper under two workstreams:
  - B-WS07-048 = B-WS05-838 (Azure, Indic DiarBench cpWER 60.8)
  - B-WS07-045 = B-WS05-826 (Sarvam, cpWER 38.8)
  - B-WS07-052 = B-WS05-847 (Gemini 3 Pro, cpWER 58.9)
  - B-WS07-055 = B-WS05-874 (CAKE, tcpMER 15.84)
  - B-WS07-054 = B-WS05-872 (MOSS team system, tcpMER 14.93)

  merge_data.py drops duplicates only when model, dataset, subset, metric, value, evaluator and condition are all identical. The dataset and evaluator strings differ between these pairs, so merge_data.py will keep both rows of each pair.
- **MOSS double-record risk.** Batch B left mlc-slm-2026/moss-transcribe-diarize-team (B-WS07-054) as an orphan because no record existed. It is the same team system as the new record mlc-slm2/moss-transcribe-diarize-system. A follow-up alias, `mlc-slm-2026/moss-transcribe-diarize-team` -> `mlc-slm2/moss-transcribe-diarize-system`, should be added. It was not added here because that id belongs to batch B.
- **WildASR Gemini attribution.** Rows aliased to google/gemini-3-pro are attributed by API id only. The evaluation dates are unknown, and the repo and paper post-date the 2026-03-09 retirement, so some calls may have been served by gemini-3.1-pro-preview.
- **Price contradictions (Artificial Analysis vs vendor).**
  - Sprag Rhythm: AA $0.30/h (B-WS03-1523); vendor $0.075/h batch, $0.09375/h realtime.
  - Yoob Turbo: AA $0.10/h (B-WS03-1145); vendor $0.15/h files, $0.40/h live.
  - Root cause not established. The route prices use the vendor pages.
- **Time-varying services.**
  - Yoob Turbo has had accurate finals on by default for English since 2026-11-18.
  - Rime STT was updated on 2026-11-26.
  - Saidwire pins builds by date.
  - Rows measured before and after these changes may not describe the same behaviour.
- **Sprag lineage.** Rhythm's language list and Qwen3 tokenizer match Qwen3-ASR, but Sprag names no upstream model. Kept as a separate record; do not merge without a vendor statement.
- **Not re-verified.** The Business Wire original of the Guava release returned HTTP 403; its MarTech Series republication was read instead. The Intron STT sub-pages returned 404 or rendered by script. No corporate-filter blocks (503 / exit 35) occurred.

## Identity review amendment (2026-12-14, see data/reconcile/identity-review.md)

- Follow-up 1 is done: data/aliases/orphans-B.json now maps mlc-slm-2026/moss-transcribe-diarize-team to mlc-slm2/moss-transcribe-diarize-system. B-WS07-054 and B-WS05-872 are the same datapoint and should be counted once.
- intron/sahara-v2.5: the route's `streaming` was "unknown". The brief allows only native or none for a route, so it is now null. The record-level `streaming: unknown` is valid and stays.
