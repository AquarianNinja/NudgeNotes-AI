# WS11-open6a skeptic pass (2026-12-13, attempt 1)

Files checked and corrected in place: `data/partials/WS11-open6a-models.json` (6 records) and
`data/partials/WS11-open6a-sources.csv` (33 sources before the pass, 34 after). No `model_id` changed. The JSON parses,
the CSV header is exact, every row has 9 columns, and every `S-WS11OPEN6A-*` id cited in the JSON exists in the CSV
(none are uncited). Pre-pass copies and the patch script were kept in `%TEMP%\ws11-open6a-skeptic` and deleted at the end.

## Method

I re-opened the cited official pages with WebFetch: the HF Hub API (`/api/models/<repo>`, `/tree/main`,
`/commits/main`) and raw cards, `config.json`, `transcribe.py` and `higgs_audio_collator.py` for both Higgs repos,
the QwenLM GitHub READMEs and the GitHub API, the Alibaba Model Studio deprecation pages (international, updated
2026-12-07, and China site) and models list (updated 2026-12-09), the vLLM supported-models page, llama.cpp
`docs/multimodal.md`, the Open ASR Leaderboard `init.py`, PR #135 and the `higgs_audio/` directory history, Boson AI's
home page, pricing page and docs index, and the arXiv pages for 2603.25727, 2502.18913v3, 2609.11786v1, 2608.19936v1
and 2509.17765. The OpenRouter and DeepInfra model lists returned HTTP 503, and DuckDuckGo showed a bot check, so I could
not check third-party hosts. I did not work around either.

## Identity checks (all held)

| model_id | Official evidence re-checked | Result |
| --- | --- | --- |
| qwen/qwen2-audio-7b | Qwen/Qwen2-Audio-7B, sha dd84470756, apache-2.0, not gated, 8,397,094,912 BF16; card: "pretrained model" | confirmed |
| qwen/qwen2-audio | Alias record. WildASR (Boson AI authors) names only "Qwen2-Audio" and cites the tech report, with no variant | confirmed as checkpoint-ambiguous alias; official-verified kept (family is official; count_as_distinct_model false) |
| qwen/qwen2.5-omni-7b | Qwen/Qwen2.5-Omni-7B, sha ae9e169054, license other / license_name apache-2.0, 10,732,225,440 params | confirmed |
| qwen/qwen3-omni-30b-a3b | No such HF repo (HTTP 401). Instruct sha 26291f7938, 35,259,818,545 BF16; 15 shards, 70,523,299,202 bytes. Thinking and Captioner exist | confirmed as variant-ambiguous family record |
| bosonai/higgs-audio-v3-8b-stt | sha ba07b289de, apache-2.0 tag, no LICENSE file, 8,905,965,568 BF16, 44 commits | confirmed |
| bosonai/higgs-audio-v3-8b-stt-v2 | sha ac24d92a76, 4 shards, 17,812,032,664 bytes; Lebryk et al. ref [6] links this repo | confirmed |

