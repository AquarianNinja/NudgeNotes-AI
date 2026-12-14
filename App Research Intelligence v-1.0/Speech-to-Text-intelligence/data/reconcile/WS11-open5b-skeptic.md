# WS11-open5b skeptic pass (attempt 1)

Date: 2026-12-13. Files: `data/partials/WS11-open5b-models.json` (6 records), `data/partials/WS11-open5b-sources.csv` (25 sources).
Method: re-open the cited official pages with WebFetch (HF Hub API, HF cards, raw GitHub, Liquid docs Markdown, Replicate page, arXiv) and try to refute identity, id strings, lifecycle, streaming, native diarization and price for each record. model_id values are never changed.

## Progress

- Started. Skeleton written before any web checks.
- Finished 2026-12-13. Six records checked, none downgraded; 11 corrections, 3 sources added (see below).
- Note: one early fetch used Git Bash curl with `--ssl-no-revoke`; it got only a redirect stub and its output was discarded. All later raw downloads used PowerShell Invoke-WebRequest with default TLS checks.
- Access: HF Hub API, HF raw READMEs, GitHub API, raw GitHub, arXiv API, Liquid docs (.md), liquid.ai pricing/blog, Replicate page and docs, watsonx us-south specs all reachable. platform.moonshot.ai and openrouter.ai/api/v1/models returned HTTP 503 again (consistent with the corporate filter; not circumvented). Replicate's embedded page JSON was read with PowerShell Invoke-WebRequest into %TEMP% (WebFetch strips it).

## Re-checked and confirmed (no change)

