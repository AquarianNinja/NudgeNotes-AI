# WS11-cloud2a skeptic pass (attempt 1)

Date: 2026-12-13. Files: `data/partials/WS11-cloud2a-models.json` (7 records: google/gemini-2.5-pro, google/gemini-3-pro, google/gemini-3.1-pro-preview, google/gemini-2.5-flash, google/gemini-2.5-flash-lite, google/gemini-3-flash-preview, google/gemini-3.1-flash-lite), `data/partials/WS11-cloud2a-sources.csv` (35 sources).
Method: re-open the cited official Google pages (Gemini API docs on aistudio.google.com/docs, Google Cloud Gemini platform docs, pricing pages, DeepMind model cards) with WebFetch and try to refute identity, API id strings, lifecycle, streaming, native diarization and price for each record; check the Gemini API deprecations page and changelog. model_id values are never changed.

## Progress

- Started. Skeleton written before any web checks.
- Gemini API deprecations page, changelog, audio guide, pricing page, thinking page and all six aistudio model pages re-opened (2026-12-13).
- Google Cloud model pages (2-5-pro, 2-5-flash, 2-5-flash-lite, 3-flash, 3-1-flash-lite, 3-1-pro), model-versions page and Model Garden pricing page downloaded and parsed (raw HTML tables, not a summariser).

## Re-checked and confirmed (no change)

- All seven API id strings exist exactly as written on the Gemini API deprecations table and model pages: gemini-2.5-pro, gemini-2.5-flash, gemini-2.5-flash-lite, gemini-3-pro-preview, gemini-3.1-pro-preview (+ -customtools), gemini-3-flash-preview, gemini-3.1-flash-lite. No plain `gemini-3-pro` id exists (deprecations page lists only -preview, -image, -image-preview). Cloud 3-pro URL returns 404 to curl.
- Lifecycle, Gemini API: gemini-2.5-pro shutdown 2026-12-01, auto-routes to gemini-3.8-flash; gemini-2.5-flash shutdown 2026-12-01, auto-routes to gemini-3.5-flash-lite; gemini-2.5-flash-lite "not deprecated ... served until further notice", access limited to prior 2.5 users, new projects told to use Gemini 4 Hydrogen or 3.5 Flash-Lite; gemini-3-pro-preview deprecation announced 2026-02-26, shut down 2026-03-09, id now points to gemini-3.1-pro-preview (changelog verbatim); gemini-3.1-pro-preview and gemini-3-flash-preview: Preview, no shutdown date (3 Flash replacement gemini-3.6-flash); gemini-3.1-flash-lite GA 2026-05-07, shutdown 2027-05-07, replacement gemini-3.5-flash-lite; preview snapshot dates (2.5 Pro previews 2025-12-02, 2.5 Flash previews 2025-11-18 / 2026-02-17, 2.5 Flash-Lite preview 2026-03-31, 3.1 Flash-Lite preview 2026-05-25) all match.
- Lifecycle, Google Cloud: 2.5 Pro / 2.5 Flash GA, released 2025-06-17, retirement 2026-10-20; 2.5 Flash-Lite GA, 2025-07-22, retirement 2026-10-20 (banners still shown, page "Last updated 2026-12-11 UTC"); 3 Flash and 3.1 Pro Public preview (Pre-GA terms), global only; 3.1 Flash-Lite GA 2026-05-07, retirement "May 7, 2027 or later", global + multi-region us/eu. Dagger footnote (models may remain accessible through the Gemini API) confirmed.
- Streaming "none": Live API "not-supported" on every Gemini API model page and "Gemini Live API: Not supported" on every Cloud page. Audio guide points to Live API / Cloud Speech-to-Text for real-time. Kept.
- native_diarization "no": audio guide shows only prompt-elicited "Speaker 1, Speaker 2" labels and segment MM:SS timestamps; no word-level timestamps mentioned. Kept.
- Audio limits: 32 tokens/s, 9.5 h per prompt, 20 MB inline (audio guide) vs 100 MB (changelog 2026-01-08 "increased from 20MB to 100MB"), formats list, 16 Kbps downsample, mono mix; Cloud 8.4 h / 1M tokens, 256 MB inline, 2 GiB minus 500 KiB, 15 MiB URL, 500 MiB input limit. All confirmed.
- Prices (Gemini API, per 1M tokens): 3.1 Pro Preview $2/$4 in, $12/$18 out, Batch/Flex $1/$2 and $6/$9, Priority $3.60/$7.20 and $21.60/$32.40, free tier not available; 3 Flash Preview $0.50 / $1.00 audio, $3.00 out, Batch $0.25/$0.50/$1.50, Priority $0.90/$1.80/$5.40; 3.1 Flash-Lite $0.25 / $0.50 audio, $1.50 out, Batch $0.125/$0.25/$0.75, Priority $0.45/$0.90/$2.70; 2.5 Flash-Lite $0.10 / $0.30 audio, $0.40 out, Batch $0.05/$0.15/$0.20, Priority $0.18/$0.54/$0.72; replacement rates 3.8 Flash $0.75/$3.75 to 2026-12-31 and $1.50/$7.50 from 2027-01-01, 3.5 Flash-Lite $0.30/$2.50. Pricing page has no 2.5 Pro, 2.5 Flash or 3 Pro Preview section (both halves of the page checked).
- Prices (Cloud, raw table): 2.5 Pro $1.25/$2.50 in, $10/$15 out; 2.5 Flash text $0.30, audio $1.00 (<=200K) / $0.30 (>200K) as printed, out $2.50; 2.5 Flash Lite $0.10, audio $0.30, out $0.40; 3.1 Pro Preview global $2/$4 in, $12/$18 out; 3 Flash Preview Standard table shows only input rows ($0.50, audio $1.00), no output row, so the record's flagged $3.00 assumption stands; 3.1 Flash-Lite global audio $0.50 / out $1.50, non-global $0.55 / $1.65; 50% credits-back footnote present.
- Derived $/h arithmetic re-computed for all 13 routes (115,200 audio tokens + 10,500 output tokens): 0.249, 0.356, 0.178, 0.141, 0.039, 0.019, 0.147, 0.073, 0.073, 0.037, 0.081, 0.126, 0.061, ~0.36 all correct. 9.1 h, 1.74 h and ~6 h derivations correct.
- Thinking defaults per model (3.1 Pro high; 3.1 Flash-Lite minimal; 3 Flash high; 3 Pro Preview high, low/high; 2.5 Flash-Lite off) and "pricing is the sum of output tokens and thinking tokens" confirmed.

