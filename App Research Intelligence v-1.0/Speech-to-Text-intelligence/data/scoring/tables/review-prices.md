# Review: price-cloud-batch and price-cloud-stream

Adversarial review of both price tables across all shards, 2026-12-14.
Rules applied: `workstreams/_SCORING-BRIEF.md` §5 (header, price definition), `workstreams/_AGENT-BRIEF.md` §2–3 (integrity, tiers), `data/scoring/wiring-decisions.md` (Artificial Analysis (AA) data are internal-use only and never set a list price).

**Result:** no numeric error found and no row edited. Every row I re-traced reproduces from its vendor page or its note. The problems below are policy inconsistencies between shards, rows I could not re-verify because the site is blocked, and stale catalogue route fields. They are listed for the coordinator to decide.

## 1. Scope

| Table | Shards | Rows | Planned in `_plan.json` | Omitted |
| --- | --- | --- | --- | --- |
| price-cloud-batch | T01 T03 T04 T05 T06 T08 T10–T19 T21 T23–T28 T30–T38 (32) | 94 | 170 | 76 |
| price-cloud-stream | T01 T03 T04 T05 T10–T18 T21 T23–T28 T30–T38 (29) | 71 | 97 | 26 |

## 2. Method

1. **Structure.** I loaded every shard and checked five things: the header is exactly `model_id,value,tier,evidence,note`; every row has five columns; every value is numeric; every model_id is in `data/model-catalog.json` and planned for that table; and no model_id appears twice across shards. I resolved every evidence id against `data/source-registry.csv` and `data/partials/WS13-tables*-sources.csv`, and checked that no price row cites an AA source.
2. **Arithmetic.** For all 165 rows I recomputed the value from the rate quoted in the note and compared it with the catalogue route field (`price_batch_usd_per_hour` / `price_stream_usd_per_hour`). This covered:
   - per-minute ×60, per-second ×3600, per-15-s ×240;
   - credits × credit price;
   - tokens: the vendor-documented tokens per second × the input rate, plus the shared output assumption the shards used;
   - diarization surcharges (added when sold separately);
   - currency conversion at the ECB reference rate.
3. **ECB.** I re-read the ECB daily reference file. Its latest date is 2026-12-11: USD 1.0820, JPY 174.42, CNY 7.2284, INR 100.0040, KRW 1434.19 per EUR. That gives these cross rates per USD: CNY 6.6806, INR 92.4251, JPY 161.20, KRW 1325.50. I recomputed all 24 non-USD rows and all of them match to 4 decimals: Gladia ×3, Reson8 ×2, Gnani ×4, Reverie ×2, Sarvam ×2, MOSS, Doubao ×2, AmiVoice ×2, RTZR ×4 and Naver ×2.
4. **Live re-verification.** I re-opened the vendor pricing page or document for each of these:
   - the 15 cheapest and 10 most expensive rows of each table;
   - every row whose value differs from its catalogue route field: 20 extra batch rows and 18 extra stream rows outside the top and bottom groups.

   That is 88 rows. Pages that cover several rows (Speechmatics, Alibaba, Gemini, OpenAI, Azure, AssemblyAI, Zoom, Cloudflare, Telnyx) were checked for every row of that vendor.

   The remaining rows were checked against their notes and catalogue fields, not re-opened live. These are ElevenLabs, Mistral, Rev, Cohere, Saidwire, Z.ai, StepAudio-3-Max, Amazon Transcribe, Smallest, iFLYTEK and Voicegain Kappa.
5. **Exclusions.** I checked that no row uses a free tier, trial credits, a volume or commitment discount, or an AA figure as its price.
6. **Omissions.** For each of the 102 planned-but-absent (model, table) pairs I checked the visible skip lists, then the catalogue mode flags, route prices and price notes.

## 3. Structural results

| Check | Batch | Stream |
| --- | --- | --- |
| Header exact | all 32 shards | all 29 shards |
| Rows with 5 columns and numeric values | 94/94 | 71/71 |
| Duplicate model_id across shards | none | none |
| model_id not in catalogue or not planned | none | none |
| Evidence ids that do not resolve | none | none |
| AA source cited as the price | none | none |
| Tier | all C | all C |

## 4. Live re-verification (2026-12-14)

Every figure below matched the table value unless the Result column says otherwise.

