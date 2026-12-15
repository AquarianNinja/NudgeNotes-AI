# WS11-cloud3a skeptic pass (attempt 1)

Date: 2026-12-13. Files: `data/partials/WS11-cloud3a-models.json` (6 records), `data/partials/WS11-cloud3a-sources.csv` (41 sources at the start, 49 after this pass).
Method: I re-opened the cited official pages and tried to refute each record's identity, model id strings, lifecycle, streaming, native diarization and price, and checked vendor changelogs for deprecations. No model_id was changed.

## Progress

- Started. Skeleton written before any web checks.
- Access. These hosts worked with WebFetch and PowerShell Invoke-WebRequest: raw.githubusercontent.com, api.github.com, elevenlabs.io, developers.zoom.us, zoom.ai, telnyx.com, arxiv.org, huggingface.co and assemblyai.com. developers.deepgram.com and deepgram.com/pricing still returned HTTP 503, which WS10 identified as the local content filter. I did not try to get around it. curl fails here on a schannel revocation check, so downloads used PowerShell into %TEMP%\ws11-cloud3a-skeptic.
- Web checks are done for all 6 records. Edits were applied with one Python script; see Changes made.

## Re-checked and confirmed (no change)

- **deepgram/nova-2: identity, lifecycle and streaming (official).**
  - The `deepgram-api-specs` openapi.yml enum `V1ListenPostParametersModel0` ("Our public models available to all accounts") still lists 29 values, including nova-2 and its 9 variants, with no nova-2-phonecall. The asyncapi.yml `ListenV1Model` lists the same set plus `custom`.
  - The repo was last synced from developers.deepgram.com on 2026-12-11 (#281). Neither spec marks any model deprecated.
  - The Fern-generated Python SDK enum matches.
  - keyterm is "Only compatible with Nova-3", and the skills guide says Nova-2 uses `keywords`.
  - `diarize_model` (batch latest = v2, streaming latest = v1) has no model restriction.
  - GA, `streaming: native` and `native_diarization: yes` stand. The record's price is null (Deepgram pricing blocked), which is correct.
- **deepgram/nova-2 Telnyx route.** The Telnyx pricing page lists "Deepgram Nova 2 STT | $0.005 per minute" ($0.30/h). The Telnyx models doc describes nova-2 as "Previous generation", "~33 languages plus multi" and "Prefer the nova-3 models". All confirmed.
- **deepgram/nova-3-multi: identity (official).**
  - The specs say `language_hint` "Biases language detection toward one or more languages on Nova-3 multilingual (model=nova-3&language=multi)".
  - There is no nova-3-multi value in any Deepgram enum.
  - The skills guide states "55 Nova-3 multilingual languages".
- **deepgram/nova-3-multi: AssemblyAI figures.** The live page has Table 19 (Nova-3 Multi DER mean 32.05%, cpWER mean 52.41%; Nova-3 34.01% / 56.09%; runs 2026-08-20..10-15). Table 25 has a filled dot under Diarization for Nova-3 Multi and a cross for Flux Multi. Both confirmed.
- **deepgram/flux-general-multi: identity and no diarization (official).**
  - `ListenV2Model` = flux-general-en, flux-general-multi.
  - The /v2/listen query bindings and the Python SDK `listen.v2.connect()` have no diarize or diarize_model parameter.
  - The Flux word object has only word, confidence, start and end.
  - The skills guide says "no diarization" and "Flux has no prerecorded mode".
  - `native_diarization: no`, `batch: false` and lifecycle unknown stand.
- **Coval runner (S-032).** Nova-2 runs use registry id `nova-2`, seeded in migration 20260825_0021 (S-049), so `model=nova-2` is sent explicitly and not the API default. No language parameter is sent. Merge hint (b) stands.
- **elevenlabs/scribe_v1.**
  - The models page still lists it under Deprecated models: "First generation speech recognition (outclassed by v2 models)", replacement scribe_v2, "90+ languages", no removal date.
  - The changelog index lists the 2026-11-30 entry, which says requests naming scribe_v1, scribe_v1_base, scribe_v1_turbo or scribe_v1_experimental are transcribed by scribe_v3.
  - Later entries (12-01, 12-02, 12-07) do not mention v1.
  - The Meet Scribe blog is dated 2025-02-26: 99 languages, diarization, word timestamps.
  - `lifecycle: retired` (the record's reading of the redirect), `streaming: none` and a null price stand.
- **elevenlabs/scribe (family label).** The evaluator labels were re-read in Indic DiarBench ("ElevenLabs Scribe [21]", accessed 2026-03-05), AfriSwitch ("Accessed: 2026") and the MOSS card ("ElevenLabs"). None gives a version string. `count_as_distinct_model: false` stays.
- **ElevenLabs API facts.** Endpoint limits are confirmed: file < 5.0 GB, num_speakers max 32, keyterms <= 1000, and zero retention via enable_logging=false is enterprise-only. API pricing is $0.20/h batch and $0.22/h realtime, and scribe_v1 is not listed.
- **zoom/zoom-scribe-en-pro-v2.1.**
  - The speech-configuration page lists `zoom-scribe-en-pro` (product name "Scribe API Pro High-Accuracy"; premium access required; never auto-selected) and gives no version numbers.
  - Diarization is listed for Fast, Batch and Live. `word_time_offsets` is Fast and Batch only.
  - zoom.ai/pricing gives Pro Batch at $0.005/min ($0.30/h) and Pro Live at $0.0067/min ($0.40/h).
  - The zoom.ai footnote reads "Zoom Scribe Pro v2.1 on Huggingface [OpenASR] Leaderboard as of 11/09/2026".
  - The Live mode cap is 120 min with a 30 s idle timeout.
- **verification_status stays `official-verified` on all 6 records.** Each rests on vendor artifacts: Deepgram specs and SDK, the ElevenLabs models page and changelog, and Zoom docs and zoom.ai. None rests on Artificial Analysis, Coval, AssemblyAI or HF leaderboard listings, which only corroborate.

## Changes made

1. **zoom v2.1 `lifecycle`: unknown -> GA.** Zoom's developer changelog announces "the general availability of Zoom AI Services" (entry march-10-2026, published 2026-03-18; Scribe was the first service). GA is recorded as the service status, and the v2.1 snapshot has no separate status (S-043).
2. **zoom v2.1 `deprecation_notes` rewritten.**
   - The claim "developers.zoom.us/changelog/ returned 404" was refuted: the page returned HTTP 200. Its AI Services section has 10 entries and names no Scribe model versions or deprecations.
   - Added that the Live WebSocket API arrived 2026-07-30/08-03 (S-045).
   - Added that the `model` request field was added to Scribe Fast and Batch on 2026-10-15 (S-044).
3. **zoom v2.1 `routes[0].auth` corrected.** The old text, "Bearer access token from a Zoom Build Platform app (OAuth-style token)", is refuted. Auth is an API key created at zoom.ai, sent as `Authorization: Bearer <key>` or `x-api-key`, with no JWT needed (S-046).
4. **zoom v2.1 `routes[0].byok`: unknown -> yes.** It is a per-project, user-creatable API key. Zoom's terms on sharing keys were not reviewed.
5. **zoom v2.1 `weaknesses[1]`.** Backed the "can change silently" point with Zoom's own statement: "your application continuously benefits from model improvements without requiring any re-platforming" (S-047).
6. **zoom v2.1 `notes` and `routes[0].price_notes`.**
   - The footnote date resolves to 9 Nov 2026 (US format). The HF Open ASR Leaderboard version log added `zoom/scribe_v2_pro` on 04-09-2026 and `zoom/scribe_v2.1_pro` on 30-10-2026, so v2.1 was not listed on 11 Sep (S-042). That listing is the earliest dated trace of v2.1. It is not a release date, so `release_date` stays null.
   - The price re-read is recorded.
7. **nova-3-multi `keyword_prompting`.** Fixed a misattributed quote. "Compatible with all Nova-3 models, monolingual and multilingual" describes mid-stream Configure keyterm updates. The keyterm query parameter itself says "Only compatible with Nova-3". Added the 500-token keyterm limit.
8. **flux-general-multi `routes[0].training_use`.** The old text said this was "not confirmed in the v2 schema", which is refuted. `mip_opt_out` is a /v2/listen query parameter in both the AsyncAPI spec (ListenV2MipOptOut) and the Python SDK v2 connect().
9. **flux-general-multi `diarization_notes`, `deprecation_notes` and `merge_hint`.**
   - Added the re-check of the v2 parameter list. The SDK 7.4.0 changelog line mentioning diarize_model is ambiguous; this is noted.
   - Added Coval's Flux settings (eot_threshold=1.0, eot_timeout_ms=60000, ForceEndTurn) as a benchmark condition.
   - Added AssemblyAI's quote of Coval: "Deepgram Flux Multilingual" ranks 31 of 31 with a pooled WER of 6.56%.
10. **nova-2 `deprecation_notes`, `routes[0].price_notes`, `notes` and `merge_hint`.**
    - Spec sync date 2026-12-11 with no deprecated markers.
    - Telnyx's $0.0077/min "Deepgram direct" figure comes from "public rate cards, Aug 2026".
    - `code_switching: documented` rests on the Telnyx host docs ("plus multi"), not on a Deepgram page.
    - Coval's registry id is `nova-2`, and its full query string is now recorded.
    - WildASR Table 5 states its language conditioning ("Prompt and/or SDK language code").
11. **scribe_v1 `routes[0].price_notes` and `deprecation_notes`.**
    - Added the 2026-11-17 changelog: $0.20/h batch and $0.22/h realtime "for every Scribe model on all self-serve and Business plans". On that wording scribe_v1 was $0.20/h from 11-17 until the 11-30 redirect. The numeric field stays null.
    - Added the re-confirmation of its Deprecated-models listing (S-048).
12. **elevenlabs/scribe `routes[0].price_notes` and `notes`.** The $0.20/h rate dates from 2026-11-17, and prices at the evaluation dates (Jan-Aug 2026) were not re-verified. Added the label re-check.
13. **source_ids.** Added S-042..047 to the zoom record (S-043..047 also on its route), S-048 to both ElevenLabs records and routes, and S-049 to nova-2 and flux-general-multi (record level).
14. **sources.csv.**
    - Added S-042 (HF Open ASR Leaderboard init.py version log, leaderboard, B), S-043/044/045 (Zoom AI Services changelog entries, C), S-046 (Zoom AI Services auth page, C), S-047 (Zoom "Introducing Zoom AI Services" blog, C), S-048 (ElevenLabs changelog 2026-11-17, C) and S-049 (Coval registry seed migration, B).
    - Appended skeptic notes to S-005, -006, -012, -013, -015, -028, -029, -030, -031, -032, -036 and -037.

## Not re-verified in this pass

- All developers.deepgram.com and deepgram.com pages (S-029, S-030) still returned HTTP 503 and were not circumvented. These details still rest on WS10's earlier reads or remain unknown:
  - Deepgram first-party prices for all three Deepgram records.
  - Nova-2's own language list.
  - flux-general-multi's release date and GA status.
  - The diarization page's "Streaming: Flux STT" line.
- nova-2 `release_date` 2023-09-19 still comes only from Artificial Analysis' payload (Tier B).
- The Telnyx streaming route for Deepgram models, and whether Telnyx forwards mip_opt_out.
- Whether `zoom-scribe-en-pro` serves v2.1 today. This is inferred from AA and Coval labels, and Zoom gives no version string in the API response.
- For the merger: I checked the catalog records `zoom/zoom-scribe-en`, `zoom/zoom-scribe-en-pro` and `zoom/zoom-scribe-multilingual`. All three have lifecycle unknown and auth "Bearer access token (Zoom Build Platform app)". The GA changelog entry (S-043) and the API-key auth page (S-046) apply to them too. I did not edit the catalog, which is outside this batch.
- Double-count risk: both this record and catalog `zoom/zoom-scribe-en-pro` have `count_as_distinct_model` not false. The merge_hint already says to show one Zoom Pro leaderboard entry. I left the flag unchanged because the brief treats different versions as different records.

## Validation

- The JSON parses (6 records, same 1-space formatting).
- The CSV header is exact, with 49 rows of 9 fields each.
- Every S-WS11CLOUD3A id cited in the JSON is defined, and every defined id is cited.
- Only the edited CSV rows differ from git, so quoting of the other rows is unchanged.
- The scratch directories %TEMP%\ws11-cloud3a-skeptic and %TEMP%\ws11-cloud3a-skeptic-scripts were deleted after use.