- Rate limits page (per project, RPM/TPM/RPD, spend caps $10 / $200 / $200 per 10 min, "not guaranteed", preview "more restricted"), Files API (100 MB threshold, 20 GB/project, 2 GB/file, 48 h), Additional Terms (effective 2026-03-23; EEA/CH/UK paid-only; unpaid used for improvement with human review; paid not used, limited-period abuse logging, cached in any country), Cloud ZDR page (training restriction incl. pre-GA, ToS 4.3 logging, 24 h in-memory cache) and Cloud audio-understanding page (speaker A/B prompt, audio_timestamp, 1 file per turn) all confirmed.
- Models overview: preview "deprecated with at least 2 weeks notice"; latest alias 2-week email notice. Confirmed.
- Gemini 3 Pro launch blog (2025-11-18): "$2/million input tokens and $12/million output tokens for prompts 200k tokens or less", preview, free with rate limits in AI Studio. Confirmed.
- Model cards: 3.1 Pro "based on Gemini 3 Pro", published 2026-02-19; 3.1 Flash-Lite "based on Gemini 3 Pro", published 2026-03-03. Gemini 3 Pro card PDF is titled "Gemini 3 Pro Model Card (May 2026)"; body text could not be extracted (compressed PDF, no PDF library), so its architecture wording was not re-read; left unchanged. Gemini 2.5 report section 2.1 "sparse mixture-of-experts (MoE) transformers with native multimodal support" confirmed.
- Indic DiarBench (arXiv 2607.23808v1, 26 Jul 2026): Gemini 3 Pro DER 74.0, Miss 41.7, FA 5.8, Confusion 26.5, WDER 33.0; ref [25] accessed 2026-03-05; no API string. Confirmed.
- "175 text tokens per minute" output assumption: confirmed on the gemini-transcribe-1 model page footnote (an estimate for pricing).
- Benchmark rows cited (B-WS03-128..148, 205..211, 219..225, 444..457) exist in WS03-benchmarks.csv under the stated model_ids with the stated values (e.g. 2.82 / 3.58 / 2.86 / 2.93 / 3.43 / 5.14 / 5.17 AA-WER; 8.69x, 23.89x, 25.09x, 102.23x, 103.66x, 100.98x speed; 9-min chunking only on 2.5 Flash-Lite rows).
- verification_status "official-verified" is justified for all 7 records: every identity rests on Google's own model pages / deprecations table, not on a leaderboard listing.

