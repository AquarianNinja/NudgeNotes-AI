# WS11-cloud8 skeptic pass

Date: 2026-12-13. Files: `data/partials/WS11-cloud8-models.json` (4 records), `data/partials/WS11-cloud8-sources.csv` (47 sources).
Method: I re-opened the cited official pages with WebFetch (curl had no network access) and tried to refute each record's identity, lifecycle, streaming, native diarization and price. I did not change any model_id or verification_status.

## Re-checked and confirmed (no change)

- **rev/fusion**: Rev changelog has 2026-08-20 "Deprecated the `fusion` transcriber option" and the "Whisper Fusion transcriber" launch entry. The OpenAPI bundle line 1956 shows the TranscriberField enum as only `machine` and `human`, with no fusion or low_cost. rev.ai/pricing lists no Fusion product; the Whisper Large price is $0.005/min and the free credits are 5 h of Reverb. Streaming transcribers are machine/machine_v2 only, so streaming is none. Retention is 30 days. The rev.ai/security page has the SOC 2 Type II and "never ... train external AI models" wording. The leaderboard harness passes the variant straight through as `transcriber=`, run_api.sh lists `revai/fusion`, and arXiv 2510.06961v4 has 7.12 / 9.54 as of 2026-03-27. `official-verified` is justified because Rev's own changelog names the option.
- **openmoss/moss-transcribe-diarize-pro**: confirmed the stable id and snapshot `-2026-07-03`, the 60 min limit, 32k context, 16k output, `diarize` (Pro only), keyterms 20x30, 512 MB, 14 formats, segment-level timestamps, the moss-transcribe-1.0 retirement on 2026-11-30, and the base URL `https://api.mosi.cn`. Price is CNY 2/h list and CNY 1.20/h promo until "12月14日" (no year shown). The ECB rates for 2026-12-11 (USD 1.0820, CNY 7.2284) give USD 0.2994/h. Rate limits are 70 RPM, 30k RPD and concurrency 2. The privacy policy (2026-06-18) has the §1.7 training-use clause and §4 PRC storage. The HF card Pro row and its link match the record. `official-verified` is justified.
- **anonymous/commercial-engine-2023**: the EdAcc ar5iv quotes and Table 1 (Company 17.9/18.7/3.8/7.4) match the record, as does the abstract's 19.7% claim. `not-found` is appropriate.
- **unknown/conformer-large-120m**: the Svarah script loads `nvidia/stt_en_conformer_ctc_large`. The HF API matches the record: sha 5f18b904, created 2022-04-09, cc-by-4.0, 451,486,220 B, and the model-index values. The card text matches: ~120M, lowercase, perf table v1.6.0. NGC shows v1.10.0 and 24,500 h. The NeMo licence is Apache-2.0. Svarah Table 1 matches, including the SSL-large rows. The leaderboard changelog for 31 July 2026 has the removal. `official-verified` is justified because the details come from NVIDIA's own card and the mapping comes from the benchmark authors' own code.

## Changes made

1. **rev/fusion `release_date`**: changed `"2025-01"` to `null`. The record argued that the entry sits above the 2024-10 entries in a newest-first changelog. That argument does not hold. The display order exactly matches a descending sort of file names, so the position is not independent evidence. Another entry has the same mismatch: premium diarization has link text 2024-10-08 but the file is `2024-10-29-...`. That leaves the entry header (2024-01-06) against the file name (2025-01-06), which is unresolved. The Wayback Machine could not be reached.
2. **rev/fusion `notes`**: rewrote the date clause to match point 1.
3. **openmoss/moss-transcribe-diarize-pro `deprecation_notes`**: added that lifecycle `GA` is inferred and not stated. No GA label exists. The model is tagged 推荐, priced and snapshot-pinned, while other models carry an explicit Beta tag or have Preview in the name. The value was kept.
4. **openmoss/moss-transcribe-diarize-pro `long_form`**: added an official-doc contradiction. The model page gives max output 16k, while the API reference allows `max_new_tokens` from 1 to 40000.
5. **openmoss/moss-transcribe-diarize-pro `notes`**: added that the official model page marks 流式 (streaming) as supported and `/v1/realtime` as 不支持 (not supported). That streaming means SSE result events for an uploaded file, so `streaming: none` (no live audio input) was kept. I also noted that the API has no language parameter or field.
6. **unknown/conformer-large-120m `strengths[2]`**: reworded the Common Voice text so it reads as WER 8.0, with the 'MCV Test 6.1' column header against the model-index label CV 7.0, plus CV 8.0 = 9.48. The values are unchanged.
7. **sources.csv S-WS11CLOUD8-016 `notes`**: added the second mislabelled changelog file and the file-name sort observation.

## Not re-verified in this pass

- The arXiv 2601.01554 v1 and v7 table values behind the MOSS lineage note: `arxiv.org/html/2601.01554v1` returned 404 and the export API timed out. The abs page confirms v1 (2026-01-04) through v7 (2026-07-17) and the "128k ... 90-minute" abstract text. The lineage stays a "plausibly" claim.
- Current Open ASR Leaderboard rows: the results dataset returns HTTP 401.

## Validation

The JSON parses (4 records). The CSV header is exact, with 47 rows of 9 fields each. Every local source_id is cited. The external ids (S-WS03-011, S-WS05-011, S-WS07-172, S-WS07-178) are intentional cross-workstream references.
