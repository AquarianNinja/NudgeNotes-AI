# WS11-baseline1b skeptic pass (2026-12-13, attempt 1)

I checked and corrected two files in place: `data/partials/WS11-baseline1b-models.json` (14 records) and
`data/partials/WS11-baseline1b-sources.csv` (35 sources before the pass, 36 after). No `model_id` changed and no
`verification_status` changed. The pass leaves 13 records `official-verified` and 1 `not-found`
(`aggregate/ffasr-15-leading-systems`). The JSON parses, keeping its formatting (indent 1, LF, ASCII). The CSV header
is exact and every row has 9 fields. Every cited `S-WS11BASELINE1B-*` id is defined, and every defined id is cited.
Scratch files (backups, patch script) were kept in `%TEMP%\ws11-baseline1b-skeptic` and deleted at the end.

## Method

I re-opened the cited official pages with WebFetch (all accessed 2026-12-13):

- the HF Hub API (`/api/models/<repo>?blobs=true`) and the raw README / `hyperparams.yaml` files;
- the NGC API (`/v2/models/nvidia/nemo/<name>` and `/versions`);
- the NeMo "All Checkpoints" docs page, and the GitHub API for the NeMo Speech v3.0.0 release, the repo and the
  commit history of `docs/source/asr/data/benchmark_en.csv`;
- the arXiv API and ar5iv/arXiv HTML for 2204.12092, 2001.11482, 2401.08887, 2409.02041, 2501.17304v2, 2502.09859
  and 2609.38897;
- the ISCA archive pages for polok24, kamo24 and mitrofanov24;
- the CHiME-8 Task 2 baseline and results pages;
- the GitHub API and raw files for `chenzhuo1011/libri_css`, `microsoft/NOTSOFAR1-Challenge`,
  `BUTSpeechFIT/TS-ASR-Whisper` and `speechbrain/speechbrain`.

docs.nvidia.com failed once with a WebFetch domain-check error and then worked when I retried.

## Identity and key-claim checks

