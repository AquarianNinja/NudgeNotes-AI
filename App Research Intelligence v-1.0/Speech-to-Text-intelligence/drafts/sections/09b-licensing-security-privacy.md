# Part B — Open-source and commercial licensing assessment, with security and privacy (deliverable 14)

### Key findings

- **Open-weight is not open-source, and the difference changes what you may ship.** Under the programme's single rule (decision W16: a model is open-source only when its weights licence and its code licence are both OSI-approved with no added conditions), the catalogue holds **98 open-source, 97 open-weight and 143 proprietary** records (350 distinct models; 12 leaderboard-only or system entries carry no label). CC BY 4.0, OpenMDW-1.1, the NVIDIA Open Model License and every custom "community" licence fall in open-weight. No model was checked against the OSI Open Source AI Definition, because training data is almost never released [S-WS09-445, S-WS09-002; Tier C].
- **163 licence records give 71 Cleared, 58 Cleared-with-conditions, 14 Restricted, 13 Not permitted and 7 Unknown.** Most "conditions" are CC BY attribution and its bar on added technological restrictions (s.2(a)(5)(B)), pickle-only checkpoints, or a click-through gate. Records are in `data/partials/WS09-licenses.csv`; the verdict scale is in §1.
- **A high rank is not a licence clearance.** Among the top 12 of the diarization board the commercial-use-clear item reads 6 yes, 6 no: non-commercial weights (DiariZen, Sortformer v1), service terms that bar powering a customer's product (pyannoteAI Precision) and an AccessKey SDK (Picovoice Falcon) sit inside that top 12. The local board (B) top 10 reads 9 yes, 1 no; the one "no" is a model whose vendor runtime declares no licence (§7).
- **Code licence and weights licence are separate, and licences move.** DiariZen, CrisperWhisper, FunASR, Rev Reverb, Argmax Pro and the WhisperX pipeline all pair a permissive code licence with restrictive weights or defaults (§3). NVIDIA alone ships weights under CC BY-NC, CC BY, the NVIDIA Open Model License, OpenMDW-1.1 and a non-commercial OneWay licence (§4.2). Two publishers changed a published licence in 2026: soundsgoodai's Zipformer repositories went from Apache-2.0 to CC BY-NC on 2026-07-10, and Edge0's Audio8-ASR repository replaced its licence text with CC BY-NC 4.0 on 2026-07-15 (§4.3). Pin every artefact to a commit SHA and re-read its licence before each release.
- **Cloud data terms diverge widely.** Across the 156 cloud models with a checklist row: no-training-by-default 82 yes / 37 no / 37 unknown; zero-retention option 84 yes / 34 no / 38 unknown; region choice 81 yes / 31 no / 44 unknown; vendor-stated attestations 113 yes / 3 no / 40 unknown. Training on customer audio is on by default for AssemblyAI (US endpoint), ElevenLabs, Cartesia, Gladia (Free and Self-serve), Rev and AirCaps; AWS Transcribe may store voice inputs for service improvement unless an organisation-level opt-out is set; Mistral's Voxtral 3 Public Preview has no opt-out and no ZDR (§8.1).
- **Competing-use and "internal business purposes" clauses are the largest open commercial question for cloud APIs.** The scoring tables mark Alibaba, ByteDance, OpenMoss, Tencent, Smallest, Soniox, Zoom, ElevenLabs (OEM Terms), Modulate and pyannoteAI "not clear" and OpenAI, Speechmatics, AssemblyAI, AWS, Voicegain, Krisp, MiniMax, Rev and Cntxt "clear", on a convention that was never applied uniformly (W26, open). Azure, Mistral, Meta, Naver, Gladia, Reson8 and RTZR terms were not read or not conclusive. Every cloud row is a counsel item (§8.2).
- **"Local" is not "offline".** Telemetry is on by default in pyannote.audio 4.x, Hugging Face Hub libraries, ONNX Runtime official builds from v1.29.0, vLLM, Cactus, OpenVINO tooling and ML Kit; WhisperX alignment downloads ignore `HF_HUB_OFFLINE`; Picovoice validates an AccessKey online; pyannoteAI on-premises requires usage telemetry. Offline operation is documented for most models and tested for none (§9).
- **Artificial Analysis (AA) rows are internal-use only.** 1,527 of 6,580 benchmark rows (23.2%) come from AA. AA's terms bar customer-facing ranking or model-selection use without written consent, and its website terms bar scripted collection, which is how the rows were gathered (flagged for counsel). Presets and in-app guidance must rest on the no-AA variant or on our own benchmark protocol (§12).

### Scope and evidence base

- Built from the WS09 licensing report and its WS10 audit corrections, the `licence-openness` side tables (**158** verified rows) and the three integration checklists (cloud 156 models, local 145, diarization 117; all read 2026-12-14), the model catalogue, and the consent, dataset and runtime findings of WS06, WS07 and WS08. Research dates 2026-12-12 to 2026-12-14.
- Every licence reading is of a published text (licence file, model card, terms page, Hugging Face API field) and is **Tier C**; code read to establish behaviour (telemetry defaults, download calls, `weights_only` flags) is **Tier B**. This programme ran no benchmark, installation, device test or security audit, and gives no legal advice: every verdict is input for counsel.
- Sources were not re-opened for this section except where an audit pass had already re-read them. Where a vendor site could not be read from the research network, the row says "not re-verified" and rests on the recorded evidence.

### 1. How to read the licence evidence

**Verdict scale** (WS09 §1.4, for a commercial, closed-source meeting-notes app that bundles or downloads the component):

| Verdict | Meaning | Records |
|---|---|---|
| Cleared | Weights under MIT, Apache-2.0, BSD or OpenMDW-1.1, confirmed on the card or a LICENSE file. The code licence is permissive **or was not verified**: 13 rows rest on the weights licence alone (WS10, WS09-N-07) | 71 |
| Cleared-with-conditions | Commercial use and redistribution allowed, with an obligation or risk needing product or legal action: CC BY attribution and the technological-measures clause, NVIDIA licence notice and termination terms, a gate on automated download, pickle-only formats, inconsistent metadata, base-LLM licence dependency | 58 |
| Restricted | Commercial use only within limits: revenue or user threshold, registration, a paid or proprietary licence, or use-policy restrictions that must be passed on | 14 |
| Not permitted | Non-commercial, research-only or academic-only | 13 |
| Unknown | Licence text unread, or metadata conflicts and cannot be resolved | 7 |

Verdicts by component group (computed from `data/partials/WS09-licenses.csv`, the 163 records in scope):

| Component group | Cleared | Cleared-with-conditions | Restricted | Not permitted | Unknown | Total |
|---|---|---|---|---|---|---|
| ASR weights | 34 | 38 | 5 | 6 | 1 | 84 |
| Audio-LLM weights | 9 | 4 | 3 | 2 | 0 | 18 |
| Diarization weights, pipelines and clients | 1 | 7 | 3 | 4 | 3 | 18 |
| Speaker-embedding weights | 0 | 7 | 0 | 0 | 0 | 7 |
| VAD, denoise and alignment | 6 | 2 | 2 | 0 | 1 | 11 |
| SSL encoders | 0 | 0 | 0 | 1 | 2 | 3 |
| Runtimes, libraries and SDKs | 21 | 0 | 1 | 0 | 0 | 22 |
| **All records** | **71** | **58** | **14** | **13** | **7** | **163** |

Source: WS09 licence matrix [S-WS09-001, S-WS09-002, S-WS09-003; Tier C]. Records are keyed by `model_or_component_id`, not by line number, because the audit merged and added rows.

### 2. Licence classes: open-source, open-weight and proprietary

#### 2.1 The rule and the counts

- **Rule (W16, brief §2 item 4).** `open-source` only when the weights **and** the code are under OSI-approved licences (MIT, Apache-2.0, BSD-2/3, MPL-2.0, GPL/LGPL/AGPL, ISC) with no added field-of-use or attribution-of-use condition. Everything else with downloadable weights is `open-weight`: CC BY, CC BY-NC, custom and community licences, "Apache-2.0 with additional conditions", and any model whose code licence cannot be established. A click-through gate does not change the class. `proprietary` means no downloadable weights.
- **OpenMDW-1.1 is open-weight under this rule.** It is not on the OSI approved-licence list and `opensource.org/license/openmdw-1-1` returns 404 (checked 2026-12-13) [S-WS09-445, S-WS09-002]. CC BY 4.0 is not a software licence and is not OSI-approved [S-WS09-020].
- **The label was inconsistent before W16.** Permissive licences were split 70 open-source / 46 open-weight across the catalogue. `scripts/apply_openness.py` now writes a verified override for each of the **158** rows of the `licence-openness` tables (82 open-source, 76 open-weight) and applied **15 label changes**. **8** records stay ambiguous (for example `openai/whisper`, whose checkpoint licence is undisclosed on the base record) and **77** licence-text mismatches between the verified rows and the catalogue text are queued for hand review (`data/reconcile/openness-normalisation.md`).
- **Changes that matter.** `m-bain/whisperx`, `pyannote/speaker-diarization-3.1`, `narcotic-sh/senko`, `modelscope/3d-speaker-diarization` and `microsoft/notsofar1-baseline` moved to open-weight because a required component is CC BY, NC or unestablished. `moonshotai/kimi-audio-7b(-instruct)` moved to open-weight because the official inference path needs the GLM-4-Voice tokenizer under a custom licence. `mistralai/voxtral-mini-4b-realtime-2602` moved to open-weight because its card's licence section adds a use condition to Apache-2.0. `coherelabs/cohere-transcribe-03-2026`, `ibm-granite/granite-speech-4.1-2b` and `qwen/qwen2-audio-7b` moved to open-source (both licences OSI, no added condition).

Catalogue records by type and openness class (`data/model-catalog.json`, distinct models only; the 8 records flagged `count_as_distinct_model: false` are left out, W14):

| Category | open-source | open-weight | proprietary | no label |
|---|---|---|---|---|
| dedicated-asr | 48 | 55 | 115 | 1 |
| audio-llm | 28 | 11 | 12 | 4 |
| diarization | 7 | 13 | 5 | 1 |
| asr+diarization-service | 0 | 3 | 2 | 6 |
| vad | 1 | 6 | 1 | 0 |
| preprocessing | 9 | 6 | 2 | 0 |
| alignment | 5 | 3 | 0 | 0 |
| os-engine | 0 | 0 | 6 | 0 |
| **All distinct records** | **98** | **97** | **143** | **12** |

The catalogue's own `commercial_use` field reads yes 269, restricted 29, no 16, unknown 36 (distinct records). It is an upstream assertion; §4 lists the 45 records that are not "yes", and §7 shows the stricter checklist reading for ranked models.

#### 2.2 Licence classes and what they require

| Licence | OSI? | Commercial use | Bundle in app or own CDN | Required notices | Gotchas | Source (Tier C) |
|---|---|---|---|---|---|---|
| MIT | Yes | Yes | Yes | Copyright and permission notice | none | S-WS09-030 |
| Apache-2.0 | Yes | Yes | Yes | LICENSE, NOTICE if present, mark changes | patent-suit termination | HF cards |
| BSD-2 / BSD-3 | Yes | Yes | Yes | Reproduce notice in docs of binary distributions | none | S-WS09-058, S-WS09-059 |
| OpenMDW-1.1 | **No** | Yes | Yes ("deal in the Model Materials without restriction") | Retain licence copy and notices of origin | patent and copyright suit termination; no output restrictions | S-WS09-002, S-WS09-445 |
| CC BY 4.0 | No | Yes | Yes | Credit, licence link, change indication (s.3(a)) | s.2(a)(5)(B): no added terms or Effective Technological Measures that restrict recipients' rights; ask counsel about encrypted or DRM-wrapped weights and EULA wording that covers bundled weights | S-WS09-020 |
| NVIDIA Open Model License (2025-10-24) | No | Yes | Yes ("any medium") | Copy of the Agreement and the notice "Licensed by NVIDIA Corporation under the NVIDIA Open Model License" | rights end automatically if guardrails are circumvented; patent and copyright suit termination; Trustworthy AI terms; revocable; Delaware law | S-WS09-001 |
| NVIDIA OneWay Noncommercial License | No | **No** | Non-commercial only | per licence | `nvidia/audio-flamingo-3`: weights limited to non-commercial research (s3.3); checkpoints also under the Qwen Research License | S-WS11OPEN2-017, S-WS13TABT07-009 |
| FunASR Model License v1.1 | No | In text yes; disclaimer says "reference and learning purposes only" | Yes, with attribution | Source, author, model name | non-disparagement clause forfeits the licence; revisions take effect automatically; governing law left as a placeholder | S-WS09-004 |
| Llama 3 Community License | No | Yes (up to 700M MAU at release date) | Yes, with Agreement copy | "Built with Meta Llama 3"; derivative names start "Llama 3" | Acceptable Use Policy incorporated; California law | S-WS09-081 |
| Moonshine AI Community License | No | Only under US$1M annual revenue **and** after registration | Yes, with Agreement and Notice | "Powered by Moonshine AI" | ends when the threshold is crossed; the header says "non-commercial" (C-04) | S-WS09-003 |
| LFM Open License v1.0 | No | Only under US$10M annual revenue | Yes | Licence copy, change notices, NOTICE | separate licence above the threshold; the two LFM3 LICENSE files are byte-identical | S-WS09-028 |
| ABR Open License v1.1 (`abr-ai/niagara-*`) | No | Non-commercial research, or licensees under US$1M annual gross revenue | no sublicensing | per licence | custom code files in the repo are licensed elements | S-WS11OPEN3-028, S-WS13TABT29-018 |
| VoxNexus ASR Community License 1.0 | No | After registration for commercial use | Yes | "Powered by VoxNexus", derivative-naming rules | acceptable-use clause; HF repo is a click-through gate | S-WS13TABT35-010, S-WS08-094 |
| Rev Model Non-Production License (`revai/reverb-*`) | No | **No**: testing, research, personal or evaluation use in non-production environments only | no supply in a commercial activity including SaaS; outputs carry the same limit | per licence | commercial licence from licensing@rev.com | S-WS05-086 |
| TEN VAD Open Source License (Agora) | No | Only to deploy your own Application for your direct End Users | Yes, under the same licence | Apache-2.0 notices | no deployment that competes with Agora; ships inside `moonshine-ai/moonshine-streaming` under an MIT tag (C-14) | S-WS09-418, S-WS09-419 |
| Gemma Terms of Use (Gemma 3n) | No | Yes, with use-based restrictions | Restrictions flow down | Notice | Prohibited Use Policy is an enforceable field-of-use limit. **Gemma 4 is plain Apache-2.0** (page read 2026-12-13; C-08 resolved) | S-WS09-144, S-WS09-423 |
| HAI-DEF Terms; OpenRAIL (brouhaha) | No | Yes, with use restrictions | Only if restrictions pass on as enforceable terms | Notice | health-regulatory authorisation may be needed; texts not re-read | S-WS09-026, S-WS09-203 |
| CC BY-NC(-SA) 4.0; Qwen Research License; Covo-Audio Terms | No | **No** | Non-commercial only | none | Covo-Audio copies the MIT wording and adds "only for academic purposes"; it has no HF licence tag, so tag filters miss it | S-WS09-029, S-WS09-082 |
| Proprietary SDK or service (Argmax Pro, Picovoice, pyannoteAI) | No | Under a paid agreement | Only as the contract allows | per contract | Argmax: "Under NDA". Picovoice: AccessKey, usage reporting, no competing products, no ML training. pyannoteAI: personal, limited, non-exclusive licence; no resale, sub-licensing or "commercial exploitation of its personal account … with third parties"; no training of similar software on results | S-WS09-021, S-WS09-025, S-WS09-426 |

### 3. Code licences versus weights licences