| Vendor page | Rows | Page figure → recomputed |
| --- | --- | --- |
| Cloudflare Workers AI pricing + model pages | openai/whisper, whisper-large-v3-turbo; deepgram/flux-general-en, nova-3 (stream) | 41.14 neurons/min → 0.0272; 46.63 → 0.0308; Flux WS $0.0077/min → 0.462; Nova-3 WS $0.0092 → 0.552 (HTTP $0.0052 → 0.312 route) |
| Gemini API pricing + audio guide (32 tokens/s) | gemini-2.5-flash-lite, 3.1-flash-lite, 3-flash-preview, 3.1-pro-preview, 3.6, gemini-transcribe-1, transcribe-live-1, 3.5-transcribe (both) | 0.30/0.40 → 0.039; 0.50/1.50 → 0.073; 1.00/3.00 → 0.147; 2/12 → 0.356; 0.75/3.75 (until 2026-12-31) → 0.126; 0.19; 0.38; 0.30 / 0.54 |
| Google Cloud STT pricing | chirp, chirp_2, chirp_3, latest-long, speech-to-text | V2 dynamic batch $0.003/min → 0.18; V2 standard $0.016 → 0.96; V1 $0.024 → 1.44 |
| Alibaba Model Studio pricing | paraformer-v2, fun-asr, fun-asr-realtime-2026-02-28, qwen-audio-3.0-asr-flash, qwen3-asr-flash, qwen3-asr-flash-realtime | paraformer batch $0.000012/s → 0.0432, stream $0.000035/s → 0.126; fun-asr, qwen-audio-3.0 and qwen3-asr-flash batch $0.000035/s → 0.126; their stream rows (qwen3-asr-flash-realtime) $0.00009/s → 0.324; fun-asr-realtime $0.000047/s → 0.1692 (both) |
| OpenAI pricing | gpt-transcribe, gpt-4o-mini-transcribe, gpt-4o-transcribe(-diarize), gpt-live-transcribe, gpt-realtime-whisper | $0.0045/min → 0.27; $0.003 → 0.18; $0.006 → 0.36; $0.017 → 1.02 |
| StepFun / Trelis `/v1/pricing` / Sprag `pricing.md` | stepaudio-2.5-asr, stepaudio-3-asr-max, trelis, sprag | 0.05 / 0.40 / 0.60; 0.05 per audio hour (POST and WS); 0.075, streaming ×1.25 → 0.09375 |
| Telnyx STT pricing | parakeet-tdt-0.6b-v3, deepgram/nova-2, nova-3, nova-3-multi (batch) | $0.0015/min → 0.09; $0.005 → 0.30 |
| Soniox pricing | stt-async-v5/v6, stt-rt-v5/v6 | async $1.50/1M audio + $3.50/1M text (30k / 15k tokens/h) → 0.0975, "about $0.10/h"; rt $2/$4 → 0.12 |
| Liquid AI pricing | lfm3-audio-2b, lfm3-omni-2b | $2.00/1M audio in at 12.5 tokens/s, plus $1.00/1M out → 0.1005 |
| Voicegain pricing | omega | $0.0002/s → 0.72 |
| Speechmatics pricing (embedded `baseHourly` JSON) | melia-1, oak-1, standard, enhanced (both) | batch 0.24 / 0.30 / 0.45 / 0.75; RT 0.40 / 0.46 / 0.45 / 0.80. The rendered page shows the 33%-off training-opt-in rates by default (see P12) |
| RTZR pricing | sommers, whisper | KRW 1,000/h → 0.7544 |
| IBM Watson STT pricing | watson-speech-to-text, watson-stt-lsm | $2.12 per 100 min → 1.272 |
| Tencent ASR pricing | 16k_multi_lang, 16k_zh_large | 1.8 / 2.0 |
| Naver CLOVA Speech price list (POST query) | clova-speech | batch KRW 5 + speaker 2 per 15 s → 1.2675; stream KRW 5 per 15 s → 0.9053 |
| Cartesia pricing + STT docs | ink-whisper, ink-2, ink-preview | /stt 1 credit per 2 s and WS 1 credit/s, at the Pro overage of $65/1M → 0.117 / 0.234; ink-2 3 credits/s → 0.702 |
| AssemblyAI `llms/pricing.md` + streaming diarization doc (+ Wayback card 2026-03-10) | universal-2, stt-3-7, universal-3-pro, universal-3-5-pro, universal-3-6-pro, stt-3-7-realtime(-agent), universal-streaming-english | 0.15+0.02 → 0.17; 0.21+0.02 → 0.23; 0.21+0.02 → 0.23 (archived); 0.21+0.065 → 0.275; Sync 0.30; RT 0.30+0.12 → 0.42; 0.45+0.12 → 0.57; 0.45+0.12 → 0.57; 0.15+0.12 → 0.27 (surcharge archived only, see P6) |
| Azure Retail Prices API | azure-transcribe (both), azure-llm-speech, mai-transcribe-1.5, mai-transcribe-2, phi-4-multimodal-instruct | Batch 0.18; RT S1 1.00 + Enhanced Feature 0.30 → 1.30; Fast 0.36; MAI-2 0.54; Phi-4 audio-in $0.004/1K tokens → 0.184 |
| Lokutor / Zoom pricing | conv-2.0; zoom-scribe-en, -en-pro, -en-pro-v2.1, -multilingual | 0.0014 + 0.0017 diarization per min → 0.186, stream 0.084; 0.0025/0.0033/0.005/0.0058/0.0042/0.0067 per min + 0.0008 diarization add-on (Batch/Fast only) |
| Reson8 / Gladia (EUR) | rumble-2; solaria-3, solaria-1 | EUR 0.16+0.024 → 0.199, RT 0.24+0.024 → 0.286; EUR 0.17 → 0.184, 0.28 → 0.303, RT 0.43+0.11 → 0.584 |
| Gnani / Reverie / Sarvam (INR) | prisma-v2.5, prisma-v3.0; reverie/stt; saaras-v4 | INR 20/h → 0.2164; INR 24.99 → 0.2704; Sarvam: **not re-verified (blocked)** |
| Gradium pricing | default | XS $50/1M credits × 7,200 credits/h → 0.36 |
| Rime / Alebex / Nari / BytePlus / Meta / AirCaps / Yoob / MiniMax | rime/stt, alebex, qwen3-asr-fast, seed-asr-2.0, muse, aircaps-live-1, yoob, asr-1.0 | $0.002/min → 0.12; 0.12; 0.12; 0.12 / 0.15; 0.18; 0.20; 0.15 / 0.40; 0.38 |
| Together AI / xAI docs | whisper-large-v3 (0.09); grok-voice-transcribe-2.0 (0.10 / 0.20) | **not re-verified (blocked, HTTP 503).** Telnyx resells Grok STT at $0.0033/min = 0.198/h, consistent with 0.20 stream |