| model_id | What was re-checked | Verdict |
| --- | --- | --- |
| speechbrain/asr-wav2vec2-librispeech | Hub API sha 356e347b73, created 2022-06-05, lastModified 2024-02-19, apache-2.0, not gated. Card release row 24-03-22, 1.90 / 3.96, EncoderASR. hyperparams: wav2vec2-large-960h-lv60-self, 2x1024 DNN, 31 tokens, greedy CTC. SpeechBrain v1.1.2 2026-10-14, repo Apache-2.0, last push 2026-11-25 | confirmed, no change |
| nvidia/stt_en_conformer_ctc_large | Hub sha 5f18b90411, .nemo 451,486,220 B. NGC 1.6.0 has the same size; 1.10.0 is 486,696,960 B. Card: 120M, cc-by-4.0, Riva compatible, lowercase, v1.6.0 4.3 / 2.2. NGC: ~24,500 h | identity confirmed; lifecycle fixed (below) |
| nvidia/stt_en_conformer_ctc_small | Hub sha e5b9941cc1, .nemo 49,088,734 B, the same size as NGC 1.6.0. Card: 13M, model-index name copy-pasted as ..._large, vocab 128. NGC: vocab 1024, "around 16000 hours", latestVersionIdStr 1.0.0rc1 | identity and the recorded contradictions confirmed; lifecycle fixed |
| nvidia/stt_en_fastconformer_ctc_large | Hub sha 5a84a7a3be, 463,155,200 B, the same as NGC 1.0.0 (2023-04-25). Card: 115M, "multitask setup with a Transducer decoder loss", 1.18.0 4.2 / 2.1, "isn't supported yet by Riva" | confirmed; lifecycle fixed |
| nvidia/stt_en_fastconformer_transducer_large | Hub sha 24a0e16aa9, 457,103,360 B, the same as NGC 1.0.0. Card: 114M, EncDecRNNTBPEModel, 3.8 / 1.8, not supported by Riva | confirmed; lifecycle fixed |
| google/lstm-rnnt-400kh-(internal) | arXiv 2204.12092: all five authors are at Google LLC. Sec. 3.2: LSTM multidomain RNN-T [32], ~400k h, Lingvo, frozen. [32] is a streaming on-device RNN-T. "causal masked attention" describes the front-end encoder, not the ASR model | identity confirmed. `official-verified` is kept: the developer's own paper, and there is no availability to verify. `streaming: native` is kept as a documented inference. One weakness corrected (below) |
| aggregate/ffasr-15-leading-systems | arXiv 2609.38897v1 exists (2026-09-30, Treble Technologies and Hugging Face). Table III is as recorded (Near field 4.4 / 4.3 / 0.4 / 3.8 / 5.4). 24 publicly released systems; closed API-only systems not accepted | `not-found` correct, no change |
| libricss/hybrid-asr-baseline-2020 | arXiv 2001.11482 Sec. 3.3.1 (BLSTM 3x512, PyKaldi2, CE then MMI, 4-gram). Table 1/2 values. Repo created 2020-02-11, pushed 2023-01-18, not archived. GitHub licence NOASSERTION. install.sh: libri_AM.zip from Google Drive | identity confirmed; notes, licence and weights URL corrected (below) |
| ustc-nercslip/notsofar1-system | Summary paper v2 (2025-03-09): SC 22.2 / 17.7, MC 10.8 / 9.5, DER 14.19. Table 4 components match. arXiv 2409.02041 v2 2024-10-24: dev-set-2 14.265 / 22.989 | confirmed, no change |
| but-jhu/notsofar1-system | Summary paper: SC 40.1 (5th), MC 24.9 / 15.6 (6th), DER 10.9 SC and 10.4 MC. ISCA polok24 doi 10.21437/CHiME.2024-4, pp. 18-22. TS-ASR-Whisper is Apache-2.0, created 2024-09-12 | confirmed, no change |
| ntt/notsofar1-system | Summary paper: MC 15.9 / 12.6 (3rd, DASR), DER 9.72. Table 4 ASR: Whisper Large v3, Whisper Medium, NeMo Transducer, WavLM Transducer, Transformer-LM; ROVER in Sec. 4.2. ISCA kamo24 doi -15, pp. 69-74, dev macro tcpWER 22.0. arXiv 2502.09859 exists | confirmed, no change |
| stcon/notsofar1-system | Summary paper: MC 13.8 / 11.6 (2nd, DASR), DER 7.9. Table 4 lists XLS-R "531", Llama-2-7B, Uconv-Conformer, E-Branchformer, WavLM, DNN-HMM. ISCA mitrofanov24 doi -3, pp. 13-17; affiliations not shown | confirmed; the source publisher is fixed (below) |
| microsoft/notsofar1-baseline | Repo MIT, created 2023-11-23, pushed 2025-02-12, not archived. inference_v1.yaml: `model_name: 'large-v3'`, word_nmesc, titanet_large, vad_multilingual_marblenet. Commits 5c3370ed71 / d6369a9c8c / 159f0464f2 as recorded. The CHiME baseline page says "large-v2". Results page: "include only NOTSOFAR entries in the official ranking" | confirmed; the large-v2 vs large-v3 contradiction is preserved |
| ms-notsofar1-baseline | Alias; SC 41.4 / MC 28.3 is the only baseline entry in the summary paper | alias confirmed; one field harmonised (below) |

The lifecycle, streaming and native-diarization values were all re-checked. None of these records has a cloud
route or a price, so there was no price to refute.

## Changes made

1. **nvidia/stt_en_conformer_ctc_large, nvidia/stt_en_conformer_ctc_small, nvidia/stt_en_fastconformer_ctc_large,
   nvidia/stt_en_fastconformer_transducer_large: `lifecycle`.** Changed `legacy` to `GA`. `legacy` is not in the
   brief's §4.2 enum (GA | preview | beta | deprecated | retired | research | unknown). These four records were the
   only ones in the WS11 partials using it. `deprecated` is wrong here, because no vendor page announces a deprecation
   or a shutdown date. The released NVIDIA checkpoints elsewhere in the catalogue use `GA` (for example
   parakeet-ctc-0.6b and parakeet-tdt-1.1b).
