# WS11 cloud5b - skeptic pass (attempt 1)

Date: 2026-12-13. Files under review: `data/partials/WS11-cloud5b-models.json` (6 records), `data/partials/WS11-cloud5b-sources.csv` (44 sources).
Method: re-open cited official pages (WebFetch), check API id strings, lifecycle/deprecation, streaming, diarization, price; correct in place where evidence is clear. model_id never changed.

## Re-checked and confirmed (no change needed)

- Alibaba decommissioning page (updated 2026-12-07): qwen3-asr-flash-realtime is in the planned-offline row for 2027-03-01 (UTC+8); snapshots -2025-10-27/-2026-02-10 and fun-asr-realtime-2025-09-15/-2025-11-07 retired 2026-10-10; qwen3.5-omni-flash and fun-asr-realtime-2026-02-28 absent. lifecycle values (deprecated / GA / GA) stand.
- Alibaba realtime guide (2026-12-11): qwen3-asr-flash-realtime "stable version" in Singapore + Beijing; fun-asr-realtime-2026-02-28 "latest snapshot version", Beijing only; "Qwen3-ASR-Flash-Realtime does not return transcript timestamps"; no diarization mentioned.
- Alibaba pricing page: qwen3-asr-flash-realtime SG $0.000090/s (10 h free) and Beijing $0.000047/s; fun-asr-realtime-2026-02-28 Beijing $0.000047/s only; qwen3.5-omni-flash SG audio-in $3 / text-out $2.2 per 1M tokens, Beijing $2.48 / $1.83, free quota None, "equivalent to qwen3.5-omni-flash-2026-03-15". All per-hour conversions correct.
- Qwen-ASR-Realtime client events: 27 language codes, corpus.text up to 10,000 tokens, pcm/opus, 16000/8000, 15 MiB per append. Rate limits page: 20 RPS / 60 RPM + 100k TPM as recorded.
- Fun-ASR client events: language_hints for -2026-02-28 = zh, en, ja; auto-detect when unset. Improve-accuracy page names only stable fun-asr-realtime for hotwords/context.
- Qwen-Omni guide: 3 h audio input, 2 GB URL / <10 MB Base64, 113 languages and dialects, 7 tokens/s input audio, recommends qwen3.8-omni-flash for meeting minutes.
- Changelog: qwen3.5-omni-flash SG 2026-03-26 / Beijing 2026-03-30; fun-asr-realtime-2026-02-28 Beijing 2026-03-05; qwen3-asr-flash-realtime SG 2025-10-29 ("11 languages").
- Microsoft retirement schedule (updated 2026-11-24): MAI-Transcribe-1 | 2026-01-23 | Preview | 2026-09-15 | MAI-Transcribe-1.5; MAI-Transcribe-2-Streaming | 2026-08-06 | Preview | 2026-12-04 | none. No 1.5 row.
- MAI-Transcribe-2-Streaming overview / Realtime API / Speech SDK pages (2026-11-30): public preview, no SLA; 4 serving regions; Realtime endpoint wss://{resource}.services.ai.azure.com/mai/v1/realtime?intent=transcription; model = deployment name; PCM16 16/24 kHz; turn_detection only null; 1-hour sessions; SDK string "mai-transcribe-2-streaming" (SDK 1.52.0); no timestamp/diarization/keyword fields. Voice Live how-to (2026-12-09) still lists `mai-transcribe-2-streaming` (preview). Catalog: version 2026-08-06, Lifecycle Preview, no retirement date shown.
- Azure Speech pricing page HTML (embedded data-amount): "MAI Transcribe-1.5" 0.36/h in 26 commercial regions, 0.45 US Gov; no streaming-MAI row. Retail Prices API contains(meterName,'Transcribe'): 44 items, only MAI-Transcribe-2 AzSp/ADM Audio at 0.54/h, effective 2026-10-01, no NextPageLink.
- Alebex: integration guide (wss://asr.alebex.ai/asr/ws, subprotocol token, PCM16LE 16 kHz mono, hotwords 2,000, no timestamp/speaker fields, 10 s idle, 403 at capacity, batch host mentioned); API-access page status "Live"; developer accounts "$0.12 an hour, first hour free", $25 trial credit for 30 days; pricing-models "$0.12 USD / $0.17 CAD".

## Changes log (written incrementally)

### models.json (applied)

1. `alibaba/qwen3-asr-flash-realtime` - `release_date` 2025-10-29 -> **2025-10-27**. The China (Beijing) section of the changelog has an entry dated 2025-10-27 for qwen3-asr-flash-realtime and -2025-10-27. The Singapore entry is 2025-10-29. Note added. Identity, lifecycle (deprecated, offline 2027-03-01), streaming native, no diarization and price 0.324/h are confirmed and unchanged.
2. `alibaba/qwen3.5-omni-flash` - route `sdks` text corrected. The guide says "Qwen3.5-Omni and Qwen3-Omni-Flash support streaming output only", so stream=True applies to all calls and not just to audio output. This is SSE output of a complete input, so `streaming` stays "none" (there is no live audio-input streaming). All other fields are confirmed.
3. `alibaba/fun-asr-realtime-2026-02-28` - `keyword_prompting` changed from "none documented for this snapshot" to a **preserved contradiction**. The changelog entry of 2026-03-05 says it supports "large-scale hotword customization" and "integrates innovative RAG technology". The hotword and context support lists name only the stable fun-asr-realtime, and the client events say "Only the fun-asr-realtime models support context". The matching weakness was reworded and a note added. The note also records the evidence for code_switching "claimed": "flexible switching between Chinese and English".
4. `microsoft/mai-transcribe-2-streaming` - caveat added to `languages`. The overview's language table is the shared MAI-Transcribe table (65 rows, with columns for 2.5 and 2). `price_notes` now says the catalog's "View pricing" link goes to Azure Speech pricing, which also has no streaming row. Lifecycle (preview), version, SDK id, endpoint and price (null) are unchanged. The retirement date 2026-12-04 has passed while the docs still list the model; that contradiction stays as recorded.
5. `microsoft/mai-transcribe-1.5` - the Foundry catalog card https://ai.azure.com/catalog/models/MAI-Transcribe-1.5 now returns data. During discovery it returned "No Data Available". Changes:
   - `version` -> "2026-06-02 (Foundry catalog version)". `release_date` null -> 2026-06-02 (the catalog version id, which equals the AA releaseDate; caveat in notes).
   - `lifecycle` unknown -> **preview** (card: "Lifecycle Preview"). `deprecation_notes` rewritten.
   - `languages` null -> 43, listed (25 from MAI-Transcribe-1 + 18 new). `language_detection` unknown -> yes. `keyword_prompting` unknown -> "keyword/entity biasing (up to 200 keywords)".
   - Route `streaming` "none" -> **null**. No official statement exists, and the top-level value is "unknown".
   - One strength added. Two weaknesses corrected ("no model card / language list" was no longer true).
   - New source S-WS11CLOUD5B-046 added to the record and route `source_ids`.
   - `commercial_use` stays "unknown" and confidence stays "low", because the API id, endpoint, diarization and timestamps are still undocumented. `verification_status` official-verified is justified: the pricing page row, the retirement-schedule replacement entry and the catalog card are all official.
6. `alebex/alebex-stt-realtime` - fixed the source attribution of the Canada data-residency claim. It is on the /pricing overview page and not on /pricing-models (S-036), which has no residency statement when re-read. Added S-WS11CLOUD5B-047 and updated `regions_residency` and `price_notes`. Price 0.12/h, the free first hour, streaming native, no diarization and status "Live" are confirmed.

No `verification_status` downgrades: every record cites official vendor pages for its identity, and none rests on a leaderboard alone. No model_id changed.

### sources.csv (applied)

- S-WS11CLOUD5B-025: the note now records that the MAI-Transcribe-1.5 catalog page was readable in this pass (points to S-046).
- S-WS11CLOUD5B-036: the note is corrected. /pricing-models has no residency statement and no free-tier statement; the Canada claim is on /pricing (S-047).
- Added **S-WS11CLOUD5B-046**: Foundry catalog card for MAI-Transcribe-1.5 (model-card, Tier C).
- Added **S-WS11CLOUD5B-047**: Alebex /pricing overview (pricing-page, Tier C).

## Not re-verified in this pass

- Artificial Analysis embedded hostApiIds and pricePer1kMinutes. The streaming page text did not expose them to WebFetch. The non-streaming page confirms Qwen3.5 Omni Flash $1.51, Fun-Realtime-ASR-preview $2.82 and MAI-Transcribe-1.5 $6.00. These are leaderboard figures, Tier B, and are used only in strengths.
- MAI-Transcribe-2-Streaming status after its 2026-12-04 retirement date. It is still listed as preview on pages updated 2026-12-08/09; the contradiction stays in deprecation_notes.
- microsoft.ai is still blocked by the corporate filter. It was not circumvented.
- ai.azure.com and prices.azure.com refused direct curl, so these were read through WebFetch only.

## Validation

- The models JSON parses (6 records) and every record has the same key set. Formatting is unchanged (indent 1, trailing newline).
- The sources CSV header matches the brief exactly, and all 46 rows have 9 fields.
- Every cited source_id exists, and no source is left unreferenced.
- Scratch folder %TEMP%\ws11-cloud5b-skeptic deleted.