## 5. Omissions (planned, no row)

The shard skip lists in the review task were truncated after T08, so I checked each omission against the catalogue as well.

| Group | Batch | Stream | Assessment |
| --- | --- | --- | --- |
| Explained in a visible skip list (T01–T08) | 12 | 5 | Reasons hold: qwen-audio-3.1 has no documented ASR tokens/s; the streaming-only OpenAI models are absent from batch; Linden-1 is realtime-only or has segment-level timings (see P1); MAI-2-streaming has no price; MAI-2.5 batch; Whisper base/medium/large are instance-hour only; canary-qwen is Replicate GPU-time; parakeet-ctc-1.1b is a free trial only |
| The mode is not offered (catalogue `batch` is not true) | 28 | 0 | Correct: these are streaming-only models |
| No price in any catalogue route field | 30 | 19 | Consistent with "leave out when not established" (self-host only, no per-audio price published, or token-billed with no rate) |
| A catalogue route price exists | 6 | 2 | See below |

The 8 omissions where a catalogue route price exists:
- **nvidia-nemotron-3.5-transcribe-30b-a4b** (0.12) and **voxtral-mini-3b-2507** (0.06): the only price source is AA. They are correctly omitted.
- **granite-speech-3.3-8b**: the price is derived from an assumed output-token count on Replicate, and the model has no word timestamps. Omitting it is defensible.
- **cntxt/munsit** and **munsit-en-ar** (0.30, both tables): the T20 sources record a contradiction. The live pricing page says 1,000 credits/min against 100 in the docs, and no price is stated for purchased credits. The catalogue figure is stale, so they are correctly omitted.
- **alibaba/qwen3.5-omni-flash** (batch): **possibly inconsistent** (see P10).

## 6. Problems for the coordinator (not edited)

- **P1 Word-timestamp rule.** T04 left speechmatics/linden-1 out of the stream table because it gives only segment-level timings. It would be USD 0.30/h introductory, or 0.40 if the original rate is used. Yet 30 batch rows and 19 stream rows price models whose catalogue `timestamps` is segment, none or unknown. Examples: the OpenAI gpt-4o family, the Gemini LLMs, Voxtral, Cohere, MiniMax, Rime and Reverie. Either Linden-1 stream gets a row, or the rule is applied to every shard.
- **P2 Google deferred tiers.** The batch rows for chirp, chirp_2, chirp_3 and latest-long use V2 *dynamic batch* at 0.18/h, which has a 24 h turnaround and is described by Google as a "discounted rate". The Gemini rows use the non-batch Standard tier. Two consistent options:
  - Price the Gemini rows on the Batch API (half price). gemini-2.5-flash-lite then becomes about 0.019, the cheapest board row, and every batch cost score drops by about 1 point.
  - Price the four STT rows at V2 standard, 0.96.
