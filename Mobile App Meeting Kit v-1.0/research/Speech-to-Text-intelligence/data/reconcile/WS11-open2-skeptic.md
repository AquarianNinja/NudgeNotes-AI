# WS11 open2: skeptic pass

- Date: 2026-12-13
- Files corrected in place: `data/partials/WS11-open2-models.json` (12 records) and `data/partials/WS11-open2-sources.csv` (50 -> 52 rows).
- Originals backed up to: `data/_ws11_open2_skeptic_dl/orig-WS11-open2-*`
- Method: I re-fetched every cited official page on 2026-12-13: the HF Hub API and raw README for all 12 repos, the NVIDIA Speech NIM support matrix, deploy guide, release notes, prerequisites, overview and performance pages, build.nvidia.com/nvidia/nemotron-asr-streaming, the Trelis API page, the four Microsoft Foundry catalog pages, the Edge0 org page, the LICENSE files, the AF3 GitHub README, the Open ASR Leaderboard Space `init.py` and the arXiv API.
- Every `model_id` is unchanged. Both files parse, and the CSV header is exact. Every source_id cited in the JSON exists in the CSV.

## Verdict per record

| model_id | Identity | verification_status | Result |
|---|---|---|---|
| nvidia/parakeet-ctc-0.6b | Confirmed (HF API sha ad09ba1, card, CC-BY-4.0) | official-verified, kept | Foundry route fixed |
| nvidia/canary-1b-flash | Confirmed (sha 2b6e4d2; card 883M, 4 languages, experimental timestamps, CC-BY-4.0, canary-1b-v2 banner) | kept | No change |
| nvidia/parakeet-tdt-1.1b | Confirmed (sha 53276c6) | kept | Foundry route fixed |
| nvidia/parakeet-rnnt-0.6b | Confirmed (sha 1b6b548; Transformers >=5.13.0) | kept | Foundry route fixed |
| nvidia/parakeet-tdt_ctc-110m | Confirmed (sha 431a349; 20-minute single pass; PnC) | kept | Foundry route fixed |
| nvidia/parakeet-unified-en-0.6b | Confirmed (release 04/07/2026, NVIDIA Open Model License, buffered streaming 2.08-0.16 s, WER table matches) | kept | No change |
| nvidia/audio-flamingo-3 | Confirmed (v3.0, released 07/10/2025, OneWay Noncommercial licence, MIT code, 10-minute cap) | kept | No change |
| nvidia/nemotron-asr-streaming | **Refuted as a distinct model.** It is the NIM name for nvidia/nemotron-speech-streaming-en-0.6b (en-US profile) | kept (identity now verified as an alias) | Major correction |
| trelis/streaming-transcription-1 | Confirmed (sha 5877b44; Apache-2.0; $0.05/hr; pinned id streaming-transcription-1; zero retention; no beta or preview label) | kept | No change |
| edge0/ark-asr-0.6b | Confirmed (sha 45776b5; AutoArk-AI redirects to Edge0; Apache-2.0 weights and code) | kept | No change |
| edge0/ark-asr-3b | Confirmed (sha 1e28271; leaderboard removal on 25-11-2026 confirmed in `init.py`) | kept | deprecation_notes clarified |
| edge0/audio8-asr-0.1b | Confirmed (sha 8487da6; LICENSE file is CC BY-NC 4.0; leaderboard removal on 09-12-2026 confirmed) | kept | deprecation_notes clarified |

No record relied on a leaderboard listing alone. Each one rests on the developer's own HF card, docs or API page, so `official-verified` stays justified for all 12.

## Changes

### 1-4. Microsoft Foundry routes: wrong `model_identifier`
Affected records: parakeet-ctc-0.6b, parakeet-tdt-1.1b, parakeet-rnnt-0.6b and parakeet-tdt_ctc-110m.
- **What was wrong:** `routes[0].model_identifier` held the catalog slug, for example `nvidia-parakeet-ctc-0.6b`. The catalog pages' sample requests send `-F model=nvidia/parakeet-ctc-0.6b`, the HF Hub id ("ID of the deployed model as in the Hugging Face Hub"). The slug is not the string used in the API call.
- **Fix:** I set the identifier to the HF id and kept the slug, "Version: 7" and "Lifecycle Generally available (GA)" as context. All four pages show GA, which was previously recorded for only two of them.
- **`formats`:** this was null for ctc-0.6b, rnnt-0.6b and tdt_ctc-110m. I filled it with the multipart list (flac, mp3, mp4, mpeg, mpga, m4a, ogg, wav, webm) and the response_format list (json, text, srt, verbose_json, vtt). All four pages state these identically.

