# WS11-baseline1a skeptic pass (2026-12-13, attempt 1)

I checked and corrected two files in place: `data/partials/WS11-baseline1a-models.json` (14 records) and
`data/partials/WS11-baseline1a-sources.csv` (44 sources before the pass, 49 after). No `model_id` changed. The JSON
parses and the CSV header is exact. Every row has 9 columns, and every cited `S-WS11BASELINE1A-*` id exists in the CSV.
Scratch files (backups, patch script, extracted paper text) were kept in `%TEMP%\ws11-baseline1a-skeptic` and deleted at the end.

## Method

I re-opened the official pages with WebFetch:

- the HF Hub API (`/api/models/<repo>?blobs=true`, `/commits/main`), the raw model cards and the raw `config.json`
  files;
- the GitHub API for `facebookresearch/fairseq`, and the raw fairseq READMEs (root, `examples/wav2vec`,
  `examples/data2vec` and `examples/mms`);
- the transformers v5.27.0 docs (pipelines, wav2vec2, hubert, data2vec, wav2vec2-conformer) and the transformers
  `MIGRATION_GUIDE_V5.md`;
- the EdAcc and Svarah arXiv PDFs, which I converted to text with `pdftotext`.

Git Bash curl fails on a Windows schannel certificate-revocation check. I did not disable that check.

## Identity checks (all held; no downgrade)

| model_id | Hub API result (2026-12-13) | Verdict |
| --- | --- | --- |
| facebook/wav2vec2-large-960h-lv60-self | sha 54074b1c16, lastModified 2022-05-23, apache-2.0, not gated, pytorch/tf/flax files as recorded | confirmed |
| facebook/data2vec-audio-base-960h | sha 32331f3123, 2022-05-24, pytorch_model.bin 372,850,161 B | confirmed |
| facebook/data2vec-audio-large-960h | sha 27aba26eed, createdAt 2022-04-02, pytorch_model.bin 1,253,377,393 B | confirmed |
| facebook/hubert-large-ls960-ft | sha ece5fabbf0, 2022-05-24, pytorch + tf_model.h5 | confirmed |
| facebook/hubert-xlarge-ls960-ft | sha 86a09e67e0, 2023-06-27, safetensors F32 962,538,400 | confirmed |
| facebook/wav2vec2-base-960h | sha 22aad52d43, 2022-11-14, safetensors F32 94,395,552 | confirmed |
| facebook/wav2vec2-conformer-rel-pos-large-960h-ft | sha ca7f36f527, createdAt 2022-04-18, pytorch_model.bin 2,474,878,081 B | confirmed |
| facebook/wav2vec2-conformer-rope-large-960h-ft | sha 6b36ef01c6, 2023-03-21, safetensors F32 593,426,112 | confirmed |
| facebook/wav2vec2-large-960h | sha bdeaacdf88, 2022-04-05, pytorch only, no model-index | confirmed |
| facebook/wav2vec2-large-robust-ft-libri-960h | sha 5d28473cc2, 2023-06-23, safetensors F32 315,471,520 | confirmed |
| facebook/mms-1b-fl102 | sha d483345545, 2023-08-13, cc-by-nc-4.0, safetensors F32 964,748,494, 319 files | confirmed |
| facebook/wav2vec2-large | sha 312b241056, pipeline_tag pretraining, 5 files, no tokenizer; card says it must be fine-tuned | confirmed (pre-training-only repo) |
| facebook/wav2vec2 | HTTP 401 | confirmed not-found |
| facebook/wav2vec2-(variant-per-paper) | placeholder id | not-found kept |

Supporting checks, all of which held:

- **fairseq repository.** The GitHub API shows `archived: true`, MIT licence and `pushed_at` 2025-09-30.
- **fairseq checkpoints.** The filenames in the wav2vec README table match every record: wav2vec_small_960h,
  wav2vec_big_960h, wav2vec_vox_960h_pl, LL_relpos_PT_960h_FT, LL_rope_PT_960h_FT and
  w2v_large_lv_fsh_swbd_cv_ftls960_updated.
- **Licences.** The MMS README says CC-BY-NC 4.0 for code and weights, and lists the FL102 row as 102 languages,
  FLEURS. The fairseq root README says "The license applies to the pre-trained models as well" (MIT).
- **Benchmarks and configs.** I re-read the card WER values and spot-checked the config.json values, and both matched.
  The pipeline docs are at v5.27.0, and their wording on CTC `return_timestamps` ('word') and `stride` is as quoted.
- **Papers.** The EdAcc Sec 4.1-4.2 / Table 1 and Svarah Sec 4 / Table 1 values quoted in S-041 and S-042 match the
  PDFs.

I kept `official-verified` on all 12 records that have it. Each rests on the official facebook HF card plus the Hub
API and/or the fairseq README, not on a leaderboard listing.

## Capability claims (no change needed)

- **Streaming:** `none` on every record. These are bidirectional CTC encoders, and no official page claims streaming.
- **Native diarization:** `no` on every record. Nothing on the cards suggests otherwise.
- **Lifecycle:** `research` is correct. No HF repo is disabled or gated, and no official deprecation notice was found.
  The fairseq repository is archived.