- **P3 Subscription credits.** T18 Cartesia uses the Pro plan's overage rate ($65/1M credits, giving 0.117 / 0.234 / 0.702), while T31 Gradium and T37 iFLYTEK use their entry-plan rates. On a plan-rate basis Cartesia would be 0.09 / 0.18 / 0.54; on an overage basis Gradium would be 0.414.
- **P4 gemini-2.5-flash-lite (0.039, 3rd-cheapest batch).** Google says access is limited to projects with prior 2.5 usage and tells new projects to use newer models. It may not be generally available pay-as-you-go.
- **P5 Time-limited prices.** These are treated inconsistently. The MAI-Transcribe-2 promo and the MOSS promo were excluded. However, gemini-3.6 is priced at its rate valid until 2026-12-31, which becomes about 0.25/h afterwards, and Linden-1's 0.30 is introductory.
- **P6 universal-streaming-english (0.27 stream).** The +0.12 diarization surcharge comes only from archived pages. The current streaming-diarization doc lists stt-3-7-realtime, rt-agent and universal-3-6-pro, not this model. Without the surcharge the value is 0.15. Its attribution-stream score of 4 rests on the same archived basis.
- **P7 Live diarization surcharges.** Gladia solaria-1 stream adds a live diarization surcharge (EUR 0.11) although the API documents no switch to enable it. Naver stream does not add its listed stream speaker meter (KRW 2 per 15 s, which would give 1.2675). The two shards treat the same situation differently.
- **P8 Deepgram direct is blocked.** deepgram.com and developers.deepgram.com returned HTTP 503 again on 2026-12-14. The Deepgram rows therefore use partner routes: Telnyx 0.30 batch and Cloudflare 0.552 / 0.462 stream. Internal AA comparators put Deepgram direct at 0.258 batch and 0.462 stream for Nova-3. If that is right, the Nova-3 rows overstate the cheapest pay-as-you-go price. I did not change them, because AA cannot set a list price.
- **P9 Not re-verified (blocked).** whisper-large-v3 (Together, 0.09), grok-voice-transcribe-2.0 (0.10 / 0.20; Telnyx corroborates 0.198) and sarvam/saaras-v4 (0.383 / 0.3181) rely on the catalogue's recorded evidence.
- **P10 Truncated skip lists.** I could not see the skip reasons for T08–T41. All omissions are consistent with the catalogue except **alibaba/qwen3.5-omni-flash** (T32, batch). The live Alibaba page documents its billing as "Total tokens = Audio duration (seconds) × 7", audio input $3/1M and text output $2.2/1M (Singapore). With the 175 output tokens/min assumption used for the Gemini, LFM3 and Phi-4 rows, it would be about USD 0.099/h (0.0756 for input only). Its catalogue `timestamps` is none, and the API has no diarization or timestamp parameter. If T32 skipped it for a reason other than P1, the row should be added.
- **P11 Stale catalogue route fields, for the next merge.** The tables are right; the catalogue is not.
  - Values that differ from the tables:

    | Model | Catalogue | Table |
    | --- | --- | --- |
    | cartesia ink-whisper stream | 0.40 | 0.234 |
    | ink-2 / ink-preview | 0.40 | 0.702 |
    | gradium | 0.234 | 0.36 |
    | sarvam batch | 0.3181 | 0.383 |
    | naver batch | 0.9053 | 1.2675 |
    | lokutor batch | 0.084 | 0.186 |
    | azure-transcribe stream | 1.0 | 1.30 |
    | gladia solaria-1 stream | 0.465 | 0.584 |

  - The AssemblyAI, Zoom, Reson8, Lokutor and Azure route prices exclude diarization surcharges.
  - These have no catalogue price: trelis batch, soniox stt-async-v5, rime batch, fun-asr-realtime batch, phi-4, gnani ×2, reverie, gpt-transcribe stream, naver stream, universal-3-6-pro batch, ibm/watson-speech-to-text.
  - The munsit catalogue price (0.30) is stale.
- **P12 Speechmatics.** The rendered pricing page shows rates with the 33% training-data discount by default. The undiscounted base rates used in the table are only in the embedded JSON. Anyone re-checking from the page will see lower figures.

Other notes (no action needed):
- fun-asr-realtime-2026-02-28 has a batch row via the SDK `recognize_file` call.
- universal-3-6-pro batch uses the Sync API, which is capped at 20 min and has no diarization.
- zoom-scribe-en-pro-v2.1 is a harness id billed at the same rate as zoom-scribe-en-pro.

## 7. Edits

None. No row in either table had a value that failed to reproduce from its cited page and note. Every problem above is a cross-shard policy choice, a blocked source or a catalogue issue, and none can be fixed by editing a single row without a coordinator decision.

## 8. Derivation check

`python -I scripts/derive_scores.py --check` reports `problems: 0` and exit 0, before and after this review. It counts cloud-batch/cost 91 models, cloud-realtime/cost 71, overall-production/cost 94 and value-cloud/cost 94. No reported problem concerns these tables. The CSVs in `data/scoring/derived/` predate the completed shards and need regenerating.