Never infer a weights licence from a repository licence (contradiction C-05). The table lists the pairs where the two differ in a way that changes what you may ship.

| Component | Code licence | Weights licence and conditions | Consequence | Sources (Tier C unless marked) |
|---|---|---|---|---|
| DiariZen (`but-fit/diarizen-*`) | MIT | CC BY-NC 4.0, "research and academic purposes only"; chosen to comply with the most restrictive training sets (RAMC, MSDWild, DIHARD-3). `diarizen-meeting-base` carries an MIT tag but is not among the README checkpoints: Unknown | Cannot ship in a commercial app. Appears on the diarization board | S-WS09-023, S-WS09-052, S-WS09-448, S-WS05-009 |
| CrisperWhisper (`nyralabs/crisperwhisper`) | MIT | CC BY-NC 4.0; v1 deprecated; 2.0 uses a "nyra-health-non-commercial-research" licence | Not permitted | S-WS09-047, S-WS09-234, S-WS09-431 |
| FunASR family (SenseVoice, Paraformer, FSMN-VAD, CAM++) | MIT | FunASR Model License v1.1. Some Hub tags and conversions say Apache-2.0 (C-02) | Treat as the FunASR licence (stricter reading) | S-WS09-004, S-WS09-039, S-WS13TABT31-025 |
| Rev Reverb (`revai/reverb-asr`, `-diarization-v1/-v2`) | Apache-2.0 (README: "applies only to the code not the models") | Gated. WS09 left the weights Unknown; the LICENSE file was read 2026-12-14 and is the **Rev Model Non-Production License** (testing, research, personal or evaluation only; commercial licence on request) | Not for production | S-WS09-079, S-WS09-080, S-WS05-086 |
| Argmax WhisperKit and SpeakerKit | MIT (open SDK, renamed `argmax-oss-swift`) | Pro models proprietary, "Under NDA". Pro SDK priced USD 1.00 to 1.33 per active device per month with online licence renewal every 30 days | Commercial agreement needed; not fully offline | S-WS09-025, S-WS09-063, S-WS08-086 |
| WhisperX | BSD-2-Clause | No weights of its own. Whisper MIT; diarizer pyannote community-1 CC BY 4.0 (gated); **default aligners for fr, de, es, it and vi are CC BY-NC 4.0** (torchaudio VoxPopuli); hi, hr, he, gl and others declare no licence | As shipped it is not commercially clear. Use a licensed `--align_model` or `--no_align` outside English | S-WS09-420, S-WS09-421 (Tier B) |
| Kimi-Audio | MIT and Apache-2.0 (README only, no LICENSE file) | MIT, but the official inference path loads the GLM-4-Voice tokenizer: custom licence, academic use free, commercial use after registration, "Built with glm-4" display, revocable | Open-weight, not open-source; commercial use needs registration | S-WS09-432, S-WS13TABT36-034 |
| Moonshine (`moonshine-ai/moonshine`, `-streaming`) | MIT | English Tiny and Base and all streaming models MIT. Legacy non-English models (Tiny and Base for ar, ja, ko, uk, vi and zh; Base for es) under the Community License. The streaming repo bundles `ten-vad.onnx` under the TEN VAD licence | A full `snapshot_download` pulls restricted files under an MIT tag (C-14). Mirror by explicit file list and exclude `ten-vad.onnx` | S-WS09-003, S-WS09-418, S-WS09-419 |
| WeSpeaker ResNet checkpoints | Apache-2.0 | HF tags say Apache-2.0 on two and CC BY 4.0 on one, but WeSpeaker's policy makes VoxCeleb-trained models CC BY 4.0 | Apply the stricter reading: attribution (C-10) | S-WS09-422, S-WS09-209 |
| `moondream/parakeet-ultra` | none declared for the vendor runtime (Photon/Kestrel); its `kestrel-kernels` dependency grants "no license" without a separate agreement | CC BY 4.0 | The one top-10 local model marked not clear. Kestrel also sends telemetry by default (§9) | S-WS13TABT26-014, S-WS13TABT26-016, S-WS13TABT26-017, S-WS01C-031 |
| TheWhisper (`thestageai/thewhisper-large-v3-turbo`) | MIT | CC BY 4.0 checkpoint; optimised engines and the Apple and Android SDKs under TheStage terms ("Do not redistribute" in the Android SDK) | Use the plain checkpoint path, or sign TheStage terms | S-WS02-062, S-WS13TABT39-014, S-WS13TABT39-015, S-WS13TABT39-016 |
| Phonon-2 (`fermionresearch/phonon-2`) | Apache-2.0 | CC BY 4.0; training audio includes CC BY-SA 4.0 CHiME-6 (NOTICE); the CLI wheel carries "Phonon Nano" engine libraries under the Fermion Community License | Leave the engine libraries out of a bundle, or license them separately | S-WS13TABT40-012, S-WS13TABT40-013, S-WS13TABT40-014 |
| NVIDIA models (NeMo) | Apache-2.0 | CC BY, NVIDIA OML, OpenMDW-1.1 or CC BY-NC by checkpoint (§4.2) | Pin each checkpoint | S-WS09-001, S-WS09-002 |
| MMS (`facebook/mms-*`) | repo MIT, but MMS code CC BY-NC per the fairseq MMS README | CC BY-NC 4.0 | Not permitted | S-WS09-046, S-WS09-122 |
| Vosk models | Apache-2.0 (vosk-api) | Per model: most Apache-2.0; some AGPL, GPL or LGPL; some CC BY-NC-SA | Check each model before bundling | S-WS08-063 |

### 4. Commercial-use and redistribution limits

#### 4.1 Catalogue records that are not commercially clear

The catalogue marks 45 distinct records `commercial_use` = `no` or `restricted` (list below, from `data/model-catalog.json`). The field is an upstream assertion; the rows are grouped by cause underneath.

