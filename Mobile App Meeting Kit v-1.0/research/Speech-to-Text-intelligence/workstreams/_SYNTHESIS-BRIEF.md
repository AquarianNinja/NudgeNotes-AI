# Synthesis Brief — rules for agents writing the final deliverables

Read this file fully before writing. It complements `_AGENT-BRIEF.md` (integrity rules, evidence tiers, id
conventions — still binding) and the specification `c:\GitHub Repos\NudgeNotes-AI\Meeting Research.md`.

## 1. Audience and tone

Readers are the engineers and product leads who will build the meeting-notes app. Write precise, technical,
scannable Markdown: tables first, short paragraphs, explicit numbers with conditions. No marketing language.
Each deliverable starts with **Key findings** (5–8 bullets), then **Scope and evidence base** (2–4 lines), then
the body, then **Limitations and open questions**, then **Sources used** (source ids, grouped).

## 2. Inputs and precedence (highest first)

1. `workstreams/WS10-audit/<WS>.md` dispositions and each workstream's "Audit corrections (WS10 …)" section —
   these override the original text of the workstream report.
2. Canonical data: `data/model-catalog.json` (one record per underlying model; hosts are `routes`),
   `data/model-benchmarks.csv`, `data/source-registry.csv`, `data/partials/WS09-licenses.csv`.
3. Workstream reports `workstreams/WS*.md` (evidence narrative, contradictions, gaps).
4. Never your own memory for any current fact (research dates 2026-12-12 to 2026-12-14; knowledge cutoff mid-2026).

If a report and the data disagree, open the cited source to resolve it; if unresolved, show both and say why.

## 3. Citations

- Cite with source ids in square brackets, e.g. `[S-WS03-008]`. The full bibliography with URLs is generated as
  `13-bibliography.md` from `data/source-registry.csv`.
- Every leaderboard row and every decision must also carry **one direct URL** to its primary source.
- Every number states its conditions (dataset/subset, metric, evaluator, date) or links a benchmark id
  (`B-WSxx-NNN`) from `data/model-benchmarks.csv`.
- Label evidence tiers (A/B/C/D) in tables. Vendor-reported = Tier C, always.

## 4. Counting and eligibility (spec §11, §13)

- Count **underlying models**, never hosting routes. Only records with `verification_status: official-verified`
  count toward the "30+ cloud" and "10 local" targets. `leaderboard-only` records may appear in a separate
  *provisional* list, clearly marked.
- Retired models are excluded from rankings. Deprecated models may be listed but must show the shutdown date
  and are never recommended for new integration.
- If fewer than the target number qualify for a board, report the shortfall explicitly. Never pad.
- A model is "native diarization" only if official docs or reproducible evidence confirm it.

## 5. Scoring (spec §09) — how every ranking is produced

1. **Writers never compute or type scores.** Every sub-score is computed by `scripts/derive_scores.py` from curated
   comparison groups (`data/scoring/groups/*.json`), scoring tables (`data/scoring/tables/`), checklists and catalog
   rubrics; `scripts/score.py` turns them into ranks, coverage, confidence and sensitivity. Method:
   `01-research-plan.md` §8 and `workstreams/_SCORING-BRIEF.md`; wiring decisions: `data/scoring/wiring-decisions.md`.
2. Take ranks, scores, coverage, confidence, rank ranges and provisional lists **only** from
   `data/scoring/results.json` / `results.md` (all boards) or `results-<board>.*`. The per-criterion evidence behind
   each sub-score is in `data/scoring/derived/<board>--<criterion>.csv` (group, value, best, benchmark id) — cite those
   benchmark ids. Do not hand-edit results. If a result looks wrong, report it to the coordinator; do not "fix" it in text.
3. **Artificial Analysis data terms** (`data/scoring/wiring-decisions.md`): AA rows are internal-use only. Every table or
   chart that uses AA rows carries "Source: Artificial Analysis (artificialanalysis.ai)" and an internal-use note. Also
   report the **no-AA variant** (`results-noaa.*`) next to each board: say which ranks change materially. Nothing in
   the model-selection UX or presets may rely on AA numbers without AA's written consent.
4. In the deliverable, show for each ranked model: rank, model, developer, deployment, score, confidence,
   rank range (p5–p95), the 2–3 decisive evidence points with tiers, the main weakness, and one primary URL.
   List provisional models separately below the ranked table with the provisional reason.
5. Report the sensitivity analysis: Spearman ρ(H0, R1), models with wide rank ranges, stress-set rank changes, and the
   no-AA comparison. Name criteria that have no evidence for a board (e.g. diarization overlap) as gaps; never as zero.
6. Report shortfalls against the spec targets (30+ cloud, 10 local, 10 real-time, 10 diarization) honestly.

## 6. Charts and diagrams

- Existing charts: `charts/CHARTS.md` (each `.svg` has a table view in `charts/data/<name>.csv`). Rank-stability
  charts `charts/r-<board>.svg` are generated after scoring by the coordinator — you may reference that path.
- Embed with `![Title](charts/<name>.svg)` and always add the key rows as a Markdown table or link the CSV.
- Never place measurements from different evaluators/benchmarks on one quantitative chart or in one ranked
  column without labelling the condition.
- Architecture/sequence/data-flow diagrams: Mermaid code blocks (```mermaid). Keep them readable (≤ 25 nodes).

## 7. File ownership and robustness

- Write only the files named in your task. Write incrementally (skeleton first, then fill) — sessions can end
  without warning.
- Do not write production application code. Interface sketches as tables or JSON schemas are fine.
- Never claim that a benchmark, installation, device test or security audit was performed by this programme.
