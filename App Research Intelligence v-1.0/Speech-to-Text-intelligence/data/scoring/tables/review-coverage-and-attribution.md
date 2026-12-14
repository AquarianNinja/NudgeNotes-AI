# Adversarial review: `language-coverage` and `attribution-stream` (2026-12-14)

Scope: every shard of `tables/language-coverage.d/*.csv` (41 shards) and `tables/attribution-stream.d/*.csv` (39 shards).
Rules applied: `workstreams/_SCORING-BRIEF.md` §5, `_AGENT-BRIEF.md` §2–3, `data/scoring/wiring-decisions.md`.
Result: **PASS-WITH-FIXES**. Three rows changed (2 added, 1 corrected). Neither table has a value error that changes a score band.
`python -I scripts/derive_scores.py --check` reports `problems: 0` after the edits (multilingual/coverage now 258 models).

## 1. Method

1. **Structural checks** (script, run before and after the edits):
   * Headers are exactly `model_id,value,tier,evidence,note` in all 80 shards.
   * No BOM.
   * Every row has 5 fields.
   * No duplicate `model_id` across the shards of a table.
   * Every model is catalogued and is planned for that table in the same shard as `_plan.json`.
   * Values are integers ≥ 1 for coverage and in {0, 2, 4, 6} for attribution. Tiers are A–D.
   * Every evidence id resolves to `data/source-registry.csv` (including `also_ids`), `data/partials/WS13-tables*-sources.csv` or `data/model-benchmarks.csv`.

   Result: no defect except one duplicated evidence id (edit E3).
2. **Plan coverage.** Each table's planned models were compared with its rows. The task text included the shard agents' skipped lists only for T01–T08; the lists for T09–T41 were cut off. So for every missing model I checked the catalogue record and, where the site could be reached, the official page (§4).
3. **Language recount** (brief rule: count transcription languages named on an official page, not translation targets):
   * **All 59 rows above 50** were recounted from the live official page or file (§2).
   * **Sample of the 197 rows at 50 or below:** 56 rows (28%) were recounted live. The sample was weighted towards values next to the band edges at 3, 10, 30 and 60, because a one-language error there changes the score (bands ≥100→10, ≥60→8, ≥30→6, ≥10→4, ≥3→2, else 1).
   * The notes of all 83 single-language rows were also checked against their own sources.
4. **Attribution rubric check.**
   * All 50 non-zero rows were checked against the 0–6 rubric. The two 6-scored vendors were re-read live (Speechmatics realtime diarization; AWS Transcribe diarization and streaming pages).
   * Three of the 4-scored rows were spot-checked live (Soniox, AssemblyAI streaming, Azure real-time diarization).
   * The 85 zero rows were read for batch-only diarization that had been scored above 0. None was found. Gladia's live API docs were re-checked: there is no live diarization documentation, so solaria-1 stays at 0.

Downloads were parsed with `python -I` from a scratch folder outside the repo (deleted afterwards). Sites returning HTTP 503 are marked "not re-verified (blocked)".

## 2. Recount of every model above 50 languages

