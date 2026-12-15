# How to Use the Speech-to-Text Research: A Step-by-Step Guide

`R/` means `research/Speech-to-Text-intelligence/`. A citation such as `R/02-executive-summary.md:396` means that file, line 396.

**For agents:** read the cited lines only, not whole files. The research is about 7 MB of Markdown.

## Four facts that shape everything

1. **Nothing was measured.**
   - Every number is published evidence.
   - No benchmark, installation, device test or traffic capture was run (`R/02-executive-summary.md:258`).
   - Treat each recommendation as a well-sourced proposal until your own tests confirm it (Step 6).
2. **Confidence is Medium at best.**
   - The phone pick is Low (`R/02-executive-summary.md:409`).
   - Only 6.5% of benchmark rows are Tier A, independent and reproducible (`R/02-executive-summary.md:259`).
   - The evidence tiers are defined in `R/workstreams/_AGENT-BRIEF.md:30-33`.
3. **Artificial Analysis (AA) data is internal use only** (`R/02-executive-summary.md:260`).
   - AA supplies 1,684 of the 6,580 benchmark rows (`R/02-executive-summary.md:14`).
   - Anything users see must come from the **no-AA variant** (`R/data/scoring/results-noaa.json`).
4. **Some vendors are missing.**
   - A network filter blocked several vendor sites. Deepgram, Together, Sarvam, xAI/Grok and Inworld were dropped because they were unreachable, not because they are bad (`R/12-verification-report.md:236-253`).
   - Re-run the research for them before locking a vendor list.

## What the research says (no-AA picks, for P1.2 and P1.3)

| Lane | Research pick | Runner-up or notes | Evidence |
|---|---|---|---|
| On-device, recorded (phones) | **Moonshine Base**, English, 8-bit: about 63 MB, MIT licence, on mid-range and flagship phones | **Moonshine Tiny** (about 28 MB 8-bit) on phones with 2–3 GB RAM. **Whisper small** for other languages on flagship phones. Confidence Low. Naive 4-bit quantisation roughly doubles WER | `R/02-executive-summary.md:396`, `:413-418` |
| On-device, live captions | **Moonshine Streaming** Tiny, Small or Medium (178 MB, 562 MB, 1.07 GB; MIT) | No on-device live model emits speaker labels. Exclude `ten-vad.onnx` (its licence) | `R/02-executive-summary.md:469-473` |
| Cloud, recorded | **AssemblyAI STT-3.7** with speaker labels, USD 0.23/h including diarization | **ElevenLabs Scribe v2**: USD 0.20/h, 90+ languages, up to 32 speakers. Mostly vendor-run evidence (Tier C) | `R/02-executive-summary.md:374-375` |
| Cloud, live | **AssemblyAI STT-3.7-Realtime** and **-Realtime-Agent**, one adapter, USD 0.42/h and 0.57/h | Live diarization is beta, with at most 10 speakers. Billed on connection time. 3-hour session cap. Training is on by default on the US endpoint. Next release: Soniox real-time v6 (USD 0.12/h), Gemini Transcribe Live 1 (captions only) | `R/09-pricing-and-licensing.md:869-870`, `R/05-streaming-asr.md:323`, `R/02-executive-summary.md:446-452`, `R/09-pricing-and-licensing.md:271` |
| Budget | **Whisper large-v3-turbo**, hosted on Cloudflare Workers AI, USD 0.0308/h | No speaker labels | `R/02-executive-summary.md:386`, `:577` |
| Speaker separation | The cloud vendor's own diarization first | On-device mobile pipelines are proposed and untested. pyannote `segmentation-3.0` is on the deprecated list | `R/02-executive-summary.md:504-512`, `:664` |
| Live, then final | Live preview, then a final pass on the lossless recording ("two-pass") | Proposed architecture, untested (gates V3 and V4) | `R/02-executive-summary.md:506` |
| Privacy-first | A fully local stack with telemetry switched off | "Audio never leaves the device" must be proven (gate V1) | `R/02-executive-summary.md:590-606`, `R/10-recommended-architecture.md:1441` |
| Keys | The user's own key stays on the device, and calls go straight to the vendor. A managed plan uses short-lived tokens | Temporary-token mechanism and lifetime per vendor | `R/09-pricing-and-licensing.md:1843-1847` |

