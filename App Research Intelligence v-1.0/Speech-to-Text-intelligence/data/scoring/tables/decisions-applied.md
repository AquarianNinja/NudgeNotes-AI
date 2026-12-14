# Table decisions W17–W30: what was applied (2026-12-14)

The table-decisions workflow (`wf_9789ccb4-b23`) was stopped after about 25 minutes. The user asked to finish the
programme immediately, and at that point its agents had not edited any row. `decisions-integration.md` is the partial
log from that stopped run. The coordinator then applied only the decisions whose values the table reviewers had
already established live. The others stay **open items**: the synthesis and the verification report (12) carry them.

## Applied (coordinator, 2026-12-14; old values backed up outside the repo)

| Decision | Shard | Row | Old → new | Basis |
|---|---|---|---|---|
| W18 | price-cloud-batch T10 / T12 | `google/chirp`, `chirp_2`, `chirp_3`, `latest-long` | 0.18 → 0.96 | V2 standard rate USD 0.016/min, read live by the price review (P2); deferred dynamic batch excluded |
| W22 | price-cloud-stream T27 | `gladia/solaria-1` | 0.584 → 0.4653 | no live diarization in current docs (P7; attribution-stream 0); EUR 0.43 × 1.0820 |
| W17 / W21 | price-cloud-stream T04 | `speechmatics/linden-1` | absent → 0.40 | regular rate (introductory 0.30 excluded); no word-level timestamps (P1, P5) |
| W27 | integration-diarization T39 | `narcotic-sh/senko` `licence_commercial_clear` | yes → unknown | CAM++ licence unestablished (review-local) |
| W30 | T19 shards + alias | `unknown/conformer-large-120m` | duplicate → alias of `nvidia/stt_en_conformer_ctc_large` | Svarah eval script |

## Not applied (open items, reported as such)

| Decision | Open rows | Expected effect |
|---|---|---|
| W17 note marking | ~49 price rows of models without word-level timestamps are not yet flagged in their notes | none on scores; the capability is in the catalogue `timestamps` field |
| W19 | Gradium (T31), iFLYTEK (T37) not recomputed on the marginal-rate basis (Gradium would be about 0.414 on an overage basis, if its entry plan sells overage) | small cost-score change for 2 models |
| W20 | `google/gemini-2.5-flash-lite` price kept, although access may be limited to existing projects (P4) | it may rank on value-cloud while new customers cannot buy it; flag it |
| W21 | `google/gemini-3.6` priced at its offer rate valid until 2026-12-31 (about 0.25/h afterwards, P5) | its cost score is optimistic |
| W22 | `assemblyai/universal-streaming-english` stream surcharge and attribution-stream 4 rest on archived docs (P6); Naver stream speaker meter (P7) | attribution and cost for 2 models |
| W25 | BYOK convention split (Zoom, AmiVoice, Replicate, Cohere, fal, Reson8 `unknown`) | < 0.15 points per model |
| W26 | cloud `licence_commercial_clear` convention split (Alibaba, Soniox, Tencent, Smallest no; Google n/a) | diarization integration score for those models; counsel item regardless |
| W27 | parakeet-tdt-0.6b-v3 route mismatch (price Telnyx, checklist Together); MAI-Transcribe compliance | small |
| W28 | ISO 639-3 recount (qwen-audio-3.1 59 → about 66, intron sahara-v2.5 54 → about 60) | one band for 2 models on multilingual |
| W29 | Live-1 overlap 4 (mechanism undisclosed), reverb-diarization-v2 no overlap row, picovoice/falcon `offline_verified` | small |
