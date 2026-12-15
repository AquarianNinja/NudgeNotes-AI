# WS11-open1 skeptic pass (2026-12-13)

Files checked and corrected in place:
- `data/partials/WS11-open1-models.json` (8 records)
- `data/partials/WS11-open1-sources.csv` (52 rows before, 55 after)

model_id values are unchanged. The JSON parses, the CSV header is exact, and every cited source_id resolves.

## What I re-opened (live, 2026-12-13)
- HF Hub API for all 7 `openai/whisper-*` repos. sha, createdAt, lastModified, gated=false, safetensors F32 parameter counts, `license:apache-2.0`, deploy tags and model-index values all match the records. The card snippet WERs for medium.en (3.0154) and small.en (3.0532) match. The whisper-large card's large-v2 recommendation banner and "cannot be used for real-time transcription out of the box" match.
- openai/whisper `__init__.py` (main). The SHA-256 prefixes for tiny, base, medium, large-v1, base.en, small.en and medium.en match, and `large` resolves to large-v3.pt. The README size/VRAM/speed table, the MIT weights sentence and "Use medium or large for the best translation results" match. The CHANGELOG (#869, #1838, large-v3, turbo) and model-card.md release dates match. PyPI latest is still 20250625.
- SageMaker JumpStart manifest (29,158 entries) and the specs for tiny, base, medium and large. Versions are 3.1.1/3.1.1/3.1.1/3.1.0, the huggingface_id values are right, deprecated=false, and the instance list, network isolation and min SDK all match.
- Foundry availability API. tiny v3, medium v3, base.en v1, small.en v1 and medium.en v1 are in registry HuggingFace, large v3 is in azure-huggingface, and base returns 404. All match.
- HF inferenceProviderMapping. tiny, base, large and medium.en come back empty. The large-v3 control lists deepinfra, fal-ai, hf-inference and together. This matches.
- Cloudflare, Replicate, whisper.cpp README memory table, ggerganov/whisper.cpp blob sizes, faster-whisper `_MODELS`, WhisperKit folder list (no large-v1), Qualcomm cards (the three -En cards say "This model is deprecated"; Tiny and Medium are v0.68.0 and not deprecated), and the Xenova, sherpa-onnx and mlx-community repo lists.
- Huo et al. (arXiv 2607.11157v2), CAFE (2411.13424v1 PDF), Svarah eval script and HiKE README.

## Verdicts on key claims
- **Identity.** All 7 records are confirmed. **verification_status `official-verified` is kept**: it rests on OpenAI's own HF organisation cards and the openai/whisper GitHub repo, not on a leaderboard. The placeholder `openai/whisper-(variant-per-paper)` correctly stays `not-found`.
- **Lifecycle GA.** Not refuted: the weights are downloadable and nothing marks them deprecated. The superseded status of whisper-large (v1) is already in deprecation_notes. The only deprecated items are the Qualcomm -En runtime builds, and those are already listed as weaknesses.
- **Streaming `simulated`.** Not refuted. The card says there is no real-time support out of the box, and whisper.cpp `stream` is a "naive" chunked example. This matches the WS02 convention, although WS01C uses `none` for some Whisper records, so the merger should harmonise.
- **Native diarization `no`.** Confirmed by the card ("not robustly evaluated") and by tinydiarize being a separate checkpoint.
- **Price.** All routes have null per-audio-hour prices, which is correct: they are self-deployed instance or VM-hour routes, or Replicate per-second billing.

## Changes made
1. **JumpStart `model_identifier`** (tiny, base, medium, large): the string is now just the exact SDK model_id, for example `huggingface-asr-whisper-tiny`. The text in brackets was moved into `sdks`: `model_version` 3.1.1 (3.1.0 for large) and the spec's huggingface_id. This matches the catalog's JumpStart convention.
2. **Replicate `model_identifier`** (tiny, base, medium): the string is now just `openai/whisper:30414ee7…`. The `input model='<size>'` selector moved to `price_notes`.
3. **Replicate `price_notes`** (tiny, base, medium):
   - The $0.000225/s T4 rate was credited to the model page, but it comes from replicate.com/pricing. The new source is S-WS11OPEN1-053.
   - The model page now shows only "approximately $0.0018" per run, for the current version, which runs only large-v3.
   - The legacy version's input enum (tiny/base/small/medium/large) and its 2022-12-02 creation date could not be found again on public pages. Only default=`base` and the "All others" label were re-confirmed. This is now flagged, and S-053 was added to the route and record source_ids.
4. **whisper-tiny notes:** the benchmark row count was corrected from 47 (an old orphans.csv snapshot) to 53. Qualcomm now has 12 rows, not 6.
5. **whisper-large notes:** the row count was corrected from 14 to 15. The added row, B-WS07-087 (EdAcc), was not in the original revision analysis:
   - The paper says only "the large model".
   - Its LibriSpeech results (2.7/5.6) match the Whisper paper's Table 8 for large v1. Large-v2 scored 2.7/5.2 there.
   - However, in March 2023 the openai-whisper alias `large` pointed to large-v2.
   - Verdict: the revision is **unresolved (v1 or v2)**. New sources are S-WS11OPEN1-054 (Whisper paper, Tier C) and S-055 (EdAcc PDF, Tier B).
6. **Placeholder notes:** re-confirmed that Huo et al. used only large-v3 and that CAFE Table 8 gives WER 0.538 with the checkpoint unlabelled. Added a caveat: Huo's 6.44 is the enhancer's identity pass, not raw noisy audio, so the B-WS06-065 note "vs noisy 6.44" is loose.
7. **All 7 real records:** appended one sentence on the skeptic pass to `notes`.
8. **Sources CSV:**
   - S-031 notes rewritten to match the re-fetched page (no per-second price on it).
   - S-032 notes now say the enum and created date could not be re-confirmed.
   - S-033 notes now record that whisper-base returns HTTP 404 and that @cf/openai/whisper is still $0.000453 per audio minute.
   - Added S-053, S-054 and S-055.

## Not changed / open
- The Foundry `model_identifier` strings keep "(version N, registry …)", which follows the catalog's Foundry style.
- Benchmark rows elsewhere were not edited. The merger should still re-map B-WS06-063..065 to whisper-large-v3 and B-WS06-105 to whisper-large-v3 with a "probable" flag, and should flag B-WS07-087's revision.
- DeepInfra (web filter) and OpenAI docs (unreachable) are still unverifiable. Neither was circumvented.
