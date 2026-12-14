# WS11-cloud7 skeptic pass (attempt 1)

Date: 2026-12-13. Files: `data/partials/WS11-cloud7-models.json` (4 records), `data/partials/WS11-cloud7-sources.csv` (29 sources).
Method: re-open the cited official pages with WebFetch and try to refute identity, model id strings, lifecycle, streaming, native diarization and price for each record; check vendor changelogs for deprecation. model_id values are never changed.

## Progress

- Started. Skeleton written before any web checks.
- Web checks done for all 4 records (WebFetch; curl HTTPS fails on this machine with a certificate-revocation error and was not worked around). Edits follow.

## Re-checked and confirmed (no change)

- **nari/qwen3-asr-fast**: models-and-pricing lists STT ids `qwen3-asr` (Standard, USD 0.06 per input audio hour) and `qwen3-asr-fast` (Fast, USD 0.12/h; "sub-50 ms server-side ... time-to-final-segment"), with no preview/beta/deprecated label. The AsyncAPI spec has the model enum `qwen3-asr`/`qwen3-asr-fast`, the 30-code language enum matching the record, `word_timestamps` + `transcript.words`, a single server `wss://api.narilabs.com/` and no speaker fields. transcribe-audio confirms the endpoint, 16 kHz PCM16 mono, 36 s utterance cap, 60 s idle, 128 KiB, prompt, manual commit / server_vad, partials, and no batch/file endpoint. Rate limits: Paid Tier 1 (single purchase >= USD 100) 20 STT connections, per organization per API region. llms.txt lists no changelog/status page, `/changelog` is 404 and request-logs gives no retention. Coval `nari.py` calls the same endpoint with default `qwen3-asr-fast`. arXiv 2611.20064 (Doyeob Kim, 2026-11-15, v1 only) matches. `official-verified` is justified (vendor docs list the exact id). streaming native, diarization no and price kept.
- **bytedance/doubao-asr**: pricing page (updated 2026.11.23 17:14:26) confirms 2.0 streaming CNY 1/h and file CNY 0.8/h, and, under 历史模型价格, 大模型流式语音识别 CNY 4.5/h (prepaid 4.4-2.4), concurrency edition CNY 1,500/concurrency/month, 正式版 default 10 concurrency, +CNY 100; file standard CNY 2.3/h (prepaid 2.2-1.2), turbo 4.5, idle 1.2; 20 QPS / 500 h per half hour. USD conversions at 6.6806 check out (4.5 -> 0.6736, 2.3 -> 0.3443, 1,500 -> 224.53). The streaming API doc (2026.08.06) confirms the 1.0 ids `volc.bigasr.sauc.duration`/`.concurrent`, 2.0 `volc.seedasr.sauc.*`, the three wss endpoints, both auth schemes, hotwords 100 tokens / 5,000 words, context 800 tokens / 20 turns, and "建议使用ASR2.0时开启，ASR1.0不推荐" for speaker info. The file API doc (2026.06.26) confirms 1.0 `volc.bigasr.auc`, submit/query URLs, <512 MB, speaker info "10人以内，效果较好", 5,000 hotwords. The product overview (2026.03.19) confirms diarization (CN/EN), word timestamps and punctuation for streaming and file, plus <=5 h. The product news (2026.11.23) has Doubao ASR 2.0 in 2025-12, idle in 2025-09 and turbo in 2025-07. The Qwen3-ASR card has "Doubao-ASR" (public and internal tables) and "Doubao-ASR-1.0" (song table). arXiv 2601.21337v2 §4.1 cites "Doubao-ASR (Bai et al., 2024)" = Seed-ASR arXiv 2407.04675. Identity and `official-verified` kept.
- **bytedance/doubao**: the MOSS card row "Doubao" is AISHELL-4 18.18/27.86 and AliMeeting 25.25/37.57, with no footnote or link in the card. arXiv 2601.01554 v1 is 2026-01-04 and v7 is 2026-07-17. `leaderboard-only`, `lifecycle: unknown` and the family-label treatment are appropriate.
- **ibm/watson-speech-to-text**: Picovoice `engine.py` calls `recognize(audio=f, content_type="audio/flac", smart_formatting=True, end_of_phrase_silence_time=15)` with no model, reads `results[0]` and caches `.ibm` files. The README IBM row is 10.9/26.2/11.7/39.4, average 22.0. Release notes (last-updated 2026-06-30, latest entry 2026-06-29 parameter_set) show previous-generation models deprecated 2023-02-15 and discontinued from 2023-08-01, `hints` GA on 2025-10-07, LSM GA entries, and no deprecation of next-generation models or the service. models-use (2025-02-17) still names en-US_BroadbandModel as the default. models-ng (2025-02-17) has en-US_Multimedia/en-US_Telephony as GA. Speaker labels: up to six. Pricing page: Lite 500 min, Plus 100 concurrent, Premium unlimited concurrency, and no prices shown. A Bing search found no 2025-2026 withdrawal notice. lifecycle GA, streaming native and diarization yes kept.