| model_id | Identity check (2026-12-13) | Key claims re-checked | Verdict |
| --- | --- | --- | --- |
| ibm-granite/granite-speech-3.3-2b | HF API: sha 4ac2f02f41, createdAt 2025-04-28, lastModified 2026-04-07, apache-2.0, not gated, BF16 3,009,285,376, tags incl. deploy:azure, eval-results. Refs main/granite-speech-3.3.2-2b 085cb63a8b/granite-speech-3.3-2b 6ff8b9f6a8; commit 14ad7c84c6 'Upload folder ... (#6)' 2025-06-19 | Card title 'Granite-speech-3.3-2b (revision 3.3.2)', Release Date June 19, 2025, 5 ASR languages, AST incl. En->ja/zh; no timestamps/diarization/streaming/punctuation statement; 'malformed prompt ... echoes it'; hallucination 'remains uncertain'; transformers>=4.52.4; max_new_tokens=200, max_model_len=2048; tech report 'covers initial release only'. Replicate 2B URL HTTP 404. Still in HF Granite Speech collection (lastUpdated 2026-11-19). | confirmed; official-verified justified (IBM-owned HF card) |
| ibm-granite/granite-speech-3.3-8b | HF API: sha 5670dcfae4, createdAt 2025-04-14, lastModified 2026-04-02, apache-2.0, BF16 8,648,711,424. Refs match (4 branches). Commits: 3.3.1 2025-05-16, 3.3.2 upload f2dd4c2999 2025-06-19 | Card '(revision 3.3.2)', 3.3.1->3.3.2 multilingual note. Replicate page JSON: owner ibm-granite, model is_official true, latest_version 688e7a94..., billing '$4.90 per million output tokens', 'or around 204,081 tokens for $1', metric token_output_count, price '$0.001525 per second' (H200), p50 '$0.0045'; schema defaults max_tokens 512, temperature 0.6, top_p 0.9. Replicate official-models doc: always warm, stable API, charged by output not run time. watsonx us-south: 18 models, none speech. IBM docs page still links Replicate 3.3-8b. | confirmed; Replicate route and derived ~$0.05/h hold (derivation clearly flagged) |
| liquidai/lfm3-audio-2b | HF API: LiquidAI/LFM3-Audio-2B sha 58b8831d76, createdAt 2026-09-08, lastModified 2026-12-03, licence other/lfm1.0, any-to-any, BF16 2,002,332,928; first commit 9d49701c37 'LFM3-Audio-2B' 2026-10-27. Liquid API models page lists `lfm3-audio-2b` (Text, audio -> Text, speech, 32K) | Card: LiveASR 'Perform live ASR.' English only, ~0.96 s chunks, re-prompt after 30 s; 'Perform ASR.' lets the model infer the language; no timestamps/diarization. Pricing page: audio in $2.00, text out $1.00, audio out $10.00 /MTok; only Liquid Console. Audio guide: WAV base64 only, 16 MB, '12.5 tokens a second', /audio/transcriptions, /audio/speech, /realtime not supported yet. Deprecations page: not deprecated; replaces LFM2.5-Audio-1.5B and LFM2-Audio-1.5B. Audio Models page: 'Recommended' under 'Latest release' LFM3 heading. ZDR-by-default for paid endpoints confirmed. Blog dated 2026-10-27; arXiv 2612.00514 published 2026-11-30. | confirmed; streaming native (LiveASR, English) and route streaming none both hold |
| liquidai/lfm3-omni-2b | HF API: sha 8a1db8d121, createdAt 2026-10-21, lastModified 2026-12-02, lfm1.0, BF16 2,166,928,384; first commit ce2458cbce 2026-10-27; API id `lfm3-omni-2b` listed | Card: '2.17B total', `Perform ASR in <language>.` only (no language-free prompt), no live-ASR mode, GGUF 'realtime speech server'; 'designed to run efficiently on phones'. Same prices as Audio. Omni Models page: 'Recommended'. Not on deprecations page. | identity confirmed; streaming unknown and language_detection unknown are justified; runtime detail corrected (see changes) |
| moonshotai/kimi-audio-7b | HF API: sha d90be7113c, createdAt 2025-04-25, lastModified 2025-05-29, mit, BF16 9,766,336,640, library kimi-audio; commits 2025-04-25..2025-05-29 | Card: 'base model without fine-tuning. So it cannot be used directly.'; licence Apache-2.0 (Qwen-derived) + MIT. Whisper encoder LFS sha256 95351aff... (base) vs d677ab65... (Instruct) differ; vocoder a043a75a... shared. GitHub: pushed_at 2025-06-21, last commit 2025-06-03, not archived, licence null. moonshotai HF org: no newer Kimi-Audio repo. | confirmed; lifecycle research justified |
| moonshotai/kimi-audio-7b-instruct | HF API: sha 9a82a84c37, createdAt 2025-04-25, lastModified 2025-05-29, mit, BF16 9,766,336,640 | README news lines (2025-04-25 Instruct, 2025-04-27 base, 2025-05-29 fine-tuning); ASR prompt 'Please transcribe the following audio:'; streaming only in the speech-output detokenizer; no vLLM/Transformers support stated. Liquid blog lists 'Kimi-Audio-7B-Instruct' at 10B, 5.3 English WER. | confirmed |

arXiv API: 2505.08699 (published 2025-05-13, v2 2025-05-14), 2504.18425 (2025-04-25), 2608.19936 (2026-08-20, Lebryk et al.), 2612.00514 (2026-11-30) all match S-010, S-024, S-025, S-016.
Disk sizes re-derived from recorded byte counts (6,092 / 17,439 / 4,152 / 4,481 / 22,627 MB) are consistent.

## Changes made

No model_id and no verification_status changed: all six identities rest on developer-owned HF repos plus developer docs (IBM, Liquid AI, Moonshot AI), not on leaderboard listings. No lifecycle, streaming, native_diarization or price field was refuted.