The key capability claims held: lifecycle (GA for the Qwen open weights; Higgs "research" is a stated judgement),
streaming none (vLLM's Realtime Transcription table lists Qwen3-ASR Realtime only, not Qwen3-Omni or Qwen2.5-Omni),
native diarization no (no card mentions it), and no price (all routes empty). The retirements also held:
Model Studio qwen2-audio was retired 2026-03-30 on the China site, qwen2.5-omni-7b and qwen3-omni-30b-a3b-captioner
were retired 2026-10-10, and qwen3-omni-flash is planned offline on 2027-03-01. These were re-read: the Open ASR
Leaderboard changelog entries, the PR #135 dates, the Okocha & Grant and CS-Dialogue table values, the Lebryk accept-ref
0.39 [0.33, 0.44], the Qwen3-Omni "40 minutes" sentence and the Boson `higgs-stt-3.1` Realtime-only transcription
model.

## Changes made

| # | Record / source | Field | Change | Evidence |
| --- | --- | --- | --- | --- |
| 1 | bosonai/higgs-audio-v3-8b-stt | long_form | **Corrected a factual error.** It said transcribe.py uses 30 s chunks with max_length padding and does not split longer audio. In fact transcribe.py reads `chunk_size_seconds` and `encoder_padding_method` from config.json (4.0 and "longest"; 30 and max_length are only getattr fallbacks). The collator then splits the waveform into consecutive chunks of at most 4 s, with one audio placeholder per chunk in one prompt. VAD cutting is off (not passed), max_new_tokens is 1024 and the context is 32,768 tokens. Meeting audio still needs external segmentation | config.json (resolve/main), higgs_audio_collator.py `_chunk_post_process_helper`, transcribe.py `_create_collator` |
| 2 | bosonai/higgs-audio-v3-8b-stt-v2 | long_form | Same correction. The v2 config.json also has 4.0 / "longest", and its collator has the same splitting loop | v2 config.json, collator, transcribe.py |
| 3 | bosonai/higgs-audio-v3-8b-stt-v2 | local.runtimes | Replaced "higgs_audio/run_higgs_audio.sh". That file was removed from huggingface/open_asr_leaderboard main in commit f85034f12b (#281, 2026-11-10). The entry now names run_eval_higgs_audio.py with --model_id and notes that submit_jobs.sh lists this repo only as a commented-out entry | GitHub API commit f85034f12b; contents of higgs_audio/; submit_jobs.sh |
| 4 | bosonai/higgs-audio-v3-8b-stt-v2 | local.vram_gb | 18 to **null**. The ~18 GB per-H100 figure is published only for v1 (open_asr_leaderboard/README in the v1 repo); the v2 card gives no VRAM figure | v2 README |
| 5 | bosonai/higgs-audio-v3-8b-stt-v2 | strengths, notes | Reworded the VRAM strength to cite v1 only. In notes, said that the PR #135 runner script was later removed. Recorded the vram_gb change | as above |
| 6 | both Higgs records | source_ids | Added S-WS11OPEN6A-034 | new source |
| 7 | qwen/qwen3-omni-30b-a3b | notes | Corrected the hardware inference. CS-Dialogue Appendix D says "four GTX 3090 or GTX 4090", not single cards, and it describes training and fine-tuning runs. The paper gives no hardware, precision or runtime for the zero-shot Qwen3-Omni evaluation | arXiv 2502.18913v3 Appendix D |
| 8 | qwen/qwen3-omni-30b-a3b | hallucination_notes | Added the paper's own example: the Chinese name of Stephen Chow is output as "STEPHEN CHOW'S FILMS". Also added the converse case the authors report, English speech partly rendered in Chinese | Appendix F |
| 9 | qwen/qwen2-audio-7b, qwen/qwen2-audio, qwen/qwen2.5-omni-7b | deprecation_notes | Softened "No hosted route remains" to "No hosted route found". The HF inference mapping is empty and the Model Studio routes are retired, but third-party hosts were not exhaustively checked (OpenRouter and DeepInfra returned 503) | HF API; Alibaba deprecation pages |
| 10 | qwen/qwen2.5-omni-7b | weaknesses | Changed "self-hosting is the only option" to "no other hosted route found (third-party hosts not exhaustively checked)" | as above |
| 11 | S-WS11OPEN6A-025 | notes | Corrected the transcribe.py description (config-driven 4.0 s chunks, longest padding, collator splitting, vad_cut off) | as #1 |
| 12 | S-WS11OPEN6A-031 | notes | Appended that run_higgs_audio.sh was removed on 2026-11-10 (#281) | as #3 |
| 13 | S-WS11OPEN6A-008 | notes | Corrected the Appendix D wording ("four GTX 3090 or GTX 4090", training and fine-tuning) and added the converse Appendix F case | as #7, #8 |
| 14 | S-WS11OPEN6A-034 (new) | row | Added the huggingface/open_asr_leaderboard `higgs_audio/` directory on main (submit_jobs.sh, run_eval_higgs_audio.py) and its commit history, Tier C, accessed 2026-12-13 | GitHub API and raw files |

## Not changed (checked, judged supportable)

- All six `verification_status: official-verified` values are kept. Each rests on official HF cards, the Hub API and
  vendor repos or reports, not on a leaderboard listing. The two ambiguous records say in their notes that the
  evaluated checkpoint is unknown.
- Higgs `commercial_use: yes` follows the Apache-2.0 tag. The training-set licences (for example SPGISpeech) and the
  private base model (`bosonai/higgs-audio-v3-8b`, HTTP 401) are already flagged in the notes for the licence workstream.
- Qwen2.5-Omni `streaming: none`. The card claims "chunked input" real-time architecture, but no open-weight
  streaming-transcription interface is documented, and the notes already explain this.

Status: complete.