## Changes made

1. All 7 records, `languages`: "115 languages" -> "109 languages". The Cloud google-models page (Last updated 2026-12-12 UTC) lists 109 language codes after "All Gemini models can understand the following languages" (counted twice from the raw HTML, by code and by separator; "115" does not occur on the page). Note added that discovery recorded 115.
2. google/gemini-2.5-pro, `deprecation_notes`: Cloud recommended replacement was "gemini-3.8-flash, gemini-3.5-flash-lite or Gemma 4"; the raw Cloud lifecycle table row for gemini-2.5-pro says "gemini-3.8-flash or gemini-3.5-flash" ("or Gemma 4" is only on the 2.5 Flash-Lite row). Corrected.
3. google/gemini-3-pro, `version`: "the Cloud URL .../models/gemini/3-pro redirects to the model overview" made precise: the former Vertex AI URL redirects to the Google models overview; the docs.cloud.google.com/gemini/platform/models/gemini/3-pro URL returns HTTP 404 (curl and WebFetch, 2026-12-13). Identity conclusion unchanged.
4. google/gemini-3.1-pro-preview, Cloud route: `endpoint` now notes Interactions API and Chat Completions API supported, Live API not supported (Cloud model page APIs table); `rate_limits` "Not stated on the model page" replaced with the listed consumption options (Standard/Flex/Priority PayGo, Batch, Provisioned Throughput except -customtools; numeric limits not stated).
5. google/gemini-3-flash-preview, Cloud route: `endpoint` notes Chat Completions supported, Interactions and Live API not supported; `rate_limits` null -> consumption options (Standard/Flex/Priority PayGo; Provisioned Throughput supported).
6. google/gemini-3.1-flash-lite, Cloud route: `endpoint` notes Interactions and Chat Completions supported, Live API not supported; `rate_limits` adds Flex PayGo and Provisioned Throughput.
7. google/gemini-2.5-flash and google/gemini-2.5-flash-lite, Cloud routes: `rate_limits` null -> "Standard PayGo with Usage Tiers, Priority PayGo, Batch inference; Provisioned Throughput supported" (numeric limits not stated).
8. Sources CSV: S-WS11CLOUD2A-024 notes now give the per-row recommended upgrade exactly as printed (see change 2); S-WS11CLOUD2A-025 notes "115" -> "109 language codes" and the 3-pro redirect wording fixed (see change 3); S-WS11CLOUD2A-032 `published_or_updated` blank -> 2026-03-03 (card says "Published 3 March 2026").

No change to any model_id, lifecycle, streaming, native_diarization, price value or verification_status: none could be refuted.

## Not re-verified in this pass

- Gemini 3 Pro model card PDF body (architecture wording, family list, "2026-05 last updated" beyond the PDF title). Not refuted; left as is.
- Artificial Analysis leaderboard pages themselves (rows were checked only against WS03-benchmarks.csv); VibeVoice-ASR, WildASR, MOSS and AfriSpeech row values (B-WS05/B-WS07/B-WS03-357x) were checked only for existence, not re-read at source.
- Whether Google Cloud still serves gemini-2.5-pro / -flash / -flash-lite after the passed 2026-10-20 retirement (banners unchanged; no Cloud statement found). Kept as recorded.
- Gemini API per-model Interactions API support for the preview models (no page states it).

## Validation

- `WS11-cloud2a-models.json` parses (7 records; model_ids unchanged; written with the original 1-space indent, byte-identical apart from the edits).
- `WS11-cloud2a-sources.csv` header exact, 35 rows, 9 columns each; every source_id referenced in the JSON exists and none is unused.
- All 30 benchmark ids cited in the records exist in the partials benchmark CSVs.
- Scratch dirs (%TEMP%\ws11-cloud2a-skeptic, %TEMP%\ws11-cloud2a-skeptic-scripts) deleted.