1. **granite-speech-3.3-2b `version`**: branch granite-speech-3.3-2b @ 6ff8b9f6a8 is the 2025-06-12 'update generation config defaults (#3)' commit (the last before the 3.3.2 upload), not a commit from the April release. The wording now says it holds the original 2025-04-28 weights.
2. **granite-speech-3.3-8b `version`**: branch granite-speech-3.3-8b @ 872f56049b is a 2025-05-14 README commit (the last before 3.3.1). It is now described as holding the original 2025-04-14 weights.
3. **Both Granite `deprecation_notes`**: added that the IBM Granite docs site opens with 'This documentation site is no longer being updated'. Its lineup (5.0-470m-turboctc + 4.1 variants; no 5.0-2b) is therefore not an authoritative status list. The "superseded, not deprecated" verdict and GA lifecycle stand.
4. **granite-speech-3.3-8b Replicate route `data_retention`**: "web predictions kept until deleted manually" is now the live wording: web-interface prediction data "is kept indefinitely" (deletable manually).
5. **lfm3-audio-2b and lfm3-omni-2b route `free_tier`**: preserved a contradiction. The billing guide gives a one-time $2 for the personal workspace only ("Additional organizations you create don't get a trial"). The pricing page says "Every new organization starts with $2 in free credit".
6. **lfm3-audio-2b `local.devices`**: the quote "runs locally on laptops and edge devices" does not name phones. The "phones/edge devices claimed" wording was corrected. **`notes`** now records that the `local-mobile` deployment value rests only on that claim plus Liquid's generic llama.cpp iOS & Android guide. That guide does not name LFM3-Audio-2B (new source S-WS11OPEN5B-028). The value is kept but flagged as weak.
7. **lfm3-omni-2b `local.runtimes`**: "ONNX Runtime / WebGPU (official ONNX export; ... WebGPU Space)" was refuted as a combined claim. Liquid's WebGPU Space defaults to `LiquidAI/LFM3-Omni-2B-GGUF` through a bundled JS runtime and references no ONNX file. The entry is now split into an ONNX Runtime entry (official LiquidAI ONNX repo, not on the card) and an in-browser WebGPU entry (GGUF-based Space).
8. **lfm3-omni-2b OpenVINO provenance** (`local.runtimes`, `local.quantizations`, `strengths`): the OpenVINO INT4/INT8/FP16 checkpoints are owned by the OpenVINO (Intel) HF org (created 2026-11-19), not by Liquid. Liquid's card only links them. The wording no longer implies they are Liquid builds (new source S-WS11OPEN5B-027).
9. **lfm3-omni-2b `notes`**: the 'browser' rationale now cites the GGUF-based Space (new source S-WS11OPEN5B-026) instead of the ONNX export. Added that the card's inference table lists only BF16/GGUF/OpenVINO. Added that punctuation_casing 'yes' rests on the shared Audio Capabilities guide example.
10. **source_ids**: S-026 and S-027 added to lfm3-omni-2b; S-028 added to lfm3-audio-2b.
11. **sources.csv**: new rows S-WS11OPEN5B-026 (WebGPU Space), -027 (OpenVINO repos) and -028 (Liquid llama.cpp iOS & Android guide). Skeptic notes appended to S-004 (docs banner), S-006 (Replicate JSON re-read), S-007 ("kept indefinitely"), S-012 (OpenVINO links are Intel-owned; no MLX/ONNX/WebGPU rows on the card), S-018 (trial-credit contradiction) and S-020 (repo existence confirmed).

## Not re-verified in this pass

- Benchmark-row mappings (B-WS03-1708/1709/1713/1714/2054/2095/2096, B-WS07-019/109) and the Open ASR eval YAML values were not re-read. Only record identity and capability fields were in scope.
- Hosted Moonshot route and OpenRouter listings: HTTP 503 again (corporate filter); still unverifiable.
- Microsoft Foundry listing for granite-speech-3.3-2b (client-rendered; HF tag deploy:azure re-confirmed only).
- Liquid Console per-model ZDR flag (needs login).
- Full text of arXiv 2612.00514 and 2504.18425 (metadata only).

## Validation

- `WS11-open5b-models.json` parses (6 records; indent 1, UTF-8, trailing newline as before). Every record and route source_id resolves to a row in the CSV.
- `WS11-open5b-sources.csv` header is exact: `source_id,title,publisher,url,source_type,tier,published_or_updated,accessed,notes`. There are 28 data rows, and the csv module round-trip check passed before the write.
- Scratch files were kept in `%TEMP%\ws11-open5b-skeptic*` and deleted after the pass.