**Dates that will break things.** Each needs a lifecycle watcher in the app (`R/02-executive-summary.md:276-283`, `:664`, `:668`):

| Date | Event |
|---|---|
| 2026-12-15 | Soniox v5 removed |
| 2027-01-15 | Google Meet Media API endpoints shut down |
| 2027-01-20 | OpenAI mini transcribe snapshot shut down |
| 2027-01-28 | Gemini 3.6 Flash retires |
| 2027-02-26 | OpenAI `whisper-1` and the gpt-4o transcribe family shut down |
| 2027-03-01 | Alibaba qwen3-asr goes offline |
| 2027-04-30 | Mistral Transcribe 2 retires |

## Step 1. Open it (5 minutes)

- **Styled report:** `R/report/index.html` (works offline). All charts: `R/report/charts.html`.
- **The same content as Markdown:** `R/README.md` and `R/01-…md` to `R/13-…md`.
- **Data:**
  - `R/data/model-catalog.json` (key `models`, 358 records);
  - `R/data/model-benchmarks.csv` (6,580 rows);
  - `R/data/source-registry.csv`.
- **The specification that produced the research:** `research/Meeting Research.md`.

## Step 2. Read in this order (about 2 hours)

| # | Read | Why |
|---:|---|---|
| 1 | `R/README.md` | What was done; the layout |
| 2 | `R/02-executive-summary.md:8` onward (key findings) | The headline findings and caveats |
| 3 | `R/02-executive-summary.md`: decision framework `:327`; how to read ranks `:344-366`; the 13 decisions `:368-606`; summary table `:607`; integrate now, next or never `:645` | **The answers** |
| 4 | `R/10-recommended-architecture.md`: capture rules `:75-108`; architecture `:434`; model selection and consent `:846`; keys and offline `:1408`; validation gates `:1583-1599`; model-picker design `:1669` | How to build around the models |
| 5 | `R/11-integration-roadmap.md`: at a glance `:41-51`; risk calendar `:326` | What to integrate when |
| 6 | `R/08-device-compatibility.md`: device classes `:22`; memory and disk `:182`; offline and telemetry `:221` | What fits on which phone |
| 7 | `R/09-pricing-and-licensing.md`: Part A pricing and keys; Part B licences `:1368` | Cost, keys, data use, licences |
| 8 | `R/05-streaming-asr.md` and `R/06-speaker-diarization.md` (key findings) | Live transcripts and speaker separation |
| 9 | `R/12-verification-report.md`: what was verified `:22`; blocked vendors `:236`; AA terms `:254`; counsel items `:269` | What not to trust yet |

**How to read a rank cell.** `B 1 / no-AA 1 (1–1, Medium)` means:
- rank 1 on board B with AA data;
- rank 1 without AA;
- a rank range of 1 to 1 across weight changes;
- confidence Medium.

The range and the confidence belong to the no-AA variant (`R/02-executive-summary.md:346`).

## Step 3. Answer the decision questions for your app

Write down your answers. The research's model-selection design turns them into a lane (`R/10-recommended-architecture.md:846-856`):
- May audio leave the device: never, with consent, or yes?
- Live captions, notes after the meeting, or both?
- Which languages?
- How many speakers, and when are labels needed?
- What budget per audio hour?
- Which launch countries (consent law: `R/10-recommended-architecture.md:142`)?

## Step 4. Turn lanes into decisions you sign off

- Record each choice as a decision, with its citation and confidence. In this kit that happens in P1.3, in `project/decisions/SPEECH-AND-AI.md`.
- Never edit the research to fit a decision.

## Step 5. Feed the data into the app