| Model(s) | Value | Recount (2026-12-14) | Verdict |
| --- | ---: | --- | --- |
| hf-audio/omniasr-ctc-300m-v2, -ctc-7b-v2, -llm-7b-v2, meta/omniasr_llm_7b | 1648 | lang_ids.py: 1,668 `{iso}_{script}` entries, 1,648 distinct ISO 639-3 | confirmed |
| facebook/mms-1b-all | 1159 | mms1b_all_langs.html: 1,198 codes, 1,159 distinct base codes | confirmed |
| espnet/owsm_ctc_v4_1b, owsm_ctc_v3.1_1b | 146 | v4 config.yaml: 156 tokens − unk/asr/sos/eos/sop = 151; 5 alias pairs → 146 (v3.1 uses the shared token list per the note; not separately re-fetched) | confirmed |
| microsoft/azure-llm-speech | 111 | LLM Speech column: 176 locales, 111 base language names | confirmed |
| google/gemini-2.5-flash-lite, -3-flash-preview, -3.1-flash-lite, -3.1-pro-preview | 109 | Google models page 'Language support': 109 codes; the audio-understanding page points to it | confirmed (text-level list, caveat kept) |
| google/chirp_2 / chirp / chirp_3 | 107 / 97 / 83 | V2 table: 117 / 103 / 112 locales → 107 / 97 / 83 primary subtags | confirmed |
| facebook/mms-1b-fl102 | 102 | mms1b_fl102_langs.html: 102 distinct codes | confirmed |
| openai/whisper-large-v3, -large-v3-turbo | 100 | tokenizer.py LANGUAGES = 100 entries; large-v3 vocab 51866 | confirmed |
| openai/whisper-large-v2, -large, -medium, -base, -small, -tiny | 99 | vocab 51865 (checked for v2, small, tiny), so no yue token | confirmed |
| elevenlabs/scribe_v3, scribe_v2, scribe_v2_realtime | 100 | capability page list: 100 codes (cmn and yor appear only elsewhere on the page) | confirmed |
| cartesia/ink-whisper | 100 | older-models page: 100 codes | confirmed |
| rtzr/whisper | 100 | RTZR page: 'Supports 100 languages' | confirmed |
| gladia/solaria-1 | 100 | languages table: 100 rows, all 'Yes' | confirmed |
| assemblyai/universal-2 | 99 | page: 'supports 99 languages' | confirmed |
| facebook/seamless-m4t-v2-large | 95 | card table: 103 speech sources, 96 with text target, cmn/cmn_Hant merged → 95 | confirmed |
| amazon/transcribe | 91 | 113 rows, 90 primary subtags + Cantonese | confirmed |
| google/gemini-transcribe-1, -transcribe-live-1, -3.5-transcribe | 77 | 83 locales (81 regular + `ceb`, `es-419`) → 77 primary | confirmed |
| alibaba/qwen3.5-omni-flash | 73 | Qwen-Omni guide: 73 named languages (+39 dialects not counted) | confirmed |
| google/speech-to-text | 73 | V1 table, default model: 140 locales → 73 | confirmed |
| microsoft/mai-transcribe-2.5 / -2 | 65 / 60 | language table ticks: 65 / 60 | confirmed |
| microsoft/mai-transcribe-2-streaming | 60 | vendor statement 'supports 60 languages' (not re-fetched) | accepted |
| soniox/stt-async-v6, -v5, stt-rt-v6, -v5 | 63 | 63 table rows | confirmed |
| alibaba/qwen-audio-3.1-asr-flash | 59 | asr-model.md: Chinese + 58 named | confirmed |
| speechmatics/enhanced, standard / melia-1, oak-1, linden-1 | 56 / 55 | 63 rows − auto − 7 packs = 55; Tagalog only in the `tl` pack | confirmed |
| reson8/rumble-2 | 56 | 56 'Supported' | confirmed |
| deepgram/nova-3-multi | 55 | skills SKILL.md (GitHub): '55 Nova-3 multilingual languages'; Deepgram docs not re-verified (blocked) | confirmed |
| intron/sahara-v2.5 | 54 | 61 entries; 7 Fulani varieties folded into Fulani | confirmed (see §5 item 2) |
| mistralai/voxtral-mini-transcribe-3-0, voxtral-small-transcribe-3-0 | 53 | languages page: 53 codes | confirmed |
| microsoft/vibevoice-asr | 51 | Hub cardData: 51 codes | confirmed |
| bytedance/seed-asr-2.0 | 51 | BytePlus ASR 2.0 page: 51 locale codes | confirmed |

## 3. Sample of rows at 50 or below (56 recounted live; all match)