- **Price:** n/a. There are no routes; all records are local-only.
- **Release dates:** kept. wav2vec2-base/large-960h use the paper date (2020-06), while the fairseq What's New says
  "August 2020 wav2vec2 models and code released". This is a convention difference, already noted on the base
  record, not a refutation.

## Change log

1. **TF/Flax runtimes.** Four records list TensorFlow or JAX/Flax runtimes: wav2vec2-large-960h-lv60-self,
   hubert-large-ls960-ft, hubert-xlarge-ls960-ft and wav2vec2-base-960h. In `local.runtimes` I marked those entries
   "transformers v4.x only". The transformers `MIGRATION_GUIDE_V5.md` says "We're removing the TensorFlow and Jax
   parts of the library", so the records' implied v5 support was wrong. New source S-045.
2. **Deprecation notes.** On all 11 ASR-capable CTC records I updated `deprecation_notes`:
   - The "still loadable" claim now names the classes that the v5.27.0 docs document: Wav2Vec2ForCTC, HubertForCTC,
     Data2VecAudioForCTC and Wav2Vec2ConformerForCTC.
   - I added that `Wav2Vec2ProcessorWithLM` / pyctcdecode + kenlm n-gram decoding is deprecated and will be removed
     in transformers v6. This is the external-LM route that the `keyword_prompting` text refers to.
   - New sources S-045 and S-046.
3. **facebook/wav2vec2-large-960h-lv60-self: notes.** The record said the card heading omits self-training. The raw
   README heading is "Wav2Vec2-Large-960h-Lv60 + Self-Training", so I corrected the note. I also added that the HF
   files were first uploaded on 2021-01-30, after the fairseq LV-60 update of 2020-10-24. I made the same correction
   in the S-001 notes.
4. **facebook/data2vec-audio-large-960h: notes and architecture.** I added a pre-training-data contradiction:
   - The HF card says "pretrained and fine-tuned on 960 hours of Librispeech".
   - The fairseq data2vec README lists the Large speech models (vox_pretrained.pt, vox_960h.pt) as pre-trained on
     Libri-light, and only Base on LibriSpeech.
   - Svarah (Tier B) describes the public HF Data2Vec large as pre-trained on 60k h LibriVox.
   - I preserved both sides, did not resolve it and kept confidence high, which matches how the conformer records
     treat the same kind of contradiction. New source S-047.
5. **facebook/wav2vec2-conformer-rope-large-960h-ft: notes.** The card's YAML model-index entry is named
   `wav2vec2-conformer-rel-pos-large-960h-ft`, a copy-paste error. Benchmark rows scraped from the model-index may
   therefore carry the wrong id. I recorded this in the notes and in the S-027 notes.
6. **facebook/wav2vec2-large-robust-ft-libri-960h: version and notes.** The `version` field equated the HF weights
   with the fairseq `..._ftls960_updated.pt` checkpoint. The HF commit history shows the weights were uploaded on
   2021-08-27, which is before the fairseq "updated Nov. 13, 2021" marker. I rewrote `version` to say that which
   fairseq revision was converted is not established. New source S-048.
7. **facebook/mms-1b-fl102: `punctuation_casing` changed from `unknown` to `no`.** The English adapter vocabulary
   `vocabs/eng.txt` has no uppercase letters, and the card's English example output is lowercase with no
   punctuation. Stray symbols (. , ! ' - digits) exist in the vocabulary and the notes say so. New source S-049.
8. **facebook/wav2vec2-large: `alias_of` changed from `facebook/wav2vec2-large-960h-lv60-self` to `null`.** The
   repo is a distinct real checkpoint: pre-training only (Wav2Vec2ForPreTraining), LibriSpeech-only pre-training,
   group-norm / post-LN encoder, no CTC head. An alias would merge two different models. The proposed re-key of the
   Svarah benchmark row B-WS07-095 is only probable, so it stays in `merge_hint`, with an added caveat that "317M" is
   the paper's Large size and does not distinguish -lv60 from -lv60-self. I also changed `diarization_notes` to
   "n/a: pre-training-only checkpoint". `verification_status` stays `official-verified`, because the repo identity
   is verified.
9. **Sources CSV.** I edited the S-001 and S-027 notes and appended S-045 to S-049:
   - S-045: the transformers v5 migration guide;
   - S-046: the transformers v5.27.0 wav2vec2 doc;
   - S-047: the fairseq data2vec README;
   - S-048: the HF commits API for the robust repo;
   - S-049: the MMS `vocabs/eng.txt`.

## Open items for the coordinator

- **B-WS07-095 (Svarah).** The re-key target is probably facebook/wav2vec2-large-960h-lv60-self, but -lv60 is
  possible.
- **B-WS07-089 (EdAcc).** This row is the authors' own fine-tune plus an MGB LM. Do not alias it to a Meta checkpoint.
- **Pre-training data.** For data2vec-audio-large-960h and both conformer records, the pre-training data is
  contradictory between the HF card (LibriSpeech) and the fairseq table (Libri-light).