| Data | Use | Rule |
|---|---|---|
| `R/data/model-catalog.json` | The model registry and the in-app catalogue | Fields include `model_id`, `deployment` (a list), `languages` (may be free text), `native_diarization`, `max_speakers`, `streaming`, `license_weights`, `commercial_use` (`yes`, `no`, `restricted` or `unknown`) and `lifecycle`. Export no AA-derived value |
| `R/data/scoring/results-noaa.json` | Position bands and evidence chips on model cards | Bands, not ranks or stars (`R/10-recommended-architecture.md:1755-1762`). Presets: `R/10-recommended-architecture.md:1821` |
| `R/data/model-benchmarks.csv` | Measured figures on a model's detail sheet | Drop rows whose evaluator starts with "Artificial Analysis". Columns: `R/workstreams/_AGENT-BRIEF.md:156` |
| Prices | Cost estimator | Show "USD per audio hour, list price, as of {date}" (`R/10-recommended-architecture.md:1761`) |
| Error classes | One error vocabulary for every adapter | `auth`, `plan-state`, `quota`, `rate-limit`, `limit-exceeded`, `unsupported-capability`, `transient`, `model-retired`, `region-denied` (`R/10-recommended-architecture.md:1308`) |

## Step 6. Prove it on your own audio before anything becomes a default

1. Run the **validation gates V1–V13** (`R/10-recommended-architecture.md:1583-1599`). In this kit that is prompt P4.4.
2. Follow the **in-house benchmark protocol** (`R/07-benchmark-analysis.md:1228-1381`). Its pass/fail gates are P12 (`:1371`).
   - Use consented, private recordings of your own meetings.
   - Keep a hold-out set that the vendors have never seen (`R/07-benchmark-analysis.md:128`).
3. Promote a model to a default only if it passes (`R/11-integration-roadmap.md:55-58`).
4. Optionally, add your results as Tier A rows and re-run the pipeline (`R/README.md:65-76`):

```bash
cd research/Speech-to-Text-intelligence
python -I scripts/merge_data.py
python -I scripts/apply_openness.py && python -I scripts/merge_data.py
python -I scripts/derive_scores.py && python -I scripts/score.py
python -I scripts/derive_scores.py --variant noaa --exclude-evaluator "^Artificial Analysis"
python -I scripts/score.py --variant noaa
python -I scripts/derive_scores.py --check        # expect 0 problems
python -I scripts/render_leaderboards.py && python -I scripts/build_matrices.py && python -I scripts/build_tco.py
python -I scripts/build_charts.py && python -I scripts/build_bibliography.py
python -I scripts/assemble_docs.py && python -I scripts/build_html_report.py
```

## Step 7. Keep it fresh

- **Before every release** (gate V13), re-read the prices, limits, lifecycles and licences of every engine you ship.
- **Watch the risk calendar** (`R/11-integration-roadmap.md:326`).
- **Re-run the research** for the blocked vendors, and run a discovery sweep every quarter.
- **Use AA data outside internal decisions** only with AA's written consent.

## Step 8. Clear the counsel items before launch

`R/12-verification-report.md:269-285` lists ten items for a lawyer, including:
- vendor "internal business purposes" clauses;
- holding users' keys in your own server vault;
- pyannote telemetry;
- recording-consent law;
- the AA terms.

Vendor data use: `R/09-pricing-and-licensing.md:600` (AssemblyAI), `:631` (ElevenLabs).

## Example prompts for agents

1. "Using only `research/Speech-to-Text-intelligence/` (the no-AA variant), which engine should transcribe a 90-minute, 6-person English meeting recorded on a mid-range Android phone, if audio may go to the cloud? Cite every claim as `file:line`. Give the pick, the runner-up, the confidence, and the validation gate still to pass."
2. "Read `R/10-recommended-architecture.md:1669-1900` and draft the model-picker screens: card, detail sheet, presets. Show bands and evidence chips, never ranks or AA data. Show dated prices."
3. "Write a read-only script that exports a no-AA registry snapshot from `R/data/model-catalog.json` and `R/data/scoring/results-noaa.json`. Add a test that fails if 'Artificial Analysis' appears in the output."
4. "Before release (gate V13), re-read each shipped engine's pricing, limits, lifecycle and licence pages. Use `curl --ssl-no-revoke`; mark blocked sites 'not re-verified'. Output a dated diff against the research."