## Changes made

1. **bytedance/doubao-asr `lifecycle`**: changed `deprecated` to `GA`. No vendor page declares a deprecation or shutdown: the pricing page (2026-11-23), product news (2026-11-23), product overview (2026-03-19) and both API docs have no 下线/停止/不再/migration text. The 1.0 resource IDs are still documented as accepted, and the historical price entry still says 正式版 (production edition). The synthesis brief requires a shutdown date for `deprecated`, and none exists. The old value was the workstream's own mapping of the "历史模型价格" label.
2. **bytedance/doubao-asr `deprecation_notes`**: rewritten. It now says "legacy generation, no vendor deprecation" and lists the pages checked, the API doc dates and the advice to prefer 2.0 for new integration.
3. **bytedance/doubao-asr `weaknesses[0]`**: "no longer in the current model list" became "reportedly no longer ...". The model-list page body (docs/6561/2499930) did not render to WebFetch, so I could not re-check it.
4. **bytedance/doubao-asr `notes`**: added a caveat. Only Table 7 says "Doubao-ASR-1.0", while Tables 3 and 4 say plain "Doubao-ASR". The report v1 is dated 2026-01-29, 1-2 months after the 2.0 release, and no call date is given. So mapping the unversioned rows to 1.0 is an inference.
5. **nari/qwen3-asr-fast `deprecation_notes`**: added that `GA` is inferred, because there is no GA/preview/beta label and no changelog page (`/changelog` returns 404).
6. **nari/qwen3-asr-fast `routes[0].training_use`**: made more precise. The policy says Nari "may in the future" train on de-identified content and that this is "not a representation that training on customer content is currently taking place".
7. **nari/qwen3-asr-fast `strengths[1]`**: the Coval TTFS claim now cites its evidence (WS03 rows B-WS03-3049/-3051, S-WS03-026), which this file did not cite before.
8. **nari/qwen3-asr-fast `notes`**: added that `punctuation_casing: yes` rests only on the docs' example output.
9. **ibm/watson-speech-to-text `version` and `routes[0].model_identifier`**: "the default became / currently en-US_Multimedia" is now "release notes say en-US_Multimedia 'will become the default' (future tense, no confirming entry)". The models-use page still says en-US_BroadbandModel, so the current default is marked Not Independently Verified.
10. **ibm/watson-speech-to-text `keyword_prompting`**: added that next-generation models (including en-US_Multimedia) do not support `acoustic_customization_id` or `keywords` (models-ng page).
11. **ibm/watson-speech-to-text `diarization_notes`**: removed the flat "all languages" claim. The page contradicts itself ("available for all languages" vs "restricted to a subset" in its multichannel section), so the notes now record both. Also added that performance is undefined above six speakers and that en-WW_Medical_Telephony lacks speaker labels.
12. **sources.csv S-WS11CLOUD7-007 `tier`**: changed A to B. It is a Coval provider-adapter code file used for identity, not a benchmark result. Other WS11 batches tier the same kind of file B (e.g. S-WS11CLOUD1-018, S-WS11CLOUD3A-012, S-WS11CLOUD4-032).
13. **sources.csv S-WS11CLOUD7-018 `published_or_updated`**: changed 2026-07-09 to 2026-10-31. The HF API gives lastModified 2026-10-31 (commit 10304d9) and createdAt 2026-05-19.
14. **sources.csv S-WS11CLOUD7-004, -021, -025 `notes`**: aligned with changes 6, 9 and 11.

No model_id or verification_status was changed. Nari, Doubao 1.0 and IBM keep `official-verified` because vendor docs name each exact id or route. `bytedance/doubao` stays `leaderboard-only`.

## Not re-verified in this pass

- The Volcengine model list (docs/6561/2499930): WebFetch returned only navigation, and curl HTTPS fails here with CRYPT_E_NO_REVOCATION_CHECK. Disabling the revocation check was refused and not attempted further. The claim that only 2.0 IDs are listed stays the discovery agent's reading.
- The MOSS arXiv footnote linking "Doubao Speech Recognition Model" to docs/6561/1354871: the arXiv HTML v7 returned 404, and the PDF could not be rendered (no pdftoppm).
- IBM per-minute prices: the docs pricing topic still returns HTTP 500, and the product and catalog pages show no prices. They stay null.
- The ECB 2026-12-11 cross rate 6.6806 was not re-fetched. It matches the rate used in the cloud8 batch.
- The Watson logging and information-security pages (S-026, S-027) and the Volcengine terms clause 3.13 (S-014) were not re-opened. They are not key capability claims.

## Validation

The JSON parses (4 records: Nari GA/official-verified; Doubao 1.0 GA/official-verified; Doubao family unknown/leaderboard-only; IBM GA/official-verified). The CSV header is exact, with 29 rows of 9 fields each. Every cited source_id exists in the CSV, and every CSV row is cited. Tiers are now B/C only. The scratch files in %TEMP%\ws11-cloud7 were deleted.