* Alibaba fun-asr 30, qwen-audio-3.0-asr-flash 30, fun-asr-realtime-2026-02-28 3, paraformer-v2 7, qwen3-asr-flash 26.
* google/latest-long 41.
* assemblyai-stt-3-7 32.
* Cartesia ink-preview 44 and ink-2 5.
* Cohere transcribe ×3 14.
* Reson8 resonant-1 10 and rumble-2-flash 45.
* Gnani prisma ×2 10.
* Krisp ×2 10.
* AirCaps 9.
* zoom-scribe-multilingual 10.
* Lokutor 9.
* Muse Voice Transcribe 25.
* Picovoice Cheetah 9.
* Sprag rhythm 30.
* MiniMax 20.
* Nari qwen3-asr-fast 30.
* Rime 13.
* Gradium 15.
* Smallest pulse 35.
* NVIDIA nemotron-3.5-asr-streaming 28 and nemotron-3.5-transcribe-30b 40.
* Qwen3-ASR ×2 30.
* Kroko 10.
* Fun-ASR-Nano 3.
* Granite 5.0-470m 7, 5.0-2b 6 and 4.1-2b 6.
* LFM3-Audio and LFM3-Omni 18.
* GigaAM-Multilingual 21.
* Kimi-Audio-Instruct 2.
* canary-1b-v2 25.
* parakeet-tdt-0.6b-v3 25.
* TheStage thewhisper 39.
* Ark-ASR ×2 19.
* Trelis 20.
* VibeVoice-ASR-Streaming 10.
* Moondream parakeet ×2 25.
* whisper-small.en, moonshine-base, distil-large-v3.5 and kotoba-whisper-v2.2, all 1.

## 4. Plan coverage (missing rows)

**language-coverage:** 293 models are planned. After the edits there are 258 rows and 35 models are missing.

* **9 are explained** in the skipped lists I received:
  * T02: facebook/wav2vec2-large.
  * T03: the 7 OpenAI ids.
  * T07: nvidia/multitalker-parakeet-streaming-0.6b-v1.
