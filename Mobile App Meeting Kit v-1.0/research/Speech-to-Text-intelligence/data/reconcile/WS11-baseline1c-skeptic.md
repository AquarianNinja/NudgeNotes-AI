# WS11-baseline1c skeptic pass (2026-12-13, attempt 1)

Files checked and corrected in place: `data/partials/WS11-baseline1c-models.json` (14 records) and
`data/partials/WS11-baseline1c-sources.csv` (30 sources before the pass, 33 after). No `model_id` is changed.
Scratch files (backups, patch script) were kept in `%TEMP%\ws11-baseline1c-skeptic` and deleted at the end.

Status: complete. 13 field edits on 5 records, 7 source-row edits, 3 new sources. No `verification_status`,
`lifecycle`, `streaming`, `native_diarization` or price value needed to change.

## Method

I re-opened the cited pages with WebFetch, and used PowerShell `Invoke-WebRequest` for raw GitHub and HF files.
Git Bash curl fails on a schannel revocation check, and I did not bypass it. The pages were:

- the CHiME-8 Task 1 baseline and results pages, and the CHiME-9 Task 1 results JSON and submission page;
- the GitHub API and raw READMEs for chimechallenge, BUTSpeechFIT, alanshaoTT and speechbrain;
- the HF Hub API for chime-dasr, BUT-FIT, MCoRecChallenge, speechbrain, espnet, sarvamai and Qwen;
- the arXiv API and HTML for all 11 cited papers;
- the nexdata MLC-SLM page.

Sarvam's official pages (docs.sarvam.ai) still return the corporate filter's HTTP 503. I did not circumvent the filter.

## Identity and status checks

| model_id | Re-check (2026-12-13) | Verdict |
| --- | --- | --- |
| chime8/nemo-dasr-baseline | Organiser page: NeMo, 0.6B Conformer transducer, MSDD + TitaNet-large, dev tcpWER 0.56532 / 0.757875 / 0.248878 / 0.61031 / macro 0.545596. Repo: Apache-2.0 fork of NVIDIA-NeMo/Speech, pushed 2024-05-04, not archived. HF: sha a6a73567c899, no licence, the four files sum to 2,718,653,464 B. Card links NGC stt_en_conformer_transducer_xlarge. | confirmed; official-verified kept |
| chime-8-dasr/participants | Results page: "did not have many submissions", STCON 1st, NTT 2nd, "STCON sys2 (unconstrained LM)". arXiv 2507.18161v2 abstract: 9 teams, 32 systems. | not-found (aggregate) kept |
| but/chime9-mcorec-system | Paper 2604.27436: Parakeet-tdt-0.6b-v2, Qwen3.5-122B, "ranked second", dev 33.7 / 0.97. HF: sha 8ebe7cc38b74, cc-by-4.0, 4,980,582,400 B. Neither repo has a licence. Leaderboard JSON: system2 0.3034 / 0.9821 / 0.1626. | confirmed; timestamps fixed (see below) |
| ustc-nercslip/chime9-mcorec-system | Report 2603.01415: USTC + iFLYTEK affiliations, internal data, no code/weights links (only links to the Qwen and DeepSeek HF orgs). Leaderboard SUBMISSION2 0.3018 / 0.9871 / 0.1597. | confirmed; contradiction added |
| dns-challenge-2022/personalized-track-entries | ar5iv text: "24 and 10 submissions", the WAcc "2% worse than noisy" sentence, Azure API, pDCCRN baseline. | not-found kept; languages fixed |
| multiple-(4-asr-systems) | Paper 2512.17562: the four systems and their HF links as recorded; MetricGAN+; 500 recordings x 9 noise conditions + original; +1.1 to +46.6 semWER. | not-found kept; minor fixes |
| mlc-slm/baseline-2026 | Organiser paper: Qwen2.5-7B, frozen encoder, LoRA on attention + FFN, Dev 79.15%. README: 21 language rows, "Avg. 79.15", no checkpoint link. Repo has no licence. nexdata: baseline release 2026-05-13. | confirmed; official-verified kept |
| mlc-slm2/trasr | abs page "Submitted on 24 Jul 2026": DiariZen, Qwen3-Omni, external CTC model for word/character timestamps, "15.41% ... ranks second". No code. | confirmed (timestamps=word holds) |
| mlc-slm2/cake-vpbank | Only leaderboard / organiser listings. arXiv search `all:VPBank` returns 0 results. The `all:"MLC-SLM"` listing (26 papers) has no Cake/VPBank paper. SEAR 2609.11355 is a Task 2 paper and unattributed. | leaderboard-only kept |
| mlc-slm2/hintt | Paper 2610.08063: NTT, Inc.; DiariZen-FT from BUT-FIT/diarizen-wavlm-large-s80-md, Qwen3-ASR-1.7B, Qwen3.6-27B; "did not use any external speech/text data"; 16.70 -> 16.39 -> 16.27. The paper says "tcpWER" where organisers say tcpMER, which is a label difference only. Segment-level timestamps confirmed. | confirmed; no change |
| mlc-slm2/roysun2006 | Paper 2608.14150: affiliations "1Ant Group, 2UESTC"; LoRA "rank, scaling factor, and dropout ... 32, 128, and 0.05"; 18.30 -> 17.27 -> 16.73. The label "roysun2006" does not appear in the paper. | confirmed; developer and notes fixed |
| sarvam/asr-pipeline | Indic DiarBench HTML: ref "Sarvam ASR", accessed 2026-03-05; no Saarika/Saaras version anywhere; DER 16.0 = 6.3 + 3.9 + 5.9. HF dataset sha 92877bad8aab, cc-by-4.0. docs.sarvam.ai: HTTP 503 (filter). | leaderboard-only, count_as_distinct=false, low confidence kept |
| speechbrain/ecapa-sc-ami | Raw yaml: vad_type 'oracle', max_num_spkrs 10, oracle_n_spkrs True, ignore_overlap True, collar 0.25. README DER table matches. HF sha 0f99f2d0ebe8, apache-2.0. Repo Apache-2.0, pushed 2026-11-25. | confirmed; no change |
| espnet/speechlm-diarization | Paper 2609.23114: 1.7B decoder-only, checkpoint not named, VBx + WeSpeaker ResNet34-LM, DER 22.08 / 12.48 / 22.81, raw 66.30 (SC 48.73), overlap 46.01, zero collar. No code. HF espnet search (diar / speechlm) finds no SpeechLM diarization model. | confirmed; no change |

