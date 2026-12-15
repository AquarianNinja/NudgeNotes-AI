# WS11-open6b skeptic pass (2026-12-13, attempt 1)

Files under review: `data/partials/WS11-open6b-models.json` (5 records) and `data/partials/WS11-open6b-sources.csv`
(20 sources before the pass). Scratch files are in `%TEMP%\ws11-open6b-skeptic` and are deleted at the end.
No `model_id` is changed.

Status: complete. 9 changes (5 record fields, 4 source rows); no verification_status downgraded; no model_id changed.

## Changes made

| # | Record / source | Field | Change | Evidence |
| --- | --- | --- | --- | --- |
| 1 | google/gemma-3n | deprecation_notes | Qualified the "Gemini API hosts only Gemma 4" claim as resting on the gemma.ai deployment page; preserved the contradiction that the DeepMind Gemma 3n page still links an ai.google.dev "Gemma on Gemini API" guide (unreadable, HTTP 503); recorded that the Vertex page's "updated 2026-12-11" date was not visible on re-read (cloud.google.com now 301s to docs.cloud.google.com) and that the Gemini API deprecations page has no Gemma entry; Gemma 4 release date attributed to the gemma.ai releases page. Lifecycle GA kept. | S-WS11OPEN6B-008, -009, deepmind.google/models/gemma/gemma-3n/, gemma.ai/models/releases/, aistudio.google.com/docs/deprecations (all 2026-12-13) |
| 2 | google/gemma-3n | notes | Appended skeptic caveat: the ai.google.dev -> gemma.ai redirect claimed by discovery was not reproduced (HTTP 503 on three ai.google.dev URLs; WS10 audit also marks it Not Independently Verified); listed which facts are confirmed on other Google-controlled hosts and which rest on gemma.ai alone. verification_status official-verified kept (identity confirmed on HF google org, Developers Blog, deepmind.google, Google Cloud docs). | gemma.ai footer, deepmind.google Gemma 3n page, google-deepmind/gemma README (2026-12-13) |
| 3 | S-WS11OPEN6B-006 | notes | Marked the redirect as discovery-reported and not reproduced; added the gemma.ai Google DeepMind copyright footer. | as above |
| 4 | S-WS11OPEN6B-009 | url, notes | URL changed to the 301 target `https://docs.cloud.google.com/vertex-ai/generative-ai/docs/open-models/use-gemma`; noted that no last-updated date was visible on re-read (2026-12-11 kept as discovery-reported). | HTTP 301 from cloud.google.com (2026-12-13) |
| 5 | picovoice/cheetah | weaknesses | Added: Picovoice's own English streaming chart shows Amazon Streaming (5.3%) and Azure Real-time (5.9%) with lower WER than Cheetah (7.7%), and Amazon/Nemotron 3.5/Azure with lower word-emission latency (290/450/520 ms vs 560 ms). Preserves the contradiction with the record's vendor "beats Google" framing. | S-WS11OPEN6B-019 product page (2026-12-13) |
| 6 | S-WS11OPEN6B-019 | notes | Added the competitor WER/latency/core-hour figures from the same product page. | as above |
| 7 | S-WS11OPEN6B-015 | notes | Clarified that v1.0.0 2022-01-25 comes from the README Releases section; the GitHub Releases list starts at v1.1 (2022-08-12) and PyPI pvcheetah 0.9.0 was uploaded 2022-01-18. release_date 2022-01-25 kept. | GitHub API releases/tags, PyPI JSON, README (2026-12-13) |
| 8 | ishiki-labs/ishiki-asr-1.0 | long_form | Appended config.json evidence: only per-stream limits exist (dorsal stream max_audio_clip_s 35, overlap_chunk_second 5); fused long-form behaviour undocumented. | config.json @ 902d5c85ad (S-WS11OPEN6B-001) |
| 9 | ishiki-labs/ishiki-asr-1.0 | languages | Noted that sub-stream configs keep upstream multilingual token tables (Whisper lang_to_id, dorsal 14 supported_languages) while only English is claimed or evaluated. Value "1 (English only)" kept. | config.json @ 902d5c85ad |

## Checked and not changed