2. **The same four records: `deprecation_notes`.** Kept the "superseded by Parakeet / Canary / Nemotron" wording and
   added new evidence. Commit d9e94a1632 (2026-03-23) is PR #15507, "Clean ASR older and non-maintained models", and
   the NeMo Speech 3.0 release notes cite it as "cleans old ASR modules". That commit removed 15 rows from
   `docs/source/asr/data/benchmark_en.csv`: Citrinet, QuartzNet, Jasper, ContextNet and SLU. It kept all four of these
   checkpoints, which are still listed on NVIDIA-NeMo/Speech main today. The earlier note ("removed unsupported
   models without naming these checkpoints") is now made concrete. Loading under NeMo Speech 3.x is still marked as
   not tested.
3. **The same four records: `source_ids`.** Added the new source S-WS11BASELINE1B-036.
4. **nvidia/stt_en_conformer_ctc_large and nvidia/stt_en_conformer_ctc_small: `notes`.** Added a streaming caveat.
   The cards say "NVIDIA Riva compatible" and list "Streaming speech recognition" only as a generic Riva feature.
   `streaming: none` is kept, since this is an offline full-context CTC model with no native streaming. Chunked
   serving through Riva is flagged as not verified.
5. **google/lstm-rnnt-400kh-(internal): one `weaknesses` entry.** "0 dB noise ... 60.7%" was imprecise. 60.7 is the
   paper's re-recorded v1 pink noise at 0 dB SNR (Table 1, Baseline row). The entry now also gives simulated
   environmental noise at 0 dB (22.5), babble-speech noise at 0 dB (44.8) and echo at 0 dB SER (58.0, Table 3).
6. **libricss/hybrid-asr-baseline-2020: `notes`.** The claim that README and paper differ by "at most 0.4 pp" was
   wrong. The utterance-wise README values are 11.5 / 11.3 / 18.3 / 26.4 / 34.6 / 43.2, against the paper's
   11.8 / 11.7 / 18.8 / 27.2 / 35.6 / 43.3. The largest gap is 1.0 pp, at 30% overlap. The note now lists all six
   values and says rows taken "per paper" keep the paper values. The benchmark rows B-WS06-071 to -080 use the paper
   values and are unaffected.
7. **libricss/hybrid-asr-baseline-2020: `license_code`.** The value "MIT" is now qualified. The LICENSE also bundles
   py-webrtcvad (MIT) and WebRTC VAD C code under a BSD-3-Clause-style licence, and the GitHub API reports
   `NOASSERTION`.
8. **libricss/hybrid-asr-baseline-2020: `weights_url`.** Replaced "link not tested" with the Drive file id
   (1Xon9jS2vEDOcwYAMrN2XAMrL-7PE2qXj from install.sh). The Drive page resolved with the title `libri_AM.zip`. I did
   not attempt the download. `weights_available: true` and `openness: open-weight` are kept.
9. **ms-notsofar1-baseline: `deprecation_notes`.** "One-off CHiME-8 (2024) challenge submission" was wrong for a
   challenge baseline. It now matches the canonical record: an alias of microsoft/notsofar1-baseline, the official
   baseline (repo last pushed 2025-02-12, not archived).
10. **Sources CSV, S-WS11BASELINE1B-033: `publisher`.** Removed the unverified "(STC)" expansion, because the ISCA
    page shows no affiliations. It now reads "(team STCON; organisation not stated on the page)". This matches the
    record's developer field.
11. **Sources CSV, S-WS11BASELINE1B-024: `notes`.** Added the Drive file id and the result of the page check, the
    GitHub NOASSERTION licence field, and the full set of six README vs paper utterance-wise values.
12. **Sources CSV: added S-WS11BASELINE1B-036.** NVIDIA-NeMo/Speech main, `docs/source/asr/data/benchmark_en.csv`,
    and its last commit d9e94a1632 (PR #15507). Type repo, Tier C, dated 2026-03-23, accessed 2026-12-13.

## Kept as is (looked at, not refuted)

- **`official-verified` for the research systems and the Google internal model.** Each identity is confirmed in the
  developer's or organisers' own publication or official repository, not in a leaderboard. The CHiME results page
  (S-029) is not the only evidence for any record.
- **`timestamps: unknown` for the NeMo checkpoints, and `streaming: none` for all NeMo and SpeechBrain records.**
  Conservative, and no official page contradicts them.
- **`punctuation_casing: yes` for microsoft/notsofar1-baseline.** It is already flagged as following from Whisper
  output and not stated by the organisers.
- **Smaller wording in two records.** NTT's "fine-tuned Whisper large-v3" and "TS-VAD refinement (NSD-MS2S)" are
  slightly more specific than the summary-paper table (which lists "Whisper Large v3", and "TS-VAD" and "NSD-MS2S"
  separately). These are not contradicted, and both come from the team paper as summarised. Left unchanged.

Status: complete.