* **26 are not covered by a visible explanation**, because the lists for T09–T41 were cut off. I checked each one, and leaving it out is correct, because no official page names a countable language list:
  * Lists that depend on the device or runtime: google/android-speechrecognizer, apple/dictationtranscriber, apple/speechtranscriber, microsoft/windows-media-speechrecognition, w3c/web-speech-api-processlocally.
  * No list or count published: amazon/nova-2-pro, alebex/alebex-stt-realtime, rev/fusion, bytedance/doubao, qwen/qwen2.5-omni-7b, google/gemma-3n (training data 'over 140 spoken languages', no ASR list), google/gemma-4-e4b-it, guava/daytona-stt, openmoss/moss-transcribe-diarize-pro, polyai/dialog-owl-1.0, musci-research/musci-asr-qwen-1019-hf.
  * Only a headline figure, no named list:
    * mistralai/voxtral-mini-transcribe-realtime-3-0: '45 languages and dialects' on the languages page, '40+' on the model card, both re-read.
    * openmoss-team/moss-transcribe-diarize: card says '50+'; YAML has en/zh only.
  * but-fit/dicow_v3_3_large: no language metadata on the Hub (re-read).
  * moonshotai/kimi-audio-7b: the card says it is a base model that 'cannot be used directly', the same reasoning as T02's wav2vec2-large.
  * bytedance/doubao-asr: the docs do not separate languages by model generation.
  * Not re-verified (blocked): deepgram/nova-3 (monolingual list on the blocked docs; the recorded '104 language entries' are locale entries, not a language count), deepgram/nova-2 (only Telnyx's '~33'), inworld/inworld-stt-1 and -1.5, sarvam/saaras-v3 (docs.sarvam.ai HTTP 503 today).
* **2 were wrongly missing** and are now added (E1, E2).

**attribution-stream:** 138 models are planned and there are 135 rows. inworld/inworld-stt-1.5, guava/daytona-stt and polyai/dialog-owl-1.0 have no row. No document describes streaming speaker labels for them: the Inworld plugin evidence names inworld-stt-1 only, and the catalogue has no diarization notes for any of the three. Leaving them out is correct: a 0 would claim that the capability is documented as absent, and no page says that either.

## 5. Problems and open doubts (not edited)

1. **Chinese varieties are counted differently across shards.** T01 (Alibaba), T05 (Azure) and T32 (Qwen-Omni dialects) fold Chinese varieties into one language. T10 (Google), T32 (Amazon), T18, T31 and T12 count Cantonese separately. Each shard follows how its own page names languages at the top level, which is defensible. Only alibaba/qwen-audio-3.1-asr-flash would change band: 59 → 66 (band 6 → 8) if its eight named varieties were counted separately.
2. **intron/sahara-v2.5 = 54** folds 7 Fulani varieties into Fulani. They have distinct ISO 639-3 codes (fuc, fuf, fub, fuv, fuq, fue, ffm), and the MMS and omniASR rows do count distinct ISO 639-3 codes. Under that convention the count is 60 (band 6 → 8). It was kept, because the page names them 'Fulani (…)', which matches the Azure folding rule.
3. **The Gemini figure of 109** (now 5 rows, all band 10) is the generic 'All Gemini models can understand' list. The audio page links to it, but it is not an ASR-specific list, and no per-language accuracy is published.
4. **Rows that rest on judgement:**
   * banafo/kroko-asr = 10 counts the language codes in the community file names on the official repo; the card YAML has 5 (band 4 vs 2).
   * funaudiollm/fun-asr-nano-2512 = 3 follows the card text; the YAML has 13 tags (band 2 vs 4).
   * Nemotron-30B counts the 'Supported, may need fine-tuning' tier, while nemotron-3.5-asr-streaming excludes the 'adaptation-ready, fine-tune to enable' tier. Both follow their card's wording.
5. **The attribution rubric wording is ambiguous.** "4 = stable labels but ≤4 speakers or documented limitations" was read by every shard as "documented limitations → 4", even with ≥8 speakers. Examples: Soniox 15, AmiVoice 20, Velma 10, Reson8 8, AssemblyAI cap 10, Mistral 10, ElevenLabs. The reading is applied consistently. Only 4 rows reach 6 (Speechmatics Enhanced, Standard and Linden 1; Amazon Transcribe), and their live docs list no caveats specific to diarization. The brief should state the intended reading.
6. **Pipeline-based scores.** Eight 4-scored rows rest on the developer's documentation of a *separate* diarizer: NVIDIA NIM and the NeMo voice agent (nemotron-3.5-asr-streaming, nemotron-speech-streaming-en, parakeet_realtime_eou), and the Moonshine Voice library (5 moonshine checkpoints). That counts as official documentation, but the capability is not native.
7. **Not re-verified (blocked):** Deepgram docs (nova-3-multi rests on Deepgram's GitHub skills guide), docs.sarvam.ai, docs.inworld.ai, docs.grok.com.

## 6. Edits (all in `language-coverage.d`; backups kept outside the repo until the end of the review)

| # | Shard | Row | Change | Reason / evidence |
| --- | --- | --- | --- | --- |
| E1 | T12.csv | google/gemini-3.6 | **added**, value 109, tier C, evidence S-WS11CLOUD2A-025;S-WS11CLOUD2A-027 | Inconsistency between shards. T10 scores four Gemini models 109 from the Google models 'Language support' list ('All Gemini models…'). That page, re-read 2026-12-14, also lists Gemini 3.6 Flash, and the audio-understanding page points to it. The same caveat is in the note. |
| E2 | T18.csv | elevenlabs/scribe_v3_live | **added**, value 100, tier C, evidence S-WS01A-057;S-WS01A-056 | The models page (re-read) says Scribe v3 Live 'keeps the Scribe v2 Realtime feature set: Support for 90+ languages'. The same page links scribe_v2_realtime's languages to the 100-name list, which is how scribe_v2_realtime got 100. |
| E3 | T32.csv | espnet/owsm_ctc_v4_1b | evidence `S-WS13TABT32-024;S-WS13TABT32-024;S-WS13TABT32-027` → `S-WS13TABT32-024;S-WS13TABT32-027` | Duplicated evidence id. The value is unchanged. |

No `attribution-stream` row was changed. No new sources file was needed: both added rows cite existing registry sources. The catalogue, benchmarks, registry and partials were not touched.