- **ishiki-labs/ishiki-asr-1.0**: HF Hub API re-read: id, sha 902d5c85ad, created 2026-11-22, gated false, licence cc-by-4.0, BF16 13,310,602,189 match. The four commits are all by fern-ishiki on 2026-11-22. Card: 13.31B, English only, CC-BY-4.0 (code Apache-2.0 / MIT), 3.75% 10-set average, AMI-Cleaned 6.12, LibriSpeech 0.89 / 1.82, 24.80 GiB VRAM, HF_HUB_OFFLINE=1, 0% overlap claim. The card has no streaming, timestamps or diarization text; its usage examples pass no prompt. It describes a "per utterance" MBR fusion, so streaming none, diarization no and keyword_prompting none are kept. THIRD_PARTY_NOTICES licences match. The OAL init.py changelog (25-11-2026, v1.16.3) and the ENSEMBLE_MODELS set are confirmed; the latest entry is v1.19.0 (12-12-2026). No newer Ishiki ASR repo is in the org (24 repos; only ishiki-asr-0.5 and -1.0 are ASR). official-verified is justified by the official HF card, not by the leaderboard.
- **google/gemma-3n**: E4B-it API re-read: sha c1221e9c62, gated manual, licence gemma, 7,849,978,192 BF16, 4 shards. Blog: 5B / 8B raw, 2 / 3 GB, USM encoder, 30 s clips, 35 multimodal languages, runtimes. The Terms Appendix lists Gemma 3n (last modified 2026-04-01). The releases page gives 2025-06-26. HiKE Table 2 row (8B, MER 76.6, PIER 54.8), its citation and the missing checkpoint name are confirmed. No deprecation was found on Vertex, the Gemini API deprecations page or the DeepMind page.
- **alphacephei/vosk-model-en-us**: model-list.json confirms 0.22, big, obsolete false, 1,913,365,522 bytes, 131 entries. The models page confirms WER 5.69 / 6.05 / 29.78, Apache 2.0, "Big models are static" and 16 GB. vosk-api: Apache-2.0, not archived, pushed 2026-12-10, latest GitHub release v0.3.50 (2024-04-22); PyPI vosk latest is 0.3.45. Picovoice engine.py maps EN to vosk-model-en-us-0.22 and requirements pins vosk==0.3.45. The README figures (5.4 / 12.7 / 6.6 / 21.4, 7200 MB, 2000 ms, 33.6 core-hours, 2733 MB) are confirmed. The zip Last-Modified header (2021-12-24) was not re-read: curl failed the TLS revocation check and that check was not bypassed.
- **alphacephei/vosk-model-small**: 50 small entries, 18 obsolete, 32 active language codes are confirmed. The per-model licence exceptions are confirmed: zamia LGPL-3.0, fr-pguyot CC-BY-NC-SA 4.0, rhasspy MIT. The page confirms "around 50Mb ... about 300Mb". The family / do-not-count treatment is kept.
- **picovoice/cheetah**: The GitHub releases (v4.3 2026-11-05 ... v2.3 2025-08-29 Cheetah Fast) are confirmed. lib/common holds 9 .pv files with no *_fast.pv; cheetah_params.pv is 35,741,508 bytes. The repo is Apache-2.0, pushed 2026-12-11. PyPI 4.3.0 was uploaded 2026-11-03. The docs list 9 languages and the README still lists 6. The AccessKey internet quote is confirmed. The FAQ confirms "...models and inference engines are proprietary", the one-time trial, per-second metering, the 30-day reset and "no dedicated free or paid plans for personal or non-commercial use". The README confirms v1.0.0 on 2022-01-25. The benchmark engine.py create() call (punctuation flag, device cpu:1) and the pvcheetah==4.2.0 pin are confirmed. The /pricing page returned empty content to the fetcher, which is consistent with a script redirect; no public price was found. picovoice/leopard is a separate product.

## Limits

- ai.google.dev returned HTTP 503 to four requests in this pass (web filter or outage; not circumvented).
- Direct curl to HTTPS hosts failed Windows certificate-revocation checks; a bypass of that check was refused by the permission system and was not retried, and WebFetch was used instead (no response headers available).

## Validation

- JSON parses: 5 records, model_ids unchanged, all source_ids resolve to the CSV (no missing, none unused).
- CSV header exact; 20 rows, 9 fields each.