### 5. nvidia/nemotron-asr-streaming: duplicate identity
**Refuting evidence**
- build.nvidia.com/nvidia/nemotron-asr-streaming returned HTTP 200 today, though it returned 503 earlier. It states: "This NIM contains 2 profiles: `nvidia/nemotron-speech-streaming-en-0.6b` (Nemotron 3 ASR - English) - `nvidia/nemotron-3.5-asr-streaming-0.6b` (Nemotron 3.5 ASR - 40 language-locales)". en-US is the default profile and type=multi is 3.5.
- The HF card of nvidia/nemotron-speech-streaming-en-0.6b calls the model "Nemotron-ASR-Streaming" and "nvidia/nemotron-asr-streaming". It also lists the model's release on build.nvidia.com, HF and the NGC collection `nemotron-asr-streaming`.
- WS01C source S-WS01C-096 had already recorded this mapping.

**Field changes**

| Field | Before | After |
|---|---|---|
| openness | proprietary | open-weight |
| weights_available / weights_url | false / null | true / HF URL of nemotron-speech-streaming-en-0.6b |
| license_weights | NVAIE / EULA only | NVIDIA Open Model License for the model; NIM container under the NVIDIA Software License Agreement; NVAIE needed for self-hosting. The page footer names OpenMDW-1.1, and I kept that contradiction in the record |
| commercial_use | restricted | yes (OML: "commercially usable"; NVAIE is a hosting licence, not a use restriction) |
| release_date | null | 2026-03. Sources disagree: 03/12 on build.nvidia.com, 03/13 in the HF card's release section |
| architecture | "not disclosed" | cache-aware FastConformer + RNN-T, served as an INT8 NIM build; release notes cite "Native Cache-Aware RNNT Beam Decoding" |
| parameters | null | 600M |
| version | container only | container 1.5.0, en-US profile mapped to the HF model; checkpoint revision inside the container not stated |
| native_diarization | yes | no. The diarizer is a separate eight-speaker Sortformer in the NIM pipeline, consistent with how WS01C handles parakeet-ctc-1.1b-asr. The diarization_notes now add the known issue (accuracy drops beyond four speakers) and the absence of any diarizer key in the profile table |
| max_speakers | 8 | null (8 is recorded in the notes as the pipeline limit) |
| local.vram_gb | text implied all deployments need CC 8.9 | per-profile GPU memory 4/13/23 GB. The CC 8.9 limit applies only to FP8 builds |
| local.offline_inference_verified | documented | unknown. The container downloads the model from NGC, and air-gapped operation is not documented on the pages read |
| strengths / weaknesses | — | Fixed the "practically >=8.9" misreading and the claim "underlying checkpoint not published" |

**New fields**
- `alias_of` = `nvidia/nemotron-speech-streaming-en-0.6b`
- `count_as_distinct_model` = false
- `merge_hint`: re-key B-WS01C-039 to the canonical id, move the self-hosted NIM route onto it, then drop this record.

**Unchanged**
- `batch: false` stays, scoped to the self-hosted NIM. The deploy guide says offline Recognize is unsupported. The HF card's hosted example uses offline_recognize; this contradiction is recorded in the notes.
- lifecycle stays GA.
- I rewrote the notes and added sources 051 and 052.

### 6-7. edge0/ark-asr-3b, edge0/audio8-asr-0.1b: `deprecation_notes`
The field previously held only the leaderboard removal, which reads like a developer deprecation. I reworded it to "Not deprecated by the developer (still on HF and listed on the Edge0 org page). Separately, removed from the official Open ASR Leaderboard Space …". Lifecycle stays GA.

### Sources CSV
- **Added S-WS11OPEN2-051:** the build.nvidia.com nemotron-asr-streaming page, with the profile-to-checkpoint mapping and the governing-terms contradiction.
- **Added S-WS11OPEN2-052:** the HF card of nvidia/nemotron-speech-streaming-en-0.6b, with its naming and release dates.
- **Notes appended:**
  - S-WS11OPEN2-046, 048 and 049: GA lifecycle, the request form field, and the misspelling "parakeet-tdtctc-110m" in the 110m page's meta description.
  - S-WS11OPEN2-047: the request form field.
  - S-WS11OPEN2-022: a pointer to source 051 for the checkpoint mapping.

## Checked and left unchanged

- **Streaming:**
  - None of the four 2023-24 Parakeets, Canary Flash or the ARK/Audio8 cards documents streaming, so their "none" values stand.
  - Unified EN 0.6B: "native" is kept. The model is jointly trained on chunked streaming, and buffered inference is a pipeline limitation noted in its weaknesses.
  - Trelis: "native" is kept (480 ms causal Wait-k).
- **Prices:** Trelis $0.05 per audio hour is confirmed. The Foundry and NIM pages show no per-hour price, so those prices remain null.
- **Benchmark arithmetic:** ARK-3B (35.31/7 = 5.04; 38.10/8 = 4.76) and ARK-0.6B (5.97 / 5.53) reconcile.
- **Unverifiable:** build.nvidia.com/nvidia/parakeet-ctc-0_6b-asr still returns HTTP 503, so I could not check whether the Parakeet 0.6b CTC NIM packages the HF checkpoint. That record still excludes the NIM route.