`official-verified` is kept on 9 records. Each rests on the developer's or organiser's own publication: the
challenge page, the team's paper, the repo or the HF card. None rests on a leaderboard listing alone. This follows
the earlier WS11 precedent that a developer's own paper verifies a research system that has no availability to check.
The two `leaderboard-only` records, cake-vpbank and sarvam, have no developer page reachable, so they stay as they are.

**Capability fields.**

- **Streaming:** `none` or `unknown`, and nothing official claims streaming.
- **Native diarization:** the `yes`/`no` values hold. The two CHiME-9 AV systems take speaker identity from video, so they correctly stay `no`.
- **Lifecycle:** `research` everywhere, and `unknown` for Sarvam. No repo is archived or disabled.
- **Price:** n/a, because no record has a route.

## Changes

1. **but/chime9-mcorec-system `timestamps`: segment -> word.** The AV-Parakeet README says infer.py writes "a single
   `ctm` file per video", and CTM is the NIST word-level time-marked format. The README also says infer_mcorec.py
   runs with `+timestamps=true` and writes the CHiME-9 task format, which is segment-level WebVTT.
   - Appended the basis to `notes`.
   - Appended to `notes` that `commercial_use` stays unknown: the required AV-HuBERT checkpoint
     MCoRecChallenge/MCoRec-baseline has no licence tag.
   - Added S-031 and S-032 to `source_ids`.
2. **ustc-nercslip/chime9-mcorec-system: contradiction preserved.** The report's text says "Qwen 2.5 (70B)", but its
   Table 5 says 72B. HF Qwen/Qwen2.5-72B exists and Qwen/Qwen2.5-70B returns 401, so the text is most likely a typo.
   - Edited `architecture` and `weaknesses[0]` to record both sizes.
   - Appended the contradiction to `notes`, plus a note that `timestamps: segment` rests on the task's time-aligned
     WebVTT format.
   - Added S-032 and S-033 to `source_ids`.
3. **dns-challenge-2022/personalized-track-entries `languages`.** The paper does not say the blind test set is
   English ("Blind test set English" was unsupported). It says only that the development test clips are English.
   The field is rewritten to say that.
4. **multiple-(4-asr-systems).**
   - `related_ids`: marked nvidia/parakeet-tdt-1.1b and google/gemini-2.0-flash "(no catalog record)". This matches
     `merge_hint` and catalog-ids.csv.
   - `notes`: the paper never states outright that EkaCare built Parrotlet-a. The release link is on info.eka.care
     and all authors are EkaCare, so the record still treats it as vendor-affiliated, Tier C.
5. **mlc-slm2/roysun2006.**
   - `developer`: now "Ant Group and UESTC per the paper's affiliation block". It was previously inferred from e-mail
     domains only.
   - `architecture`: LoRA "alpha 128" is now "scaling factor 128, dropout 0.05", which is the paper's wording.
   - `notes`: the affiliation sentence is replaced. It also says the label "roysun2006" rests on organiser ref [21].
6. **Sources CSV.** Seven rows were edited:
   - S-006: added a re-read confirmation.
   - S-009: added the infer_mcorec.py `+timestamps=true` / task-format output and the infer.py CTM output.
   - S-011: added the 70B vs 72B contradiction.
   - S-012: dev test clips English; blind-set language not stated.
   - S-020: publisher is now "(Ant Group; UESTC)"; scaling factor wording; the team label is not in the paper.
   - S-023: logged the skeptic re-attempt (HTTP 503 again).

   Three rows were added:
   - S-031: HF MCoRecChallenge/MCoRec-baseline, no licence tag.
   - S-032: the CHiME-9 Task 1 submission page, per-speaker time-aligned WebVTT.
   - S-033: the HF Qwen/Qwen2.5-72B lookup and the 70B lookup that returns 401.

## Final checks

- The JSON parses: 14 records with unique model_ids. It is ASCII, LF, indent 1, as before.
- The CSV header is exact, with 33 rows of 9 fields and unique source_ids.
- Every cited S-WS11BASELINE1C id exists, and every source is cited by at least one record.
- Verification counts are unchanged: official-verified 9, not-found 3, leaderboard-only 2.

## Open items (not changed)

- **Sarvam.** The version and lifecycle are still unverifiable while docs.sarvam.ai is filtered.
- **Cake by VPBank.** No team-authored report has been found, and its affiliation is unverified.
- **CHiME-8 ranking table.** The values do not render in the fetched page.