| Model id | Type, lifecycle | Weights licence as recorded in the catalogue | `commercial_use` | Primary URL |
|---|---|---|---|---|
| `but-fit/diarizen-wavlm-base-s80-md` | diarization, research | CC-BY-NC-4.0 (per DiariZen README for all released weights) | no | https://huggingface.co/BUT-FIT/diarizen-wavlm-base-s80-md |
| `but-fit/diarizen-wavlm-large-s80-md` | diarization, research | CC-BY-NC-4.0 | no | https://huggingface.co/BUT-FIT/diarizen-wavlm-large-s80-md |
| `but-fit/diarizen-wavlm-large-s80-md-v2` | diarization, research | CC-BY-NC-4.0 | no | https://huggingface.co/BUT-FIT/diarizen-wavlm-large-s80-md-v2 |
| `edge0/audio8-asr-0.1b` | audio-llm, GA | CC-BY-NC-4.0 | no | https://huggingface.co/Edge0/Audio8-ASR-0.1B |
| `facebook/mms-1b-all` | dedicated-asr, GA | CC-BY-NC-4.0 | no | https://huggingface.co/facebook/mms-1b-all |
| `facebook/mms-1b-fl102` | dedicated-asr, research | CC-BY-NC-4.0 (HF card and fairseq MMS README) | no | https://huggingface.co/facebook/mms-1b-fl102 |
| `facebook/seamless-m4t-v2-large` | dedicated-asr, research | CC-BY-NC-4.0 | no | https://huggingface.co/facebook/seamless-m4t-v2-large |
| `facebookresearch/denoiser` | preprocessing, deprecated | CC-BY-NC-4.0 | no | https://github.com/facebookresearch/denoiser |
| `google/lstm-rnnt-400kh-(internal)` | dedicated-asr, research | n/a (never released) | no | https://arxiv.org/abs/2204.12092 |
| `nvidia/audio-flamingo-3` | audio-llm, research | NVIDIA OneWay Noncommercial License (portions of dataset generation also subject to the Qwen Research License and OpenAI Terms of Use) | no | https://huggingface.co/nvidia/audio-flamingo-3 |
| `nvidia/canary-1b` | dedicated-asr, retired | CC-BY-NC-4.0 (HF card and Hub API; non-commercial) (S-WS01C-099). The retired NVIDIA-hosted artefact was instead governed by the NVIDIA AI Foundation Models Community Lic... | no | https://huggingface.co/nvidia/canary-1b |
| `nvidia/diar_sortformer_4spk-v1` | diarization, research | CC-BY-NC-4.0 | no | https://huggingface.co/nvidia/diar_sortformer_4spk-v1 |
| `nyralabs/crisperwhisper` | dedicated-asr, deprecated | CC-BY-NC-4.0 | no | https://huggingface.co/nyralabs/CrisperWhisper |
| `revai/reverb-diarization-v2` | diarization, GA | Rev Model Non-Production License (gated; testing/research/personal/evaluation use in non-production environments only; outputs restricted; commercial licence via licensin... | no | https://huggingface.co/Revai/reverb-diarization-v2 |
| `soundsgoodai/zipformer-cr-ctc-transducer-xl-290m` | dedicated-asr, GA | CC-BY-NC-4.0 (since 2026-07-10; the card declared Apache-2.0 on 2026-07-09) | no | https://huggingface.co/soundsgoodai/Zipformer-cr-ctc-transducer-XL-290M |
| `soundsgoodai/zipformer-transducer-xl-290m` | dedicated-asr, GA | CC-BY-NC-4.0 (since 2026-07-10; the card declared Apache-2.0 from 2026-05-12 to 2026-07-10) | no | https://huggingface.co/soundsgoodai/Zipformer-transducer-XL-290M |
| `abr-ai/niagara-19m-batch.en` | dedicated-asr, research | ABR Open License v1.1 (custom; HF tag 'other', license_name applied-brain-research-open-license) | restricted | https://huggingface.co/abr-ai/niagara-19m-batch.en |
| `abr-ai/niagara-38m-batch.en` | dedicated-asr, research | ABR Open License v1.1 (custom; HF tag 'other', license_name applied-brain-research-open-license) | restricted | https://huggingface.co/abr-ai/niagara-38m-batch.en |
| `abr-ai/niagara-84m-batch.en` | dedicated-asr, research | ABR Open License v1.1 (custom; HF tag 'other', license_name applied-brain-research-open-license) | restricted | https://huggingface.co/abr-ai/niagara-84m-batch.en |
| `abr-ai/niagara-9m-batch.en` | dedicated-asr, research | ABR Open License v1.1 (custom; HF tag 'other', license_name applied-brain-research-open-license) | restricted | https://huggingface.co/abr-ai/niagara-9m-batch.en |
| `banafo/kroko-asr` | dedicated-asr, GA | CC-BY-SA, version unstated (community models, per card); repo LICENSE file is empty (0 bytes); Hub metadata license_name 'test' | restricted | https://huggingface.co/Banafo/Kroko-ASR |
| `funasr/paraformer-zh` | dedicated-asr, GA | Contradictory: HF card tag Apache-2.0; FunASR Model Open Source License Agreement v1.1 (MODEL_LICENSE) covers FunASR model weights and derivatives. The FunASR README says... | restricted | https://huggingface.co/funasr/paraformer-zh |
| `google/diarizationlm-8b-fisher-v2` | diarization, research | Llama 3 Community License | restricted | https://huggingface.co/google/DiarizationLM-8b-Fisher-v2 |
| `google/gemma-3n` | audio-llm, GA | Gemma Terms of Use (page last modified 2026-04-01; Gemma 3n listed in its Appendix) + Gemma Prohibited Use Policy; HF licence tag 'gemma' | restricted | https://huggingface.co/google/gemma-3n-E4B-it |
| `google/mlkit-genai-speech-recognition` | os-engine, beta | ML Kit GenAI API Additional Terms of Service (last modified 2025-05-14) | restricted | https://developers.google.com/ml-kit/genai/speech-recognition/android |
| `k2-fsa/sherpa-onnx-speaker-diarization` | diarization, GA | Depends on chosen models: pyannote segmentation-3.0 (MIT; commercial-safe path) or Revai reverb-diarization-v1 (Rev Model Non-Production License - not for production/comm... | restricted | https://k2-fsa.github.io/sherpa/onnx/speaker-diarization/index.html |
| `krisp/voice-sdk` | preprocessing, GA | Proprietary (contact sales) | restricted | https://krisp.ai/developers/ |
| `linto-ai/whisper-timestamped` | alignment, GA | AGPL-3.0 on GitHub, GPLv3 on PyPI (stricter reading applies; WS10 WS06-ID-16) | restricted | https://github.com/linto-ai/whisper-timestamped |
| `liquidai/lfm3-audio-2b` | audio-llm, GA | LFM Open License v1.0 (LicenseRef; Apache-2.0-derived with a USD 10M annual-revenue commercial-use threshold) | restricted | https://huggingface.co/LiquidAI/LFM3-Audio-2B |
| `liquidai/lfm3-omni-2b` | audio-llm, GA | LFM Open License v1.0 (LicenseRef; Apache-2.0-derived with a USD 10M annual-revenue commercial-use threshold) | restricted | https://huggingface.co/LiquidAI/LFM3-Omni-2B |
| `m-bain/whisperx` | asr+diarization-service, GA | Mixed; WhisperX ships no weights of its own (code BSD-2-Clause). ASR: OpenAI Whisper weights via faster-whisper conversions (MIT). Diarization: pyannote speaker-diarizati... | restricted | https://github.com/m-bain/whisperX |
| `mahmoudashraf97/ctc-forced-aligner` | alignment, GA | CC-BY-NC-4.0 | restricted | https://huggingface.co/MahmoudAshraf/mms-300m-1130-forced-aligner |
| `microsoft/mai-transcribe-2-streaming` | dedicated-asr, preview | Cloud preview terms (no weights; see §8.1) | restricted | https://learn.microsoft.com/en-us/azure/foundry/openai/concepts/model-retirement-schedule |
| `mistralai/voxtral-mini-transcribe-3-0` | dedicated-asr, preview | Cloud preview terms (no weights; see §8.1) | restricted | https://docs.mistral.ai/llms.txt |
| `mistralai/voxtral-mini-transcribe-realtime-3-0` | dedicated-asr, preview | Cloud preview terms (no weights; see §8.1) | restricted | https://docs.mistral.ai/llms.txt |
| `mistralai/voxtral-small-transcribe-3-0` | dedicated-asr, preview | Cloud preview terms (no weights; see §8.1) | restricted | https://docs.mistral.ai/llms.txt |
| `picovoice/cheetah` | dedicated-asr, GA | Proprietary (Picovoice account / AccessKey terms; usage metered per second of audio processed) | restricted | https://github.com/Picovoice/speech-to-text-benchmark/blob/master/engine.py |
| `picovoice/cobra` | vad, GA | Proprietary (AccessKey required) | restricted | https://picovoice.ai/docs/cobra/ |
| `picovoice/falcon` | diarization, GA | Proprietary (Picovoice AccessKey; Enterprise agreement after the trial; the repository licence covers wrapper code only) | restricted | https://picovoice.ai/docs/benchmark/speaker-diarization/ |
| `picovoice/leopard` | dedicated-asr, GA | Proprietary (Picovoice account / AccessKey terms) | restricted | https://github.com/Picovoice/leopard |
| `ten-framework/ten-vad` | vad, GA | Apache-2.0 with additional conditions (TEN VAD licence) | restricted | https://huggingface.co/TEN-framework/ten-vad |
| `thestageai/thewhisper-large-v3-turbo` | dedicated-asr, GA | CC-BY-4.0 (repo); engine/SDK terms via TheStage account (not verified) | restricted | https://huggingface.co/TheStageAI/thewhisper-large-v3-turbo |
| `torchaudio/mms_fa` | alignment, GA | CC-BY-NC-4.0 | restricted | https://docs.pytorch.org/audio/main/generated/torchaudio.pipelines.MMS_FA.html |
| `voxnexusai/voxnexus-asr-en-24m-v1` | dedicated-asr, GA | VoxNexus ASR Community License 1.0 (HF tag license:other) | restricted | https://huggingface.co/voxnexusai/VoxNexus-ASR-en-24M-v1 |
| `voxnexusai/voxnexus-asr-zh-28m-v1` | dedicated-asr, GA | VoxNexus ASR Community License 1.0 (HF tag license:other) | restricted | https://huggingface.co/voxnexusai/VoxNexus-ASR-zh-28M-v1 |

Groups, with the evidence for each group in §2.2 and §3:

- **Non-commercial licence.** DiariZen (three checkpoints), Edge0 Audio8, MMS and Seamless, `facebookresearch/denoiser`, `canary-1b`, Sortformer v1, CrisperWhisper, the two soundsgoodai Zipformers, `ctc-forced-aligner`, torchaudio `mms_fa` (all CC BY-NC 4.0), and `audio-flamingo-3` (NVIDIA OneWay Noncommercial). Reverb diarization is "non-production" rather than non-commercial (§3).
- **Revenue or registration threshold.** ABR Niagara (under US$1M annual gross revenue), LFM3 (under US$10M), VoxNexus (registration). Moonshine's legacy non-English models follow the same pattern but the English record is MIT and so is not in this list (§3).
- **Mixed or dependent licences.** WhisperX (aligners, §3), sherpa-onnx diarization (depends on the pyannote segmentation or Reverb model chosen), FunASR Paraformer-zh (card tag Apache-2.0 against the FunASR Model License), Kroko (card says CC BY-SA for community models; the repo `LICENSE` file is empty, 0 bytes), TheWhisper (§3), TEN VAD (Apache-2.0 plus Agora conditions) and `linto-ai/whisper-timestamped` (GitHub says AGPL-3.0, PyPI says GPLv3; the stricter reading applies, which matters for any app that links it).
- **Custom community terms.** Gemma 3n (Gemma Terms of Use), `diarizationlm-8b-fisher-v2` (Llama 3 Community License).
- **Proprietary SDKs and Beta terms.** Picovoice (Leopard, Cheetah, Cobra, Falcon), Krisp Voice SDK, ML Kit GenAI Speech Recognition (additional terms, Beta, no SLA).
- **Preview cloud terms, not a licence.** Mistral Voxtral 3 (three preview records) and MAI-Transcribe-2-Streaming (Foundry preview, retirement listed as 2026-12-04). The "restricted" flag reflects preview status and data terms (§8.1, §13).
- **Never released.** `google/lstm-rnnt-400kh` is a paper system with no public artefact. It is a catalogue entry, not a candidate.

#### 4.2 NVIDIA: one vendor, six licence regimes

The licence changes by checkpoint, not by repository family or by the NeMo code licence (Apache-2.0). Read each model's card and Hub API field before adoption, and pin the commit SHA.

| Checkpoint(s) | Weights licence | Class under W16 | What it means | Source (Tier C) |
|---|---|---|---|---|
| `canary-1b` (v1) | CC BY-NC 4.0 | open-weight, not commercial | Not usable in a commercial app. The NVIDIA-hosted endpoint was retired on 2026-11-23 and the hosted page had presented the service as commercially usable, which conflicts with the HF licence. Conflict preserved | S-WS01C-099, S-WS01C-053 |
| `diar_sortformer_4spk-v1` | CC BY-NC 4.0 | open-weight, not commercial | Not usable in a commercial app | S-WS05-007 |
| `parakeet-tdt-0.6b-v3` (and v2), `canary-1b-v2`, `canary-qwen-2.5b`, `diar_streaming_sortformer_4spk-v2` | CC BY 4.0 (canary-qwen also ships a `LICENSES` file for third-party parts) | open-weight | Commercial use and redistribution allowed with attribution and the s.2(a)(5)(B) restriction (§2.2) | S-WS01C-022, S-WS02-016, S-WS02-017, S-WS09-446, S-WS08-103 |
| `nemotron-speech-streaming-en-0.6b`, `parakeet-unified-en-0.6b`, `parakeet_realtime_eou_120m-v1`, `multitalker-parakeet-streaming-0.6b-v1`, `diar_streaming_sortformer_4spk-v2.1`, `Frame_VAD_Multilingual_MarbleNet_v2.0` | NVIDIA Open Model License (2025-10-24) | open-weight | Commercial use with the licence copy and the "Licensed by NVIDIA Corporation" notice; rights end if guardrails are circumvented | S-WS13TABT09-018, S-WS09-194, S-WS08-097, S-WS02-020, S-WS05-006, S-WS06-319, S-WS09-001 |
| `nemotron-3.5-asr-streaming-0.6b`, `NVIDIA-Nemotron-3.5-Transcribe-30B-A4B`, `Nemotron-3-Diarization` | OpenMDW-1.1 | open-weight (not OSI) | Commercial use and redistribution; the 30B model also carries third-party notices and an unread base-LLM licence | S-WS13TABT09-017, S-WS13TABT09-019, S-WS13TABT09-016, S-WS09-002, S-WS09-445 |
| `audio-flamingo-3` | NVIDIA OneWay Noncommercial License | open-weight, not commercial | Research only; dataset generation also touches the Qwen Research License and OpenAI terms | S-WS11OPEN2-017, S-WS13TABT07-009 |
| `parakeet-ctc-1.1b-asr` as a NIM container or hosted model | NVIDIA Community Model License and the Speech NIM EULA | proprietary service terms | Not commercially clear through NIM. The HF weights of the open Parakeet CTC models are a different artefact (§3 and the table above) | S-WS13TABT08-009, S-WS13TABT08-010 |

Three unresolved points belong to the NVIDIA family:

1. **NIM page against NIM footer.** The NIM page for `nemotron-speech-streaming-en-0.6b` names the NVIDIA Open Model License while the page footer names OpenMDW-1.1. Both are preserved; the Hub card governs the downloaded artefact [S-WS13TABT09-018, S-WS13TABT09-021; Tier C].
2. **Sortformer Core ML conversion (WS08 COM-F07, open).** `FluidInference/diar-streaming-sortformer-coreml` is tagged CC BY 4.0 while citing base model v2.1, whose own licence is the NVIDIA Open Model License. A converted artefact inherits the base licence; the tag may be wrong. Not resolved here [S-WS08-099, S-WS05-006; Tier C].
3. **Licence drift between versions.** v1 is CC BY-NC, v2 is CC BY and v2.1 is the NVIDIA Open Model License; Nemotron 3 moved to OpenMDW-1.1. A model upgrade is a licence review, not a version bump.

#### 4.3 Licences that moved or are inconsistent inside one repository

| Repository | What was seen | Consequence | Source (Tier C) |
|---|---|---|---|
| `soundsgoodai/Zipformer-*-XL-290M` (two repos) | Card declared Apache-2.0 from 2026-05-12; changed to CC BY-NC 4.0 on 2026-07-10 | A copy taken before 2026-07-10 was licensed Apache-2.0 at the time; whether that grant survives is a counsel question. Do not rely on the earlier tag | S-WS11OPEN4-019, S-WS11OPEN4-020, S-WS13TABT37-003 |
| `edge0/Audio8-ASR-0.1B` | Commit 2026-07-15 "Replace license text with CC BY-NC 4.0" | The prior licence text is not recorded here. Treat as non-commercial | S-WS11OPEN2-035, S-WS13TABT17-011 |
| `moonshine-ai/moonshine`, `-streaming` | MIT tag on a repo that also holds Community-licensed non-English files and `ten-vad.onnx` (C-14) | A single licence tag describes only part of the repo. Mirror by explicit file list | S-WS08-091, S-WS09-003, S-WS09-418 |
| Gemma 4 | Plain Apache-2.0 on the licence page read 2026-12-13, while Gemma 3n stays under the Gemma Terms (C-08 resolved) | Do not carry the Gemma 3n restriction over to Gemma 4 | S-WS09-423, S-WS09-144 |
| `banafo/kroko-asr` | The card says CC BY-SA for community models; `LICENSE` file is empty | Treat as unestablished until Banafo confirms | S-WS02-065 |
| Whisper family | Some checkpoint repos record no licence on the base record | The openness label stays ambiguous for `openai/whisper` (§2.1) | S-WS09-030 |

The two licence changes dated 2026 were seen in repository history, not announced by the vendor. The research was a single reading on 2026-12-12 to 2026-12-14, so the number of repositories that changed after that date, or changed before without a trace, is unknown.

#### 4.4 Practicalities of the common permissive and attribution licences

- **CC BY 4.0 (most NVIDIA Parakeet and Canary weights, WeSpeaker checkpoints, Phonon-2, TheWhisper).** Credit the creator, link the licence and indicate changes (s.3(a)). Section 2(a)(5)(B) bars adding terms or "effective technological measures" that restrict what recipients may do with the licensed material. Whether an encrypted or DRM-wrapped model file, or an end-user agreement that restricts extraction of bundled weights, breaches this is a **counsel question**, not an answer this programme can give [S-WS09-020, S-WS02-110; Tier C].
- **Apache-2.0 and MIT.** Ship the licence and NOTICE files; patent-termination applies to Apache-2.0 [S-WS09-030; Tier C].
- **NVIDIA Open Model License.** Ship the agreement and the notice string; do not circumvent guardrails; the licence is revocable and governed by Delaware law [S-WS09-001; Tier C].
- **FlexML runtime and AMD `.rai` caches (WS08 COM-F17, open).** whisper.cpp's optional VitisAI path needs AMD XRT, a FlexML runtime binary of unstated licence and AMD `.rai` caches; the fork is MIT but states no licence for those binaries and the dependency release shows no licence text. Their redistribution terms are unverified: treat them as user-installed, not bundled [S-WS08-088, S-WS09-060; Tier C]. Qualcomm QAIRT runtime terms are also unread, and FluidAudio's model list mixes weight licences (its Bark 3.0 entry is recorded as CC BY-NC 4.0) [S-WS08-070, S-WS08-079; Tier C].

### 5. Gated repositories

A gate means that an automated download (first-run fetch, CI, a user's device) needs a Hugging Face token from an account that accepted the terms. Gating does not change the licence class (§2.1).

| Repository | Gate | Weights licence | WS09 verdict | Source (Tier C) |
|---|---|---|---|---|
| `ai4bharat/indic-conformer-600m-multilingual` | auto click-through | MIT (HF tag) | Cleared-with-conditions | S-WS09-101 |
| `ai4bharat/indicconformer` | auto | CC BY 4.0 | Cleared-with-conditions | S-WS09-102 |
| `ai4bharat/indic-seamless` | auto | CC BY-NC 4.0 | Not permitted | S-WS09-228 |
| `google/gemma-3n-e4b-it` | manual or click-through | Gemma Terms of Use | Restricted | S-WS09-144 |
| `google/medasr` | auto | HAI-DEF Terms (2024-11-15) | Restricted | S-WS09-147 |
| `coherelabs/cohere-transcribe-03-2026` | auto | Apache-2.0 | Cleared-with-conditions | S-WS09-112 |
| `pyannote/segmentation-3.0` | auto; HF contact-info click-through | MIT | Cleared-with-conditions | S-WS09-204 |
| `pyannote/speaker-diarization-3.1` | auto | MIT (pipeline config) | Cleared-with-conditions | S-WS09-205 |
| `pyannote/speaker-diarization-community-1` | auto; shares HF account information and consents to pyannote marketing email | CC BY 4.0 | Cleared-with-conditions | S-WS09-206, S-WS09-024 |
| `pyannote/brouhaha` | auto | OpenRAIL | Restricted | S-WS09-203 |
| `revai/reverb-asr`, `reverb-diarization-v1`, `reverb-diarization-v2` | auto; shares HF account information; the `LICENSE` file sits behind the gate | Rev Model Non-Production License (read 2026-12-14; WS09 had left these Unknown) | Not for production | S-WS09-235, S-WS09-236, S-WS09-237, S-WS05-086 |

For contrast, the three Nemotron 3 / 3.5 repositories under OpenMDW-1.1 report `gated=false` in the Hub API (read 2026-12-14), so they download without a token [S-WS13TABT09-017, S-WS13TABT09-016, S-WS13TABT09-019; Tier C].

What gating means in practice:

- `huggingface_hub` sends the logged-in token implicitly unless `HF_HUB_DISABLE_IMPLICIT_TOKEN=1` is set, so a build machine can leak its token to hosts it did not intend [S-WS09-013; Tier B].
- Under MIT or CC BY a model obtained once may be mirrored to your own CDN with its notices. An ungated third-party mirror of pyannote segmentation-3.0 exists (`csukuangfj/sherpa-onnx-pyannote-segmentation-3-0`); its provenance is the mirror owner's, not pyannote's [S-WS09-115; Tier C]. Mirroring cannot cure a non-commercial licence.
- Marketing-email consent is part of the pyannote community-1 gate. The consent belongs to whoever owns the HF account, so use a company account and a documented process.
- The Reverb repositories keep even the licence behind the gate, so the licence cannot be checked before accepting the terms.

### 6. Dataset licences that affect evaluation and fine-tuning

Dataset terms matter in two ways: for the evaluation suite a product team would run (spec §11), and for any fine-tuning. The licence readings below are research notes from WS07, not legal advice. The "training reading" column is the programme's inference from the licence text and is not tested in any court or by counsel.

| Dataset | Licence | Internal commercial evaluation (WS07) | Training or fine-tuning reading (inference) | Source (Tier C) |
|---|---|---|---|---|
| AMI (SDM, MDM, IHM) | CC BY (version not stated on the overview; HF card says cc-by-4.0) | Yes, with attribution | Not restricted by the licence; attribution if redistributed | S-WS07-101 |
| NOTSOFAR-1 | Data CC BY 4.0, code MIT | Yes | Not restricted; attribution | S-WS07-114 |
| CHiME-6 | CC BY-SA 4.0 on OpenSLR SLR150 **and** a legacy page that describes a free non-commercial licence plus a GBP 2,000 commercial licence (C13, unresolved) | Yes under CC BY-SA, but ask the organisers | Share-alike may reach adapted material; whether trained weights count is unsettled. Confirm with the organisers | S-WS07-191, S-WS07-192, S-WS07-106 |
| DiPCo | CDLA-Permissive-1.0 | Yes | Permissive | S-WS07-193, S-WS07-111 |
| Earnings-21, Earnings-22 | CC BY-SA 4.0 | Yes | Share-alike question as above | S-WS07-131, S-WS07-133 |
| AliMeeting, AISHELL-4 | CC BY-SA 4.0 | Yes | Share-alike question | S-WS07-116, S-WS07-118 |
| EdAcc | CC BY-SA | Yes | Share-alike question | S-WS07-171 |
| LibriSpeech, Multilingual LibriSpeech, FLEURS | CC BY 4.0 | Yes | Not restricted; attribution | S-WS07-140, S-WS07-148, S-WS07-147 |
| Svarah, IndicVoices, Kathbath | CC BY 4.0, gated (Kathbath packaging CC0) | Yes | Not restricted; gate terms apply | S-WS07-179, S-WS07-182, S-WS07-183 |
| Common Voice | CC0 via the Mozilla Data Collective click-through | Yes | The click-through terms govern access | S-WS07-143, S-WS07-145 |
| VoxPopuli | Data CC0; code and models CC BY-NC 4.0 | Data yes | Models trained with it by Meta are non-commercial (and torchaudio's fr/de/es/it aligners, §3) | S-WS07-150 |
| GigaSpeech, GigaSpeech 2 | Non-commercial under the gated terms, **despite an `apache-2.0` metadata tag** (C3) | No | No | S-WS07-136, S-WS07-137, S-WS07-138 |
| TED-LIUM 3 | CC BY-NC-ND 3.0 | No | No | S-WS07-152 |
| SPGISpeech | Kensho terms: academic research and internal use only | Ask Kensho | No | S-WS07-134 |
| CORAAL | CC BY-NC-SA 4.0 (other licensing options offered) | No (ask ORAAL) | No | S-WS07-173 |
| AfriSpeech-200 | CC BY-NC-SA 4.0, gated | No | No | S-WS07-176 |
| TalkBank (CALLHOME multilingual, Bangor Miami) | TalkBank Ground Rules: CC BY-NC-SA 4.0 unless stated; companies may get access for algorithm development, the data may not be included in models | Ask TalkBank; upload to a cloud API only with zero retention | No | S-WS07-214 |
| AppTek Call-Center Dialogues | CC BY-SA 4.0; "intended exclusively for evaluation and analysis" | Yes | No: evaluation only | S-WS07-213 |
| CS-Dialogue, CS-FLEURS, AfriSwitch | CC BY-NC-SA 4.0, CC BY-NC 4.0, CC BY-NC-SA 4.0 | No | No | S-WS07-002, S-WS07-056, S-WS07-209 |
| MISP-Meeting | Signed non-commercial data licence agreement (PDF not read) | No | No | S-WS07-215 |
| MSDWild | Research-only licence agreement | No | No | S-WS07-169 |
| LDC corpora (Switchboard/Fisher, CALLHOME English, DIHARD, SEAME, Mixer 6) | Paid LDC agreements; terms not verified | Per LDC licence | Per LDC licence | S-WS07-123 |

Consequences, marked as inference:

- **Models trained on restricted data may carry restrictions on the weights.** DiariZen states this directly: its weights are CC BY-NC "to ensure compliance with the most restrictive training datasets" (RAMC, MSDWild, DIHARD-3) [S-WS09-023; Tier C]. Whether the same logic applies to OWSM v4 (CC BY 4.0 weights, public-corpus training data that includes licences of its own) is an **open legal question**; the data list was not audited [S-WS09-120, S-WS09-121, S-WS11OPEN3-005; Tier C].
- **Phonon-2 declares CC BY 4.0 weights and a NOTICE that lists CHiME-6 (CC BY-SA 4.0) among its training audio.** The vendor made its own judgement; this programme did not test it [S-WS13TABT40-012; Tier C].
- **Evaluation does not need the training right.** An internal accuracy measurement on a CC BY-SA or CC BY dataset is routine; sending a TalkBank or other restricted recording to a cloud API is not (zero retention only).
- **Fine-tuning on a customer's meetings is a different question.** The corpora above say nothing about customer data; that needs the customer's consent and the cloud or local terms in §8 and §9.

### 7. Licence and privacy status of the ranked models

The tables in this section **reproduce** the ranks from `data/scoring/results.json` (the same boards the leaderboards section prints) and add the licence and privacy checklist items for each ranked model. Ranks are not recomputed here. None of the licence or privacy columns comes from Artificial Analysis. The checklist values are the readings in the `integration-local`, `integration-cloud` and `integration-diarization` side tables (read 2026-12-14). A "yes" means a published page or file said so on that date; no behaviour was tested. Counts of each checklist item are in §8 and §9.

#### 7.1 Local board B, top 10 (overall-production-local)

| Rank | Model | Weights licence (as read) | Class | Commercial use clear | Redistribution | Ungated download | Offline (documented) | No default telemetry | Primary URL |
|---|---|---|---|---|---|---|---|---|---|
| 1 | `moonshine-ai/moonshine-base` | MIT (English Base); the repo also holds Community-licensed non-English files | open-source | yes | yes | yes | yes | yes | https://huggingface.co/moonshine-ai/moonshine-base |
| 2 | `fermionresearch/phonon-2` | CC BY 4.0 weights; Apache-2.0 code; wheel also carries Fermion Community Licence engine libraries | open-weight | yes | yes | yes | yes | yes | https://huggingface.co/FermionResearch/Phonon-2 |
| 3 | `thestageai/thewhisper-large-v3-turbo` | CC BY 4.0 checkpoint; TheStage SDK and engines under separate terms | open-weight | yes | yes | yes | yes | yes | https://huggingface.co/TheStageAI/thewhisper-large-v3-turbo |
| 4 | `ibm-granite/granite-speech-5.0-470m-turboctc` | Apache-2.0 | open-source | yes | yes | yes | yes | yes | https://huggingface.co/ibm-granite/granite-speech-5.0-470m-turboctc |
| 5 | `moonshine-ai/moonshine-tiny` | MIT (English Tiny) | open-source | yes | yes | yes | yes | yes | https://huggingface.co/moonshine-ai/moonshine-tiny |
| 6 | `openai/whisper-small` | MIT (README) or Apache-2.0 (HF tag) | open-source | yes | yes | yes | yes | yes | https://huggingface.co/openai/whisper-small |
| 7 | `openai/whisper-medium` | MIT (README) or Apache-2.0 (HF tag) | open-source | yes | yes | yes | yes | yes | https://huggingface.co/openai/whisper-medium |
| 8 | `moondream/parakeet-ultra` | CC BY 4.0 weights; vendor runtime (Photon/Kestrel) declares no licence | open-weight | no | yes | yes | yes | no | https://huggingface.co/moondream/parakeet-ultra |
| 9 | `openai/whisper-tiny` | MIT (README) or Apache-2.0 (HF tag) | open-source | yes | yes | yes | yes | yes | https://huggingface.co/openai/whisper-tiny |
| 10 | `nvidia/parakeet-tdt-0.6b-v3` | CC BY 4.0 | open-weight | yes | yes | yes | yes | yes | https://huggingface.co/nvidia/parakeet-tdt-0.6b-v3 |

- **Moonshine Base** is "open-source" for the English file only; the same repository holds Community-licensed non-English files (§3). Whether the ONNX Runtime build that Moonshine bundles carries the Microsoft telemetry described in §9.1 depends on the version it vendors; no traffic was captured, so the "no default telemetry" cell is a documentation reading.
- **Phonon-2 and TheWhisper** are "clear" for the checkpoint path. Their vendor engine libraries and SDKs sit under separate terms (§3).
- **`moondream/parakeet-ultra`** is the one local top-10 model marked "no" on commercial clarity and on default telemetry: its Photon/Kestrel runtime declares no licence for the `kestrel-kernels` dependency and sends telemetry about every 60 seconds to `api.moondream.ai` with no opt-out documented [S-WS13TABT26-014, S-WS13TABT26-017; Tier C].
- **Whisper tiny, small and medium** carry MIT in the README and Apache-2.0 in the Hub tag; both are permissive, so the verdict is the same.
- **Parakeet-tdt-0.6b-v3** is CC BY 4.0: commercial use with attribution, class open-weight (§4.2).

#### 7.2 Local real-time board, 7 ranked

| Rank | Model | Weights licence (as read) | Class | Commercial use clear | Redistribution | Ungated download | Offline (documented) | No default telemetry | Primary URL |
|---|---|---|---|---|---|---|---|---|---|
| 1 | `nvidia/nemotron-3.5-asr-streaming-0.6b` | OpenMDW-1.1 | open-weight | yes | yes | yes | yes | yes | https://huggingface.co/nvidia/nemotron-3.5-asr-streaming-0.6b |
| 2 | `moonshine-ai/moonshine-streaming-medium` | MIT | open-source | yes | yes | yes | yes | yes | https://huggingface.co/moonshine-ai/moonshine-streaming-medium |
| 3 | `moonshine-ai/moonshine-streaming-small` | MIT | open-source | yes | yes | yes | yes | yes | https://huggingface.co/moonshine-ai/moonshine-streaming-small |
| 4 | `moonshine-ai/moonshine-streaming-tiny` | MIT | open-source | yes | yes | yes | yes | yes | https://huggingface.co/moonshine-ai/moonshine-streaming-tiny |
| 5 | `openai/whisper-tiny` | MIT (README) or Apache-2.0 (HF tag) | open-source | yes | yes | yes | yes | yes | https://huggingface.co/openai/whisper-tiny |
| 6 | `openai/whisper-base` | MIT (README) or Apache-2.0 (HF tag) | open-source | yes | yes | yes | yes | yes | https://huggingface.co/openai/whisper-base |
| 7 | `alphacephei/vosk-model-en-us` | Apache-2.0 (this model; other Vosk models are AGPL, LGPL or NC) | open-source | yes | yes | yes | yes | yes | https://alphacephei.com/vosk/models/vosk-model-en-us-0.22.zip |

The seven ranked models are the only local streaming models with enough scored evidence. The Nemotron 3.5 ASR streaming model is OpenMDW-1.1 (not OSI), the Moonshine streaming models bundle `ten-vad.onnx` under the TEN VAD licence (exclude it when mirroring, §3), and the Whisper and Vosk entries are permissive.

#### 7.3 Diarization board, top 12

| Rank | Model | Weights licence (as read) | Class | Commercial use clear | Ungated download | Offline (documented) | No default telemetry | Primary URL |
|---|---|---|---|---|---|---|---|---|
| 1 | `nvidia/nemotron-3-diarization` | OpenMDW-1.1 | open-weight | yes | yes | yes | yes | https://huggingface.co/nvidia/Nemotron-3-Diarization |
| 2 | `nvidia/diar_streaming_sortformer_4spk-v2` | CC BY 4.0 | open-weight | yes | yes | yes | yes | https://huggingface.co/nvidia/diar_streaming_sortformer_4spk-v2 |
| 3 | `nvidia/nvidia-nemotron-3.5-transcribe-30b-a4b` | OpenMDW-1.1 (third-party notices; base-model licence unread) | open-weight | yes | yes | yes | yes | https://huggingface.co/nvidia/NVIDIA-Nemotron-3.5-Transcribe-30B-A4B |
| 4 | `pyannoteai/precision-2` | Proprietary service (pyannoteAI Terms) | proprietary | no | no | no | no | https://www.pyannote.ai/terms-of-use |
| 5 | `pyannoteai/precision-3` | Proprietary service (pyannoteAI Terms) | proprietary | no | no | no | no | https://www.pyannote.ai/terms-of-use |
| 6 | `nvidia/diar_streaming_sortformer_4spk-v2.1` | NVIDIA Open Model License | open-weight | yes | yes | yes | yes | https://huggingface.co/nvidia/diar_streaming_sortformer_4spk-v2.1 |
| 7 | `but-fit/diarizen-wavlm-large-s80-md` | CC BY-NC 4.0 weights; MIT code | open-weight | no | yes | yes | yes | https://huggingface.co/BUT-FIT/diarizen-wavlm-large-s80-md |
| 8 | `pyannote/speaker-diarization-community-1` | CC BY 4.0 (gated); MIT code | open-weight | yes | no | yes | yes | https://huggingface.co/pyannote/speaker-diarization-community-1 |
| 9 | `assemblyai/assemblyai-stt-3-7` | Proprietary service (AssemblyAI ToS) | proprietary | yes | n/a | no | n/a | https://www.assemblyai.com/legal/terms-of-service |
| 10 | `nvidia/diar_sortformer_4spk-v1` | CC BY-NC 4.0 | open-weight | no | yes | yes | yes | https://huggingface.co/nvidia/diar_sortformer_4spk-v1 |
| 11 | `picovoice/falcon` | Proprietary SDK (Picovoice Terms, AccessKey) | proprietary | no | no | no | no | https://picovoice.ai/docs/terms-of-use/ |
| 12 | `but-fit/diarizen-wavlm-large-s80-md-v2` | CC BY-NC 4.0 weights; MIT code | open-weight | no | yes | yes | yes | https://huggingface.co/BUT-FIT/diarizen-wavlm-large-s80-md-v2 |

- The board mixes **cloud services, research checkpoints and local models**. Cloud rows are scored on the service terms, not on a weights licence.
- **W26 is not applied.** AssemblyAI's "commercial use clear" is "yes" while pyannoteAI Precision is "no", yet both are services whose terms restrict competing use. The column is therefore not comparable across the cloud rows (§8.2).
- Sortformer v2 (CC BY 4.0) and v2.1 (NVIDIA OML) are both on this board; Sortformer v1, DiariZen and Picovoice Falcon sit in the top 12 with "no" (§4.1). A high rank on this board is a measurement result, not a licence clearance.
- **Untested combinations.** The board ranks single systems. Any pairing of an ASR model with a diarization model (for example Parakeet with Sortformer) is a **proposed architecture**: no pairing was run, and the licence of each part must hold on its own.

#### 7.4 Cloud boards: top 10 of cloud-batch, cloud-realtime and overall-production

The table is the union of the three top-10 lists (20 models). "Boards" gives each rank. **Artificial Analysis rows underlie some cloud-board inputs and are internal-use only (§12); the privacy columns here do not come from AA.** The no-AA variant (`results-noaa.json`) is the basis for any shareable preset.

| Boards (rank) | Model | Zero-retention option | No training by default | Region choice | Attestations stated | BYOK feasible | Primary URL (training row) |
|---|---|---|---|---|---|---|---|
| A #1 | `microsoft/mai-transcribe-2.5` | yes | unknown | yes | unknown | yes | https://learn.microsoft.com/en-us/azure/foundry/responsible-ai/speech-service/speech-to-text/data-privacy-security |
| A #2, OP #1 | `assemblyai/assemblyai-stt-3-7` | no | no | yes | yes | yes | https://www.assemblyai.com/docs/data-retention-and-model-training |
| A #3, OP #2 | `elevenlabs/scribe_v2` | yes | no | yes | yes | yes | https://elevenlabs.io/terms-of-use |
| A #4, OP #3 | `elevenlabs/scribe_v3` | yes | no | yes | yes | yes | https://elevenlabs.io/terms-of-use |
| A #5, OP #4 | `microsoft/mai-transcribe-2` | yes | unknown | yes | unknown | yes | https://learn.microsoft.com/en-us/azure/foundry/responsible-ai/speech-service/speech-to-text/data-privacy-security |
| A #6, OP #10 | `zoom/zoom-scribe-en-pro-v2.1` | unknown | yes | unknown | yes | unknown | https://zoom.us/terms |
| A #7, OP #7 | `google/gemini-transcribe-1` | yes | yes | yes | yes | yes | https://aistudio.google.com/docs/models/gemini-transcribe-1 |
| A #8 | `assemblyai/universal-3-5-pro` | no | no | yes | yes | yes | https://www.assemblyai.com/docs/data-retention-and-model-training |
| A #9 | `ibm-granite/granite-speech-3.3-8b` | no | yes | no | unknown | unknown | https://replicate.com/terms |
| A #10 | `nvidia/nvidia-nemotron-3.5-transcribe-30b-a4b` | unknown | unknown | unknown | unknown | yes | https://huggingface.co/docs/inference-providers/security |
| C1 #1 | `aircaps/aircaps-live-1` | yes | no | no | unknown | yes | https://aircaps.ai/docs/data-privacy |
| C1 #2, OP #6 | `zoom/zoom-scribe-en-pro` | unknown | yes | unknown | yes | unknown | https://zoom.us/terms |
| C1 #3, OP #8 | `meta/muse-voice-transcribe-1.0` | yes | yes | unknown | unknown | yes | https://dev.meta.ai/docs/pricing-rate-limits |
| C1 #4 | `reson8/rumble-2` | yes | yes | yes | yes | unknown | https://docs.reson8.dev/security-compliance/ |
| C1 #5 | `soniox/stt-rt-v5` | yes | yes | yes | yes | yes | https://docs.soniox.com/security-and-privacy |
| C1 #6, OP #5 | `assemblyai/assemblyai-stt-3-7-realtime-agent` | yes | no | yes | yes | yes | https://www.assemblyai.com/docs/data-retention-and-model-training |
| C1 #7 | `zoom/zoom-scribe-en` | unknown | yes | unknown | yes | unknown | https://zoom.us/terms |
| C1 #8 | `assemblyai/universal-3-6-pro` | yes | no | yes | yes | yes | https://www.assemblyai.com/docs/data-retention-and-model-training |
| C1 #9, OP #9 | `google/gemini-transcribe-live-1` | yes | yes | yes | yes | yes | https://aistudio.google.com/docs/models/gemini-transcribe-live-1 |
| C1 #10 | `zoom/zoom-scribe-multilingual` | unknown | yes | unknown | yes | unknown | https://zoom.us/terms |

- **A "yes" for zero retention is route- or plan-specific.** Gemini: only through the Google Cloud Gemini platform route. ElevenLabs: Enterprise only. OpenAI: after approval. Mistral: on request, pay-as-you-go, not for batch or files. Meta: qualified teams. Read §8.1 before relying on a "yes".
- **"No training by default" is "no" for AssemblyAI (US endpoint) and ElevenLabs** at the top of these boards. Both offer opt-outs; neither default protects meeting content.
- **Soniox `stt-rt-v5`** ranks on the real-time board but is deprecated, with removal on 2026-12-15 and automatic routing to v6. Any later measurement under that id is a v6 measurement (§13).
- **Microsoft's two MAI-Transcribe rows** have "unknown" for training and attestations because the Azure pages cited do not state them; the DPA page returned 403 and was not re-verified.

### 8. Cloud terms of service

#### 8.1 Data policies by vendor and route

Checklist totals across the 156 cloud models with a row: no-training-by-default 82 yes / 37 no / 37 unknown; zero-retention option 84 yes / 34 no / 38 unknown; region choice 81 yes / 31 no / 44 unknown; vendor-stated attestations 113 yes / 3 no / 40 unknown; BYOK feasible 124 yes / 1 no / 31 unknown. "Unknown" is recorded where no page stated the point. The rows below summarise the vendors that appear in the ranked tables or that a meeting-notes app is most likely to route to. Sub-processor lists, BAA terms and SOC/ISO reports were mostly not collected.

| Vendor and route | Training on your content, by default | Retention and no-retention route | Residency | Attestations (as stated) | Sources (Tier C) |
|---|---|---|---|---|---|
| OpenAI API | Not used unless you opt in (since 2023-03-01) | `/v1/audio/transcriptions`: no abuse-monitoring retention. `/v1/realtime`: 30 days. ZDR by prior approval | Audio endpoints can store and process in the US or Europe (EEA and Switzerland) for eligible organisations; 10% uplift for models released from 2026-03-05 | SOC 2 Type 2; ISO 27001:2022 and 27017, 27018, 27701; DPA; BAA on request | S-WS09-300, S-WS09-301, S-WS09-439, S-WS01A-009 |
| Gemini API (AI Studio) | **Unpaid tier: used to improve products, human reviewers may read it.** Paid tier: not used | Paid: logged for a limited period; Files API persists until deleted. Guaranteed ZDR only on the Google Cloud Gemini platform route | Not stated for the API | Not read | S-WS09-303, S-WS09-307 |
| Google Cloud Speech-to-Text | No logging by default; logging is opt-in for a discount | Default is no logging | Regional locations (for example us-central1, europe-west4, asia-southeast1) | ISO 27001, 27017, 27018; SOC 1, 2, 3; HIPAA BAA | S-WS09-326, S-WS09-327, S-WS01A-104 |
| Azure Speech and MAI-Transcribe | No statement on the cited page (unknown) | Real-time and fast transcription: no data at rest. Batch: output in customer or Microsoft storage; delete API or `timeToLive` | Processing stays in the resource's region or data zone | SOC and ISO lists not read; DPA page returned 403 | S-WS09-322, S-WS01A-024 |
| AWS Transcribe | **May store and use voice inputs to improve AWS services unless an AWS Organizations AI-services opt-out policy is set** (the opt-out deletes stored copies) | Delete APIs for job data | Improvement copies may be stored in another Region | Not read | S-WS09-324, S-WS09-325 |
| AssemblyAI | **US endpoint trains by default.** Opt out on a paid plan (Data Controls), with a signed BAA, or by using the EU endpoint | ZDR only for streaming, sync and dictation. Async: uploads kept until the TTL (24 to 48 h, minimum 1 h), transcripts 30 days | US and EU endpoints | SOC 2; BAA self-serve on a paid plan | S-WS09-308, S-WS09-310, S-WS11CLOUD5A-011, S-WS11CLOUD5A-012 |
| ElevenLabs (Scribe) | **On by default** (Terms of Use 4(d)); the opt-out is not retroactive | History kept by default. Zero Retention Mode is Enterprise only (`enable_logging=false`) | Enterprise only (EU, India, Singapore) | Stated on the Terms and security pages | S-WS01A-106, S-WS01A-107, S-WS09-313, S-WS13TABT18-020 |
| Zoom (Scribe) | Terms of Service s10.2: no training unless authorised | Retention and residency not documented | Not documented | SOC 2 Type II | S-WS13TABT41-033, S-WS13TABT41-036 |
| Meta (Muse) | Standard mode not used for training | ZDR for qualified teams | Supported-countries list only | Not found | S-WS01A-084, S-WS11CLOUD4-008 (legal pages returned HTTP 503 from the research network: not re-verified) |
| Soniox | Never used to improve models | Real-time: nothing stored. Async: deleted after 30 days | Per-project region (US, EU, Japan, India) | SOC 2 Type 2, ISO 27001:2022, GDPR, HIPAA | S-WS09-316, S-WS09-442, S-WS13TABT17-001 |
| Speechmatics | Opt-in, off by default (pricing page; supersedes the WS09 "unknown") | Real-time: not stored. Batch SaaS: 7 days, deletable earlier | EU1, US1, AU1 | ISO 27001:2022, SOC 2 Type II, HIPAA | S-WS01B-002, S-WS09-311, S-WS09-440, S-WS09-441 |
| Reson8 | Not used (zero retention by default) | Zero retention by default | Hosted in the Netherlands | ISO 27001; no SOC 2 or BAA stated | S-WS11CLOUD4-023, S-WS11CLOUD4-013 |
| AirCaps | **On by default** (Free and Paid); paid accounts can opt out, which also makes streaming zero-retention | Zero retention only after opting out | US only | None found | S-WS12ORPHB-004 |
| Rime | No training unless opt-in | STT retention not stated | Not stated | SOC 2 Type II and HIPAA (company level) | S-WS13TABT38-006, S-WS12ORPHA-026 |
| Cartesia | **On by default**; opting out affects future use only | ZDR is Enterprise only | Not stated | Not stated | S-WS13TABT18-008, S-WS13TABT18-013, S-WS13TABT18-014 |
| Gladia | **Training on by default for Free and Self-serve plans** (opt-out in Settings > Data retention); Pro is opted out by default. The security notice (2026-11-04) says only Free is used, which conflicts; the stricter pricing statement is used | Audio 30 days, transcripts 90 days; ZDR by agreement | Sub-processors at the vendor trust page | ISO 27001 status differs between pages | S-WS09-317, S-WS01B-022, S-WS01B-177 |
| Rev.ai | **Rev Terms (2026-10-14): speech-to-text Customer Content may be used for continuous training of Rev's ASR models** (generative-AI training excluded); no opt-out found. The security page's "never train external AI models" says nothing about Rev's own models | Streaming ZDR with `delete_after_seconds=0` | Not stated | SOC 2 Type II; HIPAA (enterprise) | S-WS09-318, S-WS11CLOUD8-007, S-WS13TABT19-030 |
| Alibaba Model Studio | "Will never use your data for model training" | Data stored for up to 30 days; ZDR only for `qwen-audio-asr-flash` 3.1 and later | Per region | SOC 2 stated | S-WS09-329, S-WS01B-164, S-WS13TABT01-001 |
| Mistral (Voxtral API) | Default **unknown** (C-11). **Voxtral 3 Public Preview has no opt-out and no ZDR, and preview data may be used for training** | ZDR on request, pay-as-you-go only, stateless calls (not `/v1/files` or batch) | Not read | Not read; legal pages returned HTTP 503 | S-WS09-320, S-WS09-443, S-WS09-444, S-WS01B-159, S-WS01B-160, S-WS01B-161 |
| Groq (hosted Whisper) | Not retained by default | May log up to 30 days; self-serve ZDR | GCP, United States | Not read | S-WS01C-003 |
| Replicate (route for open models such as Granite) | Not stated | Predictions auto-removed after 1 hour | US-only subprocessors | No compliance page found | S-WS01C-082, S-WS01C-124 |
| pyannoteAI (Precision, community-1-cloud) | **Never used** (Terms s16; policy statement) | Audio URLs: no copy. Media API uploads: deleted within 48 h. Job outputs: 24 h. Policy keeps job input data for 18 months after contract end (audio coverage unclear) | Core services in the EEA; choose the "EU" region to keep processing in the EEA | Trust Center referenced, not checked | S-WS09-426, S-WS09-427, S-WS09-428 |
| AmiVoice (Advanced Media) | **Default is data provision** (Terms Art. 7); no-log endpoints are billed higher | Sync and WebSocket no-log: memory only. Async: result kept 7 days | Japan only | ISO 27001, PrivacyMark | S-WS13TABT16-007, S-WS01B-174 |

Reading the table:

- **Consumer-looking defaults appear in business-grade services.** AssemblyAI (US endpoint), ElevenLabs, Cartesia, Gladia, AirCaps and AmiVoice default to a training or improvement licence on customer content; AWS Transcribe may store inputs unless an organisation-level policy is set. For meeting audio, the product default should be the vendor's no-training or zero-retention route, with a check at connection time.
- **"No training" is not "no retention".** Soniox, OpenAI and pyannoteAI differ in how long inputs and outputs survive. A "delete meeting" feature must call each provider's delete API where one exists (§9.4).
- **Lifecycle risk sits in the same table.** Mistral's Voxtral 3 is a public preview with no ZDR; Alibaba's `qwen3-asr-flash` goes offline on 2027-03-01 (§13).

#### 8.2 Competing-use and "internal business purposes" clauses

Several cloud terms limit who may use the service and for what. A meeting-notes product that returns transcripts to paying users can be inside or outside these clauses depending on the wording. **Decision W26** set a convention (a narrow clause on building a competing model or product: "yes"; a field-of-use clause that could reach a meeting-notes app: "no") but it was **not applied uniformly** and is queued for counsel. The table shows what the scoring tables recorded and the clause as read on 2026-12-14. It is not legal advice.

| Service (model id) | Scored | Clause and reading (2026-12-14, not legal advice) | Evidence ids | Primary URL |
|---|---|---|---|---|
| `alibaba/fun-asr` | no | Model Studio product terms 4.48.1(d)(v) forbid reselling the service and using it or its Output 'to train or develop products or services that compete with Alibaba Cloud and/or its affiliates' products and services'. This is a field-of-use clause; counsel should review it for a meeting-notes product. Unlike narrower competitor clauses scored yes elsewhere (no use of Output to build competing AI models, or no competing transcription product), this one covers products and services of any Alibaba Cloud affiliate, so a meeting-notes app may fall under it. | S-WS13TABT01-003 | https://www.alibabacloud.com/help/en/legal/latest/alibaba-cloud-international-website-product-terms-of-service-v-3-8-0 |
| `tencent/16k_zh_large` | no | Tencent Cloud ToS 7(c) (updated 2025-12-04, read live 2026-12-14) forbids using the Services '(iii) ... as benchmarking or in any manner that is competitive with the Services' and '(iv)' reselling or distributing them separate from an integrated Application. The benchmarking and competitive-use ban is a field-of-use clause, so not clear; counsel should review it for a meeting-notes product. Not legal advice. | S-WS13TABT30-024 | https://www.tencentcloud.com/document/product/301/9248 |
| `smallest/pulse` | no | ToS (re-read 2026-12-14), 'Your Content, Input and Output' (b): 'You may not sell or share the Output with any third parties for commercial benefit or purposes.' A meeting-notes app that returns transcripts to paying users would share Output for commercial benefit, so commercial use for this product is not clear without counsel review or an Enterprise agreement that overrides it. Not legal advice. | S-WS13TABT31-004 | https://smallest.ai/terms-of-service |
| `soniox/stt-async-v6` | no | ToS (last updated 2026-06-29, read 2026-12-14) s3 grants use 'for your internal business or development purposes' and allows outputs 'in your own applications, products, and workflows', but s3, s6 and s7 forbid using the Services or outputs to 'develop any model, AI system, speech system ... or competing product or service'; the s7 carve-out for outputs used inside your own end-user applications applies only 'provided such use does not otherwise violate the competitive ... restrictions'. | S-WS13TABT17-001, S-WS13TABT17-002 | https://soniox.com/policies/terms-of-service |
| `zoom/zoom-scribe-en` | no | The Zoom API License and Terms of Use (linked as 'API Terms of Use' from zoom.ai; last updated 2021-04-27; 'Zoom APIs' means any API Zoom makes available) license use 'to develop, test, and support your Application, and allow customers of Zoom's services or software to use your integration', and forbid using the APIs to '(i) create ... any material, software, or content that is intended for any use other than use with Zoom's services or software; (ii) recreate the features or functionality of Zoom's services or software', and for benchmarking 'or competi... | S-WS11CLOUD3A-009, S-WS13TABT16-003 | https://explore.zoom.us/docs/en-us/zoom_api_license_and_tou.html |
| `elevenlabs/scribe_v3` | no | Terms of Use (Last Updated 2026-10-09) 1(c): Free users are non-commercial only, and paid-plan users 'may use the Services for commercial purposes'. Embedding the service in a product for end users falls under the OEM Terms (Last Updated 2025-02-28, read live 2026-12-14). They expressly prohibit Free, Starter, Creator and Pro plans from making the Services available. | S-WS01A-106, S-WS13TABT18-021 | https://elevenlabs.io/terms-of-use |
| `modulate/velma-2-stt-batch-english-vfast` | no | Velma Terms (2026-10-16, read 2026-12-14): the licence is 'solely for your internal business purposes' and 'does not permit you to resell, redistribute, or sublicense the Platform or its outputs to third parties without Modulate's prior written consent'; Modulate owns the outputs. Passing transcripts to an app's end users needs written consent. Not legal advice. | S-WS13TABT27-012 | https://www.modulate.ai/velma-terms |
| `pyannoteai/live-1` | no | Not clear: pyannoteAI General Terms (re-read live 2026-12-14, last updated 2026-10-22) s9.1 grant a 'personal, limited and non-exclusive License' and bar 'any form of commercial exploitation of its personal account on the Solution with third parties', transfer or sub-licensing, resale of the Services and communicating the Solution to third parties. The docs market meeting assistants and contact-centre products, but the Terms do not expressly allow powering a customer's product for its end users; WS09 verdict Restricted. Not legal advice. | S-WS09-426 | https://www.pyannote.ai/terms-of-use |
| `bytedance/doubao-asr` | no | Generative-model service terms (re-read 2026-12-14). 3.3: a non-exclusive, non-transferable, revocable licence 'only in mainland China'. 3.7: the service and tools may not be used in products, apps or websites without Volcengine's written (including email) authorisation. 3.14: serving users requires an ICP-filed domain. Commercial use outside mainland China, or without written authorisation, is not clear. Not legal advice. | S-WS11CLOUD7-014 | https://www.volcengine.com/docs/6561/1533787 |
| `openmoss/moss-transcribe-diarize-pro` | no | The public user agreement (effective 2026-06-18, read live 2026-12-14) covers the API platform and s2.7 grants only a personal, revocable, non-transferable, non-exclusive and non-commercial right of use; commercial use, including paid services to third parties, needs a separately signed agreement (s1.5, s2.7) whose terms are not public. Not legal advice. | S-WS13TABT37-001 | https://moss.cn/page/user-agreement |
| `openai/gpt-4o-transcribe-diarize` | yes | Cloud service under the OpenAI Services Agreement (re-read live 2026-12-14; updated 2025-12-01, effective 2026-01-01): business use by the Customer and its End Users; s4.1 Customer owns all Output and OpenAI assigns its rights in Output. Restrictions in s3.3 (e.g. (e) no use of Output to develop competing AI models, (g) no API-key transfer) do not bar commercial meeting transcription. No weights or code licence applies. | S-WS01A-011 | https://openai.com/policies/services-agreement/ |
| `speechmatics/enhanced` | yes | SaaS Terms of Service (re-read 2026-12-14) s3.1.1 license the API for 'Integration of the Software with other software and services in order to produce Integrated Products' (commercial integration allowed). Restrictions: no standalone resale outside Integrated Products (s4.4); no use 'to create, train, or improve ... a similar or competing product' (s4.3). Under these ToS the Containerised Software is for internal non-commercial evaluation only (s4.5); production on-prem needs an Enterprise agreement whose terms are not public. Not legal advice. | S-WS01B-176 | https://www.speechmatics.com/legal/terms-of-service |
| `assemblyai/assemblyai-stt-3-7` | yes | Proprietary paid API sold pay-as-you-go for production use (AI notetakers are a marketed use case); no weights or code licence applies. ToS (effective 2026-12-08) licenses use 'for the internal business purposes of Customer' and forbids building a competing product, competitive benchmarking and EU AI Act high-risk uses; flagged for counsel, not a non-commercial clause. | S-WS13TABT11-009, S-WS01A-032 | https://www.assemblyai.com/legal/terms-of-service |
| `amazon/transcribe` | yes | Commercial use under the AWS Customer Agreement and Service Terms. 50.5 bars using the service to build a substantially similar competing AI service; this narrow clause does not limit a meeting-notes product. | S-WS01A-105 | https://aws.amazon.com/service-terms/ |
| `voicegain/kappa` | yes | Commercial SaaS agreement: the customer may let third parties use the services through its own Customer Solution (s3.g); restrictions are no resale or hosting for third parties beyond that, no use to build a competing product, and a benchmark-disclosure condition (s3.c, s3.d). Not legal advice. | S-WS13TABT28-021 | https://github.com/voicegain/platform/blob/043da5903d3f7b9e9b664bae99c556a5a0d5a3fb/TERMS-OF-SERVICE.md |
| `krisp/krisp-realtime-stt-humans-v1` | yes | Cloud API with no weights or code licence. Krisp Developer Terms (last updated 2026-10-16, read 2026-12-14): s4.1(b) allows using Krisp APIs 'to power the Customer Products that Customer makes available to End Users', worldwide; self-serve use is Production Use; s8.2 lets beta APIs be used in Production Use 'at Customer's sole risk'. Restrictions: no building competing speech-to-text models with the Services or Output (s5(c)), no resale or white-labelling (s5(d)). | S-WS13TABT29-016 | https://krisp.ai/api-terms-of-service/ |
| `minimax/asr-1.0` | yes | The terms allow use in your own products and projects and forbid only standalone resale or sublicensing of the service outside integrated applications, which fits a meeting-notes app. No competing-product clause was found. For counsel: in the US service region, ITAR content and HIPAA-regulated Client Data are prohibited, and MiniMax may use input and output to improve its services (see data_controls). | S-WS13TABT36-030 | https://platform.minimax.io/protocol/terms-of-service |
| `rev/reverb` | yes | Proprietary paid API sold pay-as-you-go for production use under the Rev Terms of Service; no weights or code licence applies. The Terms allow Rev to use speech-to-text Customer Content for continuous training of its ASR models (see integration-cloud no_training_default). Not legal advice. | S-WS13TABT19-030, S-WS13TABT19-022 | https://www.rev.com/legal/terms |
| `cntxt/munsit` | yes | Proprietary paid API; no weights or code licence applies. Terms Product Schedule s7.1 (re-read live 2026-12-14) permits integrating the Service into the customer's own products and providing it to end clients; limits: no resale, sublicensing or white-labelling as a standalone product without consent, and no use to develop or train competing speech-recognition products (s4.2(g)). Not legal advice. | S-WS13TABT20-011 | https://munsit.com/terms-and-conditions-munsit |
| `reson8/rumble-2` | unknown | Proprietary paid API (no weights or code licence). General Terms (read 2026-12-14): API access 'for integration into the Customer's applications and workflows' (8.1), but use 'solely for its own internal business purposes' and no third-party access or use without prior written consent (8.2), and no resale of API access without consent (11.3c). Whether a meeting app serving its own users needs consent is not clear. Not legal advice. | S-WS13TABT23-028 | https://reson8.dev/terms |
| `gladia/solaria-1` | unknown | General Terms (Gladia SAS, updated 06/12/2026, re-read 2026-12-14) license professional use of the API (non-exclusive, non-transferable, no sublicensing) and say 'The User may use the Output for its own benefit'. But s11.2 lists Output among Gladia's protected content and grants no right of 'commercial exploitation ... except as provided for in Article 11.3'. Whether output may be passed to an app's end users is not stated plainly, and the Gladia Inc. terms were not read. Not legal advice. | S-WS01B-177 | https://www.gladia.io/general-terms-of-use-gladia-sas |
| `rtzr/sommers` | unknown | The paid service is sold to businesses, but the service terms (v3) give no explicit permission for integration into products used by end users and no output-ownership clause. Art. 8(2)(9) forbids distributing or selling the service or 'permitting others to use it', and Art. 8(2)(14) forbids public mention of the relationship without approval. Counsel should review. Not legal advice. | S-WS13TABT25-011 | https://developers.rtzr.ai/terms |
| `microsoft/azure-transcribe` | unknown | Product terms not read: the catalog and pricing pages point to microsoft.com/licensing/terms, and microsoft.com/licensing returned HTTP 403 (blocked), not re-verified. |  |  |
| `mistralai/voxtral-mini-2602` | unknown | Use is governed by the Commercial Terms of Service (model licence 'Premier'); legal.mistral.ai returned HTTP 503 on 2026-12-14, so the commercial-integration clauses were not read (not re-verified (blocked)). Catalogue commercial_use 'yes' cites no clause text. | S-WS01B-160 | https://legal.mistral.ai/terms/commercial-terms-of-service |
| `meta/muse-voice-transcribe-1.0` | unknown | The Model API terms were not read: Meta's legal and help-center pages returned HTTP 503 on 2026-12-14 (not re-verified (blocked)). |  |  |
| `naver/clova-speech` | unknown | Cloud service with no weights or code licence; the NCP service terms were not read. |  |  |

- **"Scored" is the checklist value of `licence_commercial_clear`**, not a legal conclusion. "no" means "clause that could reach this product; counsel review needed", "yes" means "no such clause found in the text read", "unknown" means the terms were not read.
- Google is not scored (n/a): the Google Cloud and Gemini terms were not assessed on this item.
- **AssemblyAI's Terms (s.2.4(f)) also bar "competitive analysis or benchmarking"**, which touches the benchmarking protocol in the research spec; run no head-to-head benchmark on AssemblyAI without counsel or written permission [S-WS09-308; Tier C].

#### 8.3 Bring-your-own-key (BYOK) clauses and credentials

BYOK lowers the vendor's contractual exposure because the user is the vendor's customer, but several terms restrict how a key may be handled.

| Provider | Clause | Reading for a BYOK app (not legal advice) | Source (Tier C) |
|---|---|---|---|
| OpenAI | s.3.3(g): no "buy, sell, or transfer API keys from, to, or with a third party"; s.3.1 no sharing between users; s.2.2 Customer Applications for End Users allowed | A device-only key (never leaves the device) avoids the question. Whether storing the user's key in the app vendor's **server vault** is a transfer is a **counsel item**. Never pool keys | S-WS09-301 |
| Gemini API | Paid Services only for API clients offered in the EEA, Switzerland or the UK | Require or warn about paid-tier keys; free-tier content is visible to human reviewers | S-WS09-303 |
| AssemblyAI | s.2.1 internal business purposes; s.2.4(d) no making the Services available to third parties; s.2.4(f) no competing product or benchmarking; s.2.4(i) no training STT/TTS on outputs | BYOK fits better than one vendor key serving many users | S-WS09-308 |
| ElevenLabs | s.1(c) free plan non-commercial; s.3 no sharing credentials; s.5(b) non-transferable; OEM Terms govern bundling | Free keys cannot be used commercially. A vendor key embedded in an app falls under the OEM Terms (partly read) | S-WS09-315 |
| pyannoteAI | s.9.1 personal, limited, non-exclusive licence; no resale, sub-licensing or "commercial exploitation of its personal account … with third parties" | BYOK fits. One vendor key serving many users may conflict; **counsel item** | S-WS09-426 |
| Picovoice | AccessKey tied to a Console account, fees, no competing products or ML training | Not a BYOK service: one vendor key per app | S-WS09-021 |
| Zoom | API License and Terms of Use: do not share keys | Treat as non-BYOK until the terms are read in full | S-WS11CLOUD3A-009 |
| AmiVoice | Terms Art. 4: account information including the API key may not be given to a third party | Whether a user may hand the key to a third-party app needs legal review | S-WS13TABT16-010 |
| Reson8 | s.8.2 and 9.2 | Not read in detail | S-WS13TABT23-028 |
| Speechmatics | s.2.2 | Not read in detail; containers are evaluation-only under the SaaS terms (s.4.5) | S-WS13TABT04-004 |
| Gladia | Non-transferable credentials | User-held key only | S-WS01B-177 |
| Mistral, Replicate | Mistral commercial terms s.2.2(h)-(i) (not re-verified: legal pages returned HTTP 503); Replicate terms | Read before shipping a vendor key | S-WS01B-160, S-WS01C-124 |

**Short-lived client credentials** replace long-lived keys on clients:

| Provider | Mechanism | Lifetime | Note | Source (Tier C) |
|---|---|---|---|---|
| OpenAI Realtime | `POST /v1/realtime/client_secrets` | Default 600 s; 10 to 7,200 s | Not single-use; a session may continue after the secret expires | S-WS09-302, S-WS09-438 |
| Gemini Live | Ephemeral tokens (v1beta) | 1 min to start, 30 min expiry, 1 use | Locked to a model and config | S-WS09-306 |
| AssemblyAI | `POST token.assemblyai.com/v1/token`, `product=streaming` | 1 to 600 s | Not single-use within the window | S-WS09-309 |
| Azure Speech | STS `issueToken` | 10 min | Or Microsoft Entra ID | S-WS09-323 |
| Speechmatics | `POST mp.speechmatics.com/v1/jwts` | 60 to 86,400 s | Batch keys need a region and `client_ref` | S-WS09-311 |
| ElevenLabs | `POST /v1/single-use-token/...` | 15 min, consumed on use | | S-WS09-314 |
| Soniox | `POST api.soniox.com/v1/auth/temporary-api-key` | Short (example 60 s) | Optional `client_reference_id` | S-WS09-330 |

Providers without a documented short-lived credential in this research need a server relay so raw keys never reach browsers.

**Where a user's key should live** (design guidance, not a test result):

| Platform | Store and settings | Pitfall | Source (Tier C) |
|---|---|---|---|
| iOS, iPadOS | Keychain with `kSecAttrAccessibleWhenUnlockedThisDeviceOnly` (or `AfterFirstUnlockThisDeviceOnly` for background upload); leave `kSecAttrSynchronizable` unset unless the user opts in | Synchronizable items leave the device | S-WS09-407, S-WS09-408, S-WS09-409 |
| macOS | Data-protection keychain (`kSecUseDataProtectionKeychain = true`) | The legacy file keychain behaves differently | S-WS09-410 |
| Android | Encrypt with a non-exportable Android Keystore key; store only ciphertext | `androidx.security:security-crypto` is deprecated; do not start new code on it | S-WS09-406 |
| Windows | DPAPI `CryptProtectData`, user scope | `CRYPTPROTECT_LOCAL_MACHINE` lets any local user decrypt; the prompt-struct flow is deprecated, removal April 2027 | S-WS09-411 |
| Electron | `safeStorage` | Linux may fall back to `basic_text` (hard-coded password): detect and warn or refuse | S-WS09-413 |
| Web, PWA | Do not persist provider keys in `localStorage`, `sessionStorage` or IndexedDB; use short-lived tokens or memory only | One cross-site-scripting bug can read all stored data | S-WS09-412 |
| Server vault | KMS-encrypted per-user keys; never return the raw key; mint short-lived provider tokens; audit-log use; revoke on account deletion | Raises the OpenAI key-transfer and pyannoteAI account-exploitation questions above | design guidance; no vault product researched |

### 9. On-device privacy: what "local" still sends

"Local" means the inference runs on the device. It does not mean the stack never touches a network. The table lists every default behaviour found in the documentation or the code read. **Network traffic was never captured for any component**, and "offline works" below always means "documented", not "tested".

#### 9.1 Telemetry defaults

| Component | Default | What is sent and where | How to disable | Evidence (tier) |
|---|---|---|---|---|
| **pyannote.audio 4.x** | **ON** (`metrics_enabled: true` in the shipped config) | Pipeline or model origin, pipeline class, per-file duration, number of speakers, a random session UUID; sent by OTLP to `otel.pyannote.ai` | `PYANNOTE_METRICS_ENABLED=0`; `set_telemetry_metrics(False)` for a session | S-WS09-009, S-WS09-010, S-WS09-011 (B) |
| Hugging Face Hub libraries (transformers, datasets, `hf` CLI) | ON; plus hf_xet transfer reports and a daily CLI update check | Library-specific usage data to Hugging Face | `HF_HUB_DISABLE_TELEMETRY=1` or `DO_NOT_TRACK=1`; `HF_HUB_DISABLE_UPDATE_CHECK=1` | S-WS09-013, S-WS02-096 (C) |
| **ONNX Runtime**, official builds from v1.29.0 | **ON** on Linux, macOS, Android and iOS (1DS over HTTPS, with device IDs on mobile); Windows uses ETW. WASM, tvOS, visionOS, Mac Catalyst and RISC-V builds have none | Microsoft telemetry endpoint | `ORT_DISABLE_TELEMETRY=1` before initialisation, or build with `--no_telemetry`. sherpa-onnx pins ORT 1.28.2, which predates the 1DS path: re-check when it upgrades | S-WS08-072, S-WS08-073, S-WS08-083 (C) |
| vLLM | ON, anonymous usage statistics | Usage stats to the vLLM project | `VLLM_NO_USAGE_STATS=1` or `DO_NOT_TRACK=1` | S-WS02-094, S-WS08-076 (C) |
| Cactus (Python) | ON, anonymous usage counts | Counts | `CACTUS_TELEMETRY=0` | S-WS02-097 (C) |
| OpenVINO conversion and optimisation tooling | ON for the tooling; not documented for runtime inference | Anonymous telemetry | `opt_in_out --opt_out` | S-WS08-077 (C) |
| ML Kit GenAI Speech Recognition | Performance and usage metrics sent to Google; model updates may be fetched | Metrics | Disclose to users; not documented as disableable | S-WS08-085 (C) |
| Moondream Kestrel (runtime for `moondream/parakeet-ultra`) | ON, about every 60 s | Telemetry to `api.moondream.ai`; no opt-out documented | None documented | S-WS13TABT26-014 (C) |
| Picovoice SDKs (Falcon, Cobra, Leopard, Cheetah) | AccessKey validated online; usage stored on device and pushed when online | Licensing and billing usage | Not documented as user-disableable | S-WS09-021, S-WS09-022 (C) |
| pyannoteAI on-premises deployment | The Terms require the customer to allow the Appendix 2 telemetry requests | API key, software version, operating system, job identifiers and audio durations; the privacy policy excludes audio content, transcripts, voiceprints and outputs | Not fully offline by contract | S-WS09-426, S-WS09-428 (C) |
| whisper.cpp, CTranslate2, MLX, NeMo, SpeechBrain, WhisperKit, FluidAudio | **Not inspected** | n/a | n/a | gap |

#### 9.2 Internet dependencies of "offline" stacks

| Stack | Network behaviour found | Control for an offline build | Evidence (tier) |
|---|---|---|---|
| WhisperX | `nltk.download('punkt_tab')` at run time if missing. Alignment (on by default) downloads a wav2vec2 model: for en, fr, de, es, it through `torchaudio` from `download.pytorch.org`, which **ignores `HF_HUB_OFFLINE`** and is not covered by `--model_cache_only`. Other languages use `from_pretrained(..., local_files_only=model_cache_only)`. `--diarize` loads gated pyannote community-1 from HF. `--vad_method silero` calls `torch.hub.load(..., trust_repo=True)`, which fetches and runs repository code | Pre-install `punkt_tab`; pre-populate aligner files in `model_dir`; run with `--model_cache_only True`; do not use `--vad_method silero` | S-WS09-014, S-WS09-015, S-WS09-420, S-WS09-421 (B) |
| faster-whisper | `download_model()` uses `snapshot_download`; size names map to `Systran/*`, `distil-whisper/*` and `mobiuslabsgmbh/faster-whisper-large-v3-turbo`, which now redirects (HTTP 307) to `dropbox-dash/faster-whisper-large-v3-turbo` | Pass a local directory or `local_files_only=True`; pin repository and `revision` | S-WS09-019, S-WS09-429 (B) |
| openai-whisper | Downloads `.pt` files from `openaipublic.azureedge.net`, SHA256-checked | Pre-download and set `download_root` | S-WS09-017, S-WS09-018 (B) |
| Anything using `from_pretrained` or `hf_hub_download` | Even cached files trigger a version check | `HF_HUB_OFFLINE=1` | S-WS09-013 (C) |
| pyannote.audio 4.x | HF downloads (gated) and telemetry | Local paths and `PYANNOTE_METRICS_ENABLED=0` | S-WS09-009 (B) |
| FluidAudio | HF download by default | `ModelHub.offlineMode = true` | S-WS08-070 (C) |
| Transformers.js | Models and WASM from a CDN by default | Self-host; on Node, ORT telemetry is on by default (browser path has none) | S-WS08-083 (C) |
| Apple SpeechAnalyzer | Assets from Apple servers through `AssetInventory`; system-updated, revision not pinned | Works offline after assets are installed | S-WS08-046, S-WS08-047 (C) |
| Android on-device SpeechRecognizer | Language pack download; the default (non-on-device) recognizer is documented as likely to stream audio to servers | Use the on-device factory methods (shown as deprecated in a future API level) | S-WS02-070 (C) |
| Picovoice, pyannoteAI on-premises | Online validation or telemetry required | Not fully offline by contract | S-WS09-021, S-WS09-426 (C) |

**Offline build checklist (recommended; never executed in this programme):**

1. Set `HF_HUB_OFFLINE=1`, `HF_HUB_DISABLE_TELEMETRY=1`, `DO_NOT_TRACK=1`, `HF_HUB_DISABLE_IMPLICIT_TOKEN=1`, `PYANNOTE_METRICS_ENABLED=0`, `ORT_DISABLE_TELEMETRY=1`, `VLLM_NO_USAGE_STATS=1` and `CACTUS_TELEMETRY=0` where the component is present.
2. Ship every model file pinned to a commit SHA, plus NLTK `punkt_tab` and any WhisperX aligner files.
3. Avoid code paths that fetch code at run time (`torch.hub.load`, `trust_remote_code`).
4. Enforce the mode at the platform level (a sandbox or entitlement with no network permission) rather than trusting library flags.
5. Validate with a network-disabled test run and a traffic capture. **This programme did neither.**

#### 9.3 What the on-device picture means for product claims

- A claim such as "audio never leaves your device" can be made only for a stack where every component is local **and** the network is blocked at the platform level. None of the ranked local models was run that way here.
- A local pipeline built on pyannote.audio 4.x or an official ONNX Runtime build needs the opt-out variables above in the first release, or its disclosure must name the telemetry.
- The Moondream, Picovoice and pyannoteAI on-premises routes call home by design.

#### 9.4 Deletion design

One "delete meeting" action should remove the audio, transcripts, embeddings and diarization labels, summaries and any derived index, provider-side copies where a delete API exists (AssemblyAI, AWS, Azure batch, Gemini Files, Soniox async, pyannoteAI delete-media), and any crash or telemetry log that may contain content. With BYOK the provider copies sit in the user's own account, so show the user how to delete them there [S-WS09-427, S-WS09-308; Tier C; design guidance].

### 10. Speaker embeddings, consent and recording law

None of this is legal advice; each row is a research reading for counsel.

#### 10.1 Biometric rules that voiceprints and enrolment can trigger

| Regime | Trigger | Core obligations | Enforcement | Source (Tier C) |
|---|---|---|---|---|
| GDPR Art. 9 | Biometric data for the purpose of uniquely identifying a person | Prohibited unless an Art. 9(2) exception applies, typically explicit consent | GDPR fines | S-WS09-400 |
| EU AI Act Art. 5(1)(f) | AI that infers emotions of people in the workplace or education | Prohibited from 2025-02-02, with medical and safety exceptions | AI Act penalties | S-WS09-401 |
| Illinois BIPA | A voiceprint is a biometric identifier | Public retention and destruction policy (destroy when the purpose ends or within 3 years of last interaction); written notice and a written release before collection; no sale or profit | Private right of action: US$1,000 negligent, US$5,000 intentional or reckless | S-WS09-402, S-WS09-403, S-WS09-404 |
| Texas CUBI (Bus. & Com. Code 503.001) as amended by HB 149 (TRAIGA), effective 2026-01-01 | Voiceprint captured for a commercial purpose | Inform and consent before capture; destroy within a reasonable time, at most one year after the purpose ends. HB 149 (e)(2): the section does not apply to AI development or operation **unless a system is used to uniquely identify a specific individual** | Attorney General, up to US$25,000 per violation | S-WS09-405, S-WS09-424, S-WS09-425 |

- **Diarization against identification.** Anonymous per-recording labels ("Speaker 1") are not identification; storing an embedding to recognise "Alice" across meetings is. Azure documents its diarization as discarding voice characteristics after the job and not supporting enrolment, and leaves biometric notice and consent to the customer [S-WS09-322; Tier C].
- **pyannoteAI Voiceprint Add-on.** The Terms say it processes biometric data and enables identification; the customer alone must obtain consent and a legal basis [S-WS09-426; Tier C].
- **Open question.** Whether transient embeddings used only for clustering inside one recording count as BIPA or CUBI voiceprints is untested; no case law was researched. Under HB 149 a diarization-only product may fall inside the AI exemption, but enrolment does not.

#### 10.2 Recording-consent notes

| Source | Rule as read | Source (Tier) |
|---|---|---|
| US federal | One-party consent (18 U.S.C. 2511(2)(d)), unless the purpose is criminal or tortious | S-WS06-266 (C) |
| US states | About 11 states are mainly all-party (CA, DE, FL, IL, MD, MA, MI, MT, NH, PA, WA) with splits for MO, OR, CT, NV, HI and ME; assume the stricter law on interstate calls | S-WS06-267 (B) |
| Washington | RCW 9.73.030 needs all-party consent; an announcement to all parties, itself recorded, counts | S-WS06-268 (C) |
| California | PC 632 was **not retrieved** (403, then a bot challenge, 2026-12-13); California is treated as all-party only on the RCFP guide. Open item COM-F12 | S-WS06-267 (B) |
| Telephone carriers | 47 CFR 64.501 applies to carriers recording their own interstate calls; not a general rule, but a pattern for audible notice | S-WS06-392 (C) |
| India | DPDP Rules 2025 notified 2025-11-14 with an 18-month phased rollout; summary from a government backgrounder, not the Rules text | S-WS06-393 (C) |
| EU GDPR and ePrivacy | Art. 6 lawful basis and Art. 13 notice; Art. 9 for identification; DPIA likely for systematic recording; ePrivacy Art. 5 is applied nationally | S-WS06-269, S-WS06-270 (C) |
| UK | ICO biometric guidance "under review"; the page body was not retrievable | S-WS06-271 (C) |

#### 10.3 Design implications (proposed, not measured)

1. Default to an **all-party consent step** everywhere, with a short recorded announcement and a user attestation that participants were informed.
2. Show a **persistent in-app recording indicator** (Apple App Review 2.5.14) in addition to OS indicators.
3. **Store consent evidence** (time, method, jurisdiction assumption) with each recording; support participant deletion.
4. **Diarization only by default.** Keep embeddings in memory or per-job scratch, delete them when the job ends, never sync them. Voiceprint enrolment is a separate opt-in for each enrolled person, with a written release and a DPIA in the EU, a published retention schedule, and no sale or sharing.
5. **No emotion or sentiment inference on people in an EU workplace deployment.**
6. Speaker-embedding models (WeSpeaker, SpeechBrain ECAPA, CAM++) are commercially usable with conditions (§3). The licence says nothing about biometric compliance.

### 11. Supply-chain security of model files and loaders

- **Pickle formats can execute code on load.** NVIDIA `.nemo`, pyannote and Reverb `pytorch_model.bin`, SpeechBrain `.ckpt`, FunASR, Dolphin, Omnilingual and Reverb `.pt` files, and ESPnet OWSM `.pth`. Safer formats: safetensors (Whisper HF, Voxtral, Granite, Qwen3-ASR, Kyutai, Cohere, Nemotron 3.5), ONNX, ggml/gguf, CTranslate2 and Core ML [S-WS09-414; Tier C].
- **Loader flags.** `torch.load` defaults to `weights_only=True`, and `TORCH_FORCE_NO_WEIGHTS_ONLY_LOAD` can override it where the call site did not set it. openai-whisper loads with `weights_only=True` after a SHA256 check. **pyannote.audio loads checkpoints with `weights_only=False`** (full unpickling), so pyannote checkpoints must be trusted and hash-pinned. NeMo restores `.nemo` weights with torch's default [S-WS09-415, S-WS09-416, S-WS09-417, S-WS09-017; Tier B].
- **Hub protections are limited.** HF scans pickles for imports and runs ClamAV, which "doesn't cover pickle exploits"; signed commits show who committed, not that the file is safe [S-WS09-414; Tier C].
- **`trust_remote_code` repositories** (executes Python from the repository): `BUT-FIT/DiCoW_v3_3`, `CohereLabs/cohere-transcribe-03-2026`, `LiquidAI/LFM3-Audio-2B`, `ai4bharat/indic-conformer-600m-multilingual`, `microsoft/Phi-4-multimodal-instruct`, `moonshotai/Kimi-Audio-7B-Instruct`, `openbmb/MiniCPM-o-4_5`, `stepfun-ai/Step-Audio-2-mini` and `tencent/Covo-Audio-Chat`; `ibm-granite/granite-speech-5.0-470m-turboctc-nc` and `kotoba-tech/kotoba-whisper-v2.2` ship custom pipeline code. A licence verdict does not cover the risk of running that code. The list comes from the live Hugging Face file lists read on 2026-12-13 (WS09 §3.14, audit item WS09-N-09); no repository was loaded or run [Tier C].
- **Controls (recommended):** pin each model to an HF commit SHA and verify file hashes; mirror only where the licence allows (MIT, Apache, BSD, OpenMDW, CC BY, NVIDIA OML; not NC or proprietary); ship notices with the files; prefer safetensors, ONNX, ggml or Core ML and convert pickle checkpoints offline in a sandbox; never use `trust_remote_code` in production (vendor the reviewed code); resolve each model to one canonical organisation.
- **Renames and redirects on live download paths:** `nyrahealth` to `nyralabs`; `mobiuslabsgmbh/faster-whisper-large-v3-turbo` to `dropbox-dash/...` on faster-whisper's default `turbo` path; `argmaxinc/WhisperKit` to `argmax-oss-swift`; Dolphin under both `DataoceanAI` and `DataoceanAI1`; ungated third-party mirrors of gated models [S-WS09-429, S-WS09-115; Tier C].

### 12. Artificial Analysis data terms and what they allow

**What AA rows are.** 1,527 of 6,580 benchmark rows (23.2%) carry the "COM-05" internal-use tag. They come from the AA speech-to-text leaderboards [S-WS01C-132, S-WS01C-079; Tier B]. The earlier WS03 estimate of about 34% predates the removal of blocked-vendor rows.

| Clause | Reading (AA Data Platform Terms v1.1, revised 2026-08-19, and Terms of Use revised 2026-09-15) | Consequence | Source (Tier C) |
|---|---|---|---|
| Data Platform Terms s1.7 | Data is for the customer's **internal use only** | AA rows may inform internal research only | S-WS03-040 |
| s2.3 | A brief, attributed public citation is allowed | Quote single figures with attribution; do not republish tables | S-WS03-040 |
| s2.4(c) | No raw data in customer-facing products | No AA numbers inside the app | S-WS03-040 |
| s2.4(d) | No combining into third-party datasets | Do not merge AA rows into a dataset that is shared | S-WS03-040 |
| s2.5 | **No ranking or model-selection product without AA's consent** | **No preset, recommendation or default in the app may rest on AA data** | S-WS03-040 |
| s2.6(d) | No machine-learning training | AA data must not train a selector or classifier | S-WS03-040 |
| s5.1 | Attribution | Every AA-based table carries "Source: Artificial Analysis (artificialanalysis.ai)" and an internal-use note | S-WS03-040 |
| s7.1 | AA owns the data | No claim of ownership over derived tables | S-WS03-040 |
| Terms of Use s2.1 | Non-commercial website use | The programme's use is research, not product | S-WS03-041 |
| Terms of Use s3.3 | **No automated scraping** | The AA rows were gathered by scripted reading of the website; this conflicts and is **flagged for counsel** | S-WS03-041 |

Consequences for the programme:

1. Every table or chart that uses AA rows is labelled "internal use only" with the attribution line.
2. A **no-AA variant** is reported for every ranking that uses AA rows (`data/scoring/results-noaa.json` and the `charts/p-cloud-*-noaa.svg` charts). **Any shareable preset or product default must rest on the no-AA variant or on the programme's own benchmark protocol, not on AA.**
3. Licence and privacy columns in §7 come from vendor documents, not from AA.
4. If the app needs a public AA citation or a ranking feature, ask AA for written consent first.

### 13. Lifecycle and shutdown dates that affect licensing and privacy

A deprecated model is a licence and privacy event: its terms, its data handling and its price can change on a date the vendor sets. The dates below are from vendor pages read on 2026-12-12 to 2026-12-14.

| Service or model | Date and event | Replacement or note | Source (Tier C) |
|---|---|---|---|
| OpenAI `whisper-1`, `gpt-4o-transcribe`, `gpt-4o-mini-transcribe`, `gpt-4o-transcribe-diarize` | Shutdown **2027-02-26** (notice 2026-08-26); the 2025-03-20 mini snapshot shuts down 2027-01-20 | `gpt-live-transcribe` or `gpt-transcribe`; **neither returns speaker labels**. Azure Foundry lists its own, different retirement dates | S-WS01A-004, S-WS01A-096 |
| Mistral Voxtral Mini Transcribe 2 (`voxtral-mini-2602`) | Deprecated 2026-10-31; **retires 2027-04-30** | `voxtral-mini-transcribe-3-0`, a **Public Preview with no ZDR and a possible training use of preview data** | S-WS01B-159, S-WS01B-160 |
| Gemini 2.5 Pro and 2.5 Flash (Gemini API) | Shut down 2026-12-01; requests auto-route to a different model at that model's price, with breaking API changes | Gemini 2.0 Flash shut down on 2026-06-01 | S-WS11CLOUD2B-001, S-WS11CLOUD2A-001 |
| Gemini 3.6 Flash | Google Cloud Gemini platform: new and inactive projects blocked since 2026-11-19; permanent shutdown **2027-01-28**. Gemini API: paid prices double on 2027-01-01 | Gemini 4 Hydrogen recommended on the platform | S-WS11CLOUD2B-003, S-WS11CLOUD2A-024 |
| Soniox `stt-rt-v5`, `stt-async-v5` | **Removal 2026-12-15**; requests then route to v6. The v4 models were removed 2026-06-30 | Any measurement taken after 2026-12-15 under the v5 id is a v6 measurement | S-WS01A-061 |
| AssemblyAI `universal-3-pro` and `universal-3-5-pro` (pre-recorded); `universal-streaming-english` and `-multilingual` | Deprecated 2026-11-17; retirement TBA (pre-recorded) and tentative **2027-02-01** (streaming) | `assemblyai-stt-3-7`, `assemblyai-stt-3-7-realtime`. Since 2026-12-08, accounts that relied on a `universal-3-pro` default (no `speech_models` set) are moved to `assemblyai-stt-3-7`; accounts that set it explicitly keep it until retirement | S-WS03-045, S-WS01A-033 |
| Rev `fusion` transcriber | Deprecated 2026-08-20; no removal date | Default transcriber (Reverb) | S-WS11CLOUD8-003 |
| Alibaba `qwen3-asr-flash`, `-filetrans`, `-realtime` | Offline **2027-03-01** (UTC+8); new purchases stop 2026-12-30 | `qwen-audio-asr-flash` family | S-WS01B-158 |
| Modulate Velma English batch and streaming | Work until **2027-05-24**, then HTTP 410 Gone | Multilingual endpoints, which are different models | S-WS11CLOUD6-013, S-WS11CLOUD6-014 |
| ElevenLabs `scribe_v1` family | Since 2026-11-30 requests naming `scribe_v1*` are served by `scribe_v3` at v3 pricing; no removal date | Output can differ | S-WS11CLOUD3A-015 |
| Microsoft MAI-Transcribe-1, MAI-Transcribe-2-Streaming | MAI-Transcribe-1 retired 2026-09-15; MAI-Transcribe-2-Streaming (Preview) is listed for retirement on **2026-12-04** while Microsoft's lifecycle policy says preview dates are "sometimes extended" | Confirm before adoption | S-WS11CLOUD5B-024, S-WS11CLOUD5B-025 |
| NVIDIA `canary-1b` hosted endpoint | Retired 2026-11-23 | Self-hosted NIM still listed; HF weights are CC BY-NC | S-WS01C-053 |
| `pyannote/segmentation-3.0` | Moved to a "Legacy" collection (compatible with 3.4.x); `pyannote.audio` 4.0.0 removed the overlapped-speech task | Use the 4.x diarization pipeline outputs | S-WS06-374, S-WS06-316 |

The ranked tables in §7 include a number of these ids. A rank on a board is not an assurance of availability.

### Limitations and open questions

**Counsel items (not resolved by assumption):**

1. **Server-vault BYOK.** Whether keeping a user's OpenAI key in the app vendor's vault is a "transfer to a third party" under OpenAI s.3.3(g); the same pattern under pyannoteAI s.9.1 (§8.3).
2. **CC BY and encryption.** Whether encrypted or DRM-wrapped weights, or end-user terms that restrict extraction, breach s.2(a)(5)(B) (§4.4).
3. **FunASR forfeiture.** The non-disparagement clause that ends the licence, and the unilateral revision right (§2.2).
4. **Non-commercial training data carried into weights.** OWSM, Sortformer and DiariZen: what the weights inherit is a legal question; this section says only what the cards state (§6).
5. **CC BY-SA share-alike on fine-tuned weights** (CHiME-6, Earnings, AliMeeting, AISHELL-4, EdAcc) (§6).
6. **pyannoteAI single vendor key** serving many end users (§8.3).
7. **W26 is not applied.** The cloud `licence_commercial_clear` column treats competing-use clauses differently across vendors; the diarization board shows the inconsistency (§7.3, §8.2).
8. **AA scraping.** The AA row collection conflicts with Terms of Use s3.3 (§12).

**Open evidence items carried from the audits (unresolved):**

- **Sortformer licence conflict (WS08 COM-F07):** the Core ML conversion tags CC BY 4.0 while citing a base under the NVIDIA Open Model License (§4.2).
- **FlexML runtime and `.rai` cache licences (WS08 COM-F17)** for whisper.cpp's VitisAI path (§4.4).
- **CHiME-6 licence conflict (WS07 C13):** CC BY-SA 4.0 on OpenSLR against the legacy GBP 2,000 commercial licence (§6).
- **WS05 NUM-09:** the ETH "overall" DER of 11.2% has no stated aggregation method. It must not be called pooled and stays Not Independently Verified; it enters none of this section's tables.
- **WS06 COM-F12:** California PC 632 was not retrieved; **COM-F16:** Picovoice Cobra v3 engine terms were not read (§10.2).
- **NVIDIA licence drift:** four regimes plus a non-commercial one in a single vendor family; the NIM page and its footer name different licences (§4.2).
- **pyannote.audio 4.x telemetry is on by default** and there is no evidence either way on traffic content beyond the code read (§9.1).
- **Mistral Voxtral 3 Public Preview:** no ZDR and no opt-out; preview data may be used for training (§8.1).
- **Alibaba `qwen3-asr-flash` offline 2027-03-01** (purchases stop 2026-12-30) (§13).

**Evidence gaps:**

- **Licence texts not read in full:** Gemma Terms and OpenRAIL (provisional), WavLM (no licence declared), the base-LLM licences behind Nemotron-3.5-Transcribe, FireRedASR and Step-Audio, Qualcomm QAIRT runtime terms, ElevenLabs OEM Terms (partly read), and the Azure, Mistral, Meta and Naver cloud terms.
- **Sub-processor lists, BAAs and SOC or ISO reports** were mostly not collected. "Attestations stated" means the vendor page says so, not that a report was seen.
- **Telemetry was not inspected** for whisper.cpp, CTranslate2, MLX, NeMo, SpeechBrain, WhisperKit or FluidAudio, and **no network traffic was captured for any component**. Offline operation is documented, never tested.
- **Not researched:** model-artefact signing, app-store policies on downloading ML models after install, and export controls.
- **W16 residue:** 8 records remain ambiguous and 77 licence-text mismatches are queued for hand review. The class of any such record may change.
- **WS09's reverb verdict ("Unknown") is superseded** by the Rev Model Non-Production License reading (S-WS05-086); WS09 §3.7 is superseded by the newer checklist rows where they differ (for example Speechmatics training).
- **Point-in-time reading.** Everything here was read on 2026-12-12 to 2026-12-14. Licences, prices and terms change; re-read before each release.
- **Scope note.** The analysis covers 163 licence records. Providers whose sites could not be read from the research network are not covered by this section.

### Sources used

Source ids are canonical or alias ids in `data/source-registry.csv` (each id resolves; aliases map through `also_ids`). Titles, URLs, dates and tiers are in `13-bibliography.md`. Licence files, terms pages and model cards are Tier C; code read for behaviour is Tier B; Artificial Analysis leaderboard pages are Tier B.

- **WS01: Cloud vendor documentation, terms and lifecycle pages** (32): S-WS01A-004, S-WS01A-009, S-WS01A-011, S-WS01A-024, S-WS01A-032, S-WS01A-033, S-WS01A-061, S-WS01A-084, S-WS01A-096, S-WS01A-104, S-WS01A-105, S-WS01A-106, S-WS01A-107, S-WS01B-002, S-WS01B-022, S-WS01B-158, S-WS01B-159, S-WS01B-160, S-WS01B-161, S-WS01B-164, S-WS01B-174, S-WS01B-176, S-WS01B-177, S-WS01C-003, S-WS01C-022, S-WS01C-031, S-WS01C-053, S-WS01C-079, S-WS01C-082, S-WS01C-099, S-WS01C-124, S-WS01C-132
- **WS02: Open-weight model cards and repositories** (10): S-WS02-016, S-WS02-017, S-WS02-020, S-WS02-062, S-WS02-065, S-WS02-070, S-WS02-094, S-WS02-096, S-WS02-097, S-WS02-110
- **WS03: Benchmarks and Artificial Analysis terms** (3): S-WS03-040, S-WS03-041, S-WS03-045
- **WS05: Diarization models and licences** (4): S-WS05-006, S-WS05-007, S-WS05-009, S-WS05-086
- **WS06: Capture, preprocessing, consent and recording law** (11): S-WS06-266, S-WS06-267, S-WS06-268, S-WS06-269, S-WS06-270, S-WS06-271, S-WS06-316, S-WS06-319, S-WS06-374, S-WS06-392, S-WS06-393
- **WS07: Datasets and licences** (36): S-WS07-002, S-WS07-056, S-WS07-101, S-WS07-106, S-WS07-111, S-WS07-114, S-WS07-116, S-WS07-118, S-WS07-123, S-WS07-131, S-WS07-133, S-WS07-134, S-WS07-136, S-WS07-137, S-WS07-138, S-WS07-140, S-WS07-143, S-WS07-145, S-WS07-147, S-WS07-148, S-WS07-150, S-WS07-152, S-WS07-169, S-WS07-171, S-WS07-173, S-WS07-176, S-WS07-179, S-WS07-182, S-WS07-183, S-WS07-191, S-WS07-192, S-WS07-193, S-WS07-209, S-WS07-213, S-WS07-214, S-WS07-215
- **WS08: Edge runtimes and telemetry** (18): S-WS08-046, S-WS08-047, S-WS08-063, S-WS08-070, S-WS08-072, S-WS08-073, S-WS08-076, S-WS08-077, S-WS08-079, S-WS08-083, S-WS08-085, S-WS08-086, S-WS08-088, S-WS08-091, S-WS08-094, S-WS08-097, S-WS08-099, S-WS08-103
- **WS09: Licensing, security and privacy sources** (122): S-WS09-001, S-WS09-002, S-WS09-003, S-WS09-004, S-WS09-009, S-WS09-010, S-WS09-011, S-WS09-013, S-WS09-014, S-WS09-015, S-WS09-017, S-WS09-018, S-WS09-019, S-WS09-020, S-WS09-021, S-WS09-022, S-WS09-023, S-WS09-024, S-WS09-025, S-WS09-026, S-WS09-028, S-WS09-029, S-WS09-030, S-WS09-039, S-WS09-046, S-WS09-047, S-WS09-052, S-WS09-058, S-WS09-059, S-WS09-060, S-WS09-063, S-WS09-079, S-WS09-080, S-WS09-081, S-WS09-082, S-WS09-101, S-WS09-102, S-WS09-112, S-WS09-115, S-WS09-120, S-WS09-121, S-WS09-122, S-WS09-144, S-WS09-147, S-WS09-194, S-WS09-203, S-WS09-204, S-WS09-205, S-WS09-206, S-WS09-209, S-WS09-228, S-WS09-234, S-WS09-235, S-WS09-236, S-WS09-237, S-WS09-300, S-WS09-301, S-WS09-302, S-WS09-303, S-WS09-306, S-WS09-307, S-WS09-308, S-WS09-309, S-WS09-310, S-WS09-311, S-WS09-313, S-WS09-314, S-WS09-315, S-WS09-316, S-WS09-317, S-WS09-318, S-WS09-320, S-WS09-322, S-WS09-323, S-WS09-324, S-WS09-325, S-WS09-326, S-WS09-327, S-WS09-329, S-WS09-330, S-WS09-400, S-WS09-401, S-WS09-402, S-WS09-403, S-WS09-404, S-WS09-405, S-WS09-406, S-WS09-407, S-WS09-408, S-WS09-409, S-WS09-410, S-WS09-411, S-WS09-412, S-WS09-413, S-WS09-414, S-WS09-415, S-WS09-416, S-WS09-417, S-WS09-418, S-WS09-419, S-WS09-420, S-WS09-421, S-WS09-422, S-WS09-423, S-WS09-424, S-WS09-425, S-WS09-426, S-WS09-427, S-WS09-428, S-WS09-429, S-WS09-431, S-WS09-432, S-WS09-438, S-WS09-439, S-WS09-440, S-WS09-441, S-WS09-442, S-WS09-443, S-WS09-444, S-WS09-445, S-WS09-446, S-WS09-448
- **WS11: Model and vendor discovery passes** (24): S-WS11CLOUD2A-001, S-WS11CLOUD2A-024, S-WS11CLOUD2B-001, S-WS11CLOUD2B-003, S-WS11CLOUD3A-009, S-WS11CLOUD3A-015, S-WS11CLOUD4-008, S-WS11CLOUD4-013, S-WS11CLOUD4-023, S-WS11CLOUD5A-011, S-WS11CLOUD5A-012, S-WS11CLOUD5B-024, S-WS11CLOUD5B-025, S-WS11CLOUD6-013, S-WS11CLOUD6-014, S-WS11CLOUD7-014, S-WS11CLOUD8-003, S-WS11CLOUD8-007, S-WS11OPEN2-017, S-WS11OPEN2-035, S-WS11OPEN3-005, S-WS11OPEN3-028, S-WS11OPEN4-019, S-WS11OPEN4-020
- **WS12: Orphan and conflict-resolution passes** (2): S-WS12ORPHA-026, S-WS12ORPHB-004
- **WS13: Scoring side-table evidence (licence-openness and integration checklists)** (52): S-WS13TABT01-001, S-WS13TABT01-003, S-WS13TABT04-004, S-WS13TABT07-009, S-WS13TABT08-009, S-WS13TABT08-010, S-WS13TABT09-016, S-WS13TABT09-017, S-WS13TABT09-018, S-WS13TABT09-019, S-WS13TABT09-021, S-WS13TABT11-009, S-WS13TABT16-003, S-WS13TABT16-007, S-WS13TABT16-010, S-WS13TABT17-001, S-WS13TABT17-002, S-WS13TABT17-011, S-WS13TABT18-008, S-WS13TABT18-013, S-WS13TABT18-014, S-WS13TABT18-020, S-WS13TABT18-021, S-WS13TABT19-022, S-WS13TABT19-030, S-WS13TABT20-011, S-WS13TABT23-028, S-WS13TABT25-011, S-WS13TABT26-014, S-WS13TABT26-016, S-WS13TABT26-017, S-WS13TABT27-012, S-WS13TABT28-021, S-WS13TABT29-016, S-WS13TABT29-018, S-WS13TABT30-024, S-WS13TABT31-004, S-WS13TABT31-025, S-WS13TABT35-010, S-WS13TABT36-030, S-WS13TABT36-034, S-WS13TABT37-001, S-WS13TABT37-003, S-WS13TABT38-006, S-WS13TABT39-014, S-WS13TABT39-015, S-WS13TABT39-016, S-WS13TABT40-012, S-WS13TABT40-013, S-WS13TABT40-014, S-WS13TABT41-033, S-WS13TABT41-036

Programme files used: `data/partials/WS09-licenses.csv`, `data/model-catalog.json`, `data/scoring/results.json`, `data/scoring/wiring-decisions.md`, `data/scoring/tables/licence-openness.d/`, `data/scoring/tables/integration-cloud.d/`, `integration-local.d/`, `integration-diarization.d/`, `data/reconcile/openness-normalisation.md`, `data/source-registry.csv`, `workstreams/WS06`, `WS07`, `WS08`, `WS09` and the WS10 audits.
