"""Multi-dimensional ranking model with missing-data handling, confidence and sensitivity analysis.

Inputs:  data/scoring/boards.json            board definitions and weight sets
         data/scoring/inputs/*.csv            board,model_id,criterion,score,tier,evidence,rationale
Outputs: data/scoring/results.json, data/scoring/results.md   (all boards)
         data/scoring/results-<board>.md                       (with --board <name>; for synthesis previews)
         --variant <name>: read data/scoring/inputs-<name>/ and write results[-<board>]-<name>.json/md

Method (01-research-plan.md §8):
  score(m)      = Σ_c w_c · s_c / Σ_c w_c   over criteria c with evidence  (renormalised; missing ≠ 0)
  coverage(m)   = Σ_{c with evidence} w_c / 100
  confidence(m) = coverage · (Σ w_c · tier_factor_c / Σ w_c)
  provisional   if coverage < threshold (default 0.70) — listed below ranked entries, never interleaved
  sensitivity   rank under H0, R1, stress sets (+15 points to one criterion, renormalised) and N Dirichlet
                samples centred on R1 (α = concentration · w_R1/100); report 5th–95th percentile rank and the
                Spearman rank correlation between H0 and R1.
Eligibility (boards.json "eligibility", see scripts/common.py): rows for models outside a board's scope, retired
models or unverified identities are rejected and reported; `leaderboard-only` identities are always provisional.
Rows from data/scoring/inputs/derived--*.csv (computed by scripts/derive_scores.py) take precedence over any
hand-written row for the same (board, model, criterion); the duplicate is reported.
Standard library only. Run:  python -I scripts/score.py
"""
from __future__ import annotations

import csv
import glob
import json
import os
import random
import statistics
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
from common import eligibility, load_catalog  # noqa: E402

ROOT = os.path.dirname(HERE)
SC = os.path.join(ROOT, "data", "scoring")
# --variant <name>: score data/scoring/inputs-<name>/ (written by derive_scores.py --variant) into results[-board]-<name>.*
VARIANT = sys.argv[sys.argv.index("--variant") + 1] if "--variant" in sys.argv else ""


def load():
    with open(os.path.join(SC, "boards.json"), encoding="utf-8") as f:
        cfg = json.load(f)
    rows = []
    inputs_dir = "inputs-" + VARIANT if VARIANT else "inputs"
    paths = sorted(glob.glob(os.path.join(SC, inputs_dir, "*.csv")))
    legacy = os.path.join(SC, "scoring-inputs.csv")
    if os.path.exists(legacy):
        paths.append(legacy)
    for path in paths:
        with open(path, encoding="utf-8-sig", newline="") as f:
            for r in csv.DictReader(f):
                if not r.get("board") or not r.get("model_id") or (r.get("score") or "").strip() == "":
                    continue
                r["_file"] = os.path.basename(path)
                r["_derived"] = os.path.basename(path).startswith("derived--")
                rows.append(r)
    # derived rows first so that they win over hand-written duplicates
    rows.sort(key=lambda r: (not r["_derived"], r["_file"]))
    return cfg, rows


def validate_weights(cfg) -> list[str]:
    errs = []
    for b, spec in cfg["boards"].items():
        for name, w in spec["weights"].items():
            if abs(sum(w.values()) - 100) > 1e-9:
                errs.append(f"{b}/{name} sums to {sum(w.values())}")
            extra = set(w) - set(spec["criteria"])
            if extra:
                errs.append(f"{b}/{name} has unknown criteria {extra}")
    return errs


def stress_sets(spec):
    base = spec["weights"]["R1"]
    out = {}
    for label, crit in spec.get("stress", {}).items():
        w = dict(base)
        w[crit] = w.get(crit, 0) + 15
        tot = sum(w.values())
        out[label] = {k: v * 100 / tot for k, v in w.items()}
    return out


def score_models(data, weights, tier_factor):
    res = {}
    for mid, crits in data.items():
        num = den = tf = 0.0
        for c, w in weights.items():
            if c in crits:
                s, tier = crits[c]
                num += w * s
                den += w
                tf += w * tier_factor.get(tier, 0.0)
        if den == 0:
            continue
        res[mid] = {"score": num / den, "coverage": den / 100.0, "tier_mean": tf / den,
                    "confidence": (den / 100.0) * (tf / den)}
    return res


def rank(res, threshold, forced=frozenset()):
    ok = lambda m: res[m]["coverage"] >= threshold and m not in forced
    ranked = sorted([m for m in res if ok(m)], key=lambda m: (-res[m]["score"], m))
    prov = sorted([m for m in res if not ok(m)], key=lambda m: (-res[m]["score"], m))
    return ranked, prov


def spearman(a: list[str], b: list[str]) -> float | None:
    common = [m for m in a if m in b]
    n = len(common)
    if n < 3:
        return None
    ra = {m: i for i, m in enumerate([x for x in a if x in common])}
    rb = {m: i for i, m in enumerate([x for x in b if x in common])}
    d2 = sum((ra[m] - rb[m]) ** 2 for m in common)
    return 1 - 6 * d2 / (n * (n * n - 1))


def dirichlet(rng, alphas):
    xs = [rng.gammavariate(a, 1.0) for a in alphas]
    s = sum(xs)
    return [x / s for x in xs]


def label(conf, bands):
    return "High" if conf >= bands["High"] else ("Medium" if conf >= bands["Medium"] else "Low")


def main() -> int:
    cfg, rows = load()
    catalog = load_catalog()
    errs = validate_weights(cfg)
    if errs:
        print("WEIGHT ERRORS:", *errs, sep="\n  ")
        return 1
    tier_factor = cfg["tier_factor"]
    thr = cfg["provisional_coverage_threshold"]
    results = {"method": __doc__.strip().splitlines()[0], "boards": {}}
    md = ["# Scoring results (generated by `scripts/score.py` — do not edit by hand)\n",
          f"Coverage threshold for ranking: {thr:.0%}. Confidence = coverage × mean evidence-tier factor "
          f"(A 1.0 · B 0.85 · C 0.6 · D 0.35 · U 0). Rank range = 5th–95th percentile over "
          f"{cfg['dirichlet_samples']} Dirichlet weight samples around R1.\n"]
    problems = []
    only = None
    if "--board" in sys.argv:
        only = set(sys.argv[sys.argv.index("--board") + 1].split(","))
    for b, spec in cfg["boards"].items():
        if only and b not in only:
            continue
        data: dict[str, dict] = {}
        rationale: dict[str, dict] = {}
        forced: dict[str, str] = {}
        seen_src: dict[tuple, str] = {}
        espec = spec.get("eligibility")
        for r in rows:
            if r["board"] != b:
                continue
            mid = r["model_id"].strip().lower()
            r["model_id"] = mid
            st, why = eligibility(catalog.get(mid), espec) if espec is not None else ("eligible", "")
            if st == "excluded":
                problems.append(f"{b}: {mid} rejected ({why})")
                continue
            if st == "provisional":
                forced[mid] = why
            key = (mid, r["criterion"].strip())
            if key in seen_src:
                problems.append(f"{b}: duplicate row for {mid}/{key[1]} in {r['_file']} ignored (kept {seen_src[key]})")
                continue
            seen_src[key] = r["_file"]
            c = r["criterion"].strip()
            if c not in spec["criteria"]:
                problems.append(f"{b}: unknown criterion '{c}' for {r['model_id']}")
                continue
            s = float(r["score"])
            if not 0 <= s <= 10:
                problems.append(f"{b}: score out of range {s} for {r['model_id']}/{c}")
                continue
            tier = (r.get("tier") or "U").strip().upper()[:1] or "U"
            data.setdefault(r["model_id"], {})[c] = (s, tier)
            rationale.setdefault(r["model_id"], {})[c] = {"score": s, "tier": tier, "evidence": r.get("evidence", ""),
                                                          "rationale": r.get("rationale", "")}
        if not data:
            continue
        for mid, crits in data.items():
            missing = [c for c in spec.get("required", []) if c not in crits]
            if missing and mid not in forced:
                forced[mid] = "no evidence for required criterion " + ", ".join(missing)
        sets = dict(spec["weights"])
        sets.update(stress_sets(spec))
        per_set = {}
        for name, w in sets.items():
            res = score_models(data, w, tier_factor)
            per_set[name] = (res, *rank(res, thr, frozenset(forced)))
        base_res, base_rank, base_prov = per_set["R1"]
        # Dirichlet sensitivity (ranked models only, ranking within the R1-eligible set).
        # RNG is seeded per board so a --board preview reproduces the full run exactly.
        rng = random.Random(f"{cfg['seed']}-{b}")
        crits = list(spec["weights"]["R1"].keys())
        alphas = [max(1e-3, cfg["dirichlet_concentration"] * spec["weights"]["R1"][c] / 100) for c in crits]
        ranks_samples = {m: [] for m in base_rank}
        for _ in range(cfg["dirichlet_samples"]):
            wv = dirichlet(rng, alphas)
            w = {c: 100 * x for c, x in zip(crits, wv)}
            res = score_models({m: data[m] for m in base_rank}, w, tier_factor)
            order = sorted(res, key=lambda m: (-res[m]["score"], m))
            for i, m in enumerate(order):
                ranks_samples[m].append(i + 1)
        board_out = {"title": spec["title"], "weights": sets, "ranked": [], "provisional": []}
        h0_rank = per_set["H0"][1] if "H0" in per_set else None
        rho = spearman(h0_rank, base_rank) if h0_rank else None
        board_out["spearman_H0_vs_R1"] = rho
        md.append(f"\n## {spec['title']}  (`{b}`)\n")
        md.append("Weights R1: " + ", ".join(f"{k} {v}%" for k, v in spec["weights"]["R1"].items()) +
                  (f" · Spearman ρ(H0, R1) = {rho:.3f}" if rho is not None else "") + "\n")
        hdr = "| Rank | Model | Score (0–10) | Coverage | Confidence | Rank range p5–p95 |"
        alt_names = [n for n in sets if n != "R1"]
        hdr += "".join(f" {n} rank |" for n in alt_names) + " Flags |"
        md.append(hdr)
        md.append("|" + "---|" * (7 + len(alt_names)))

        def flags(mid):
            m = catalog.get(mid) or {}
            out = []
            life = (m.get("lifecycle") or "unknown")
            if life.lower() not in ("ga",):
                out.append(life)
            if life.lower() == "deprecated" and m.get("deprecation_notes"):
                out[-1] = "deprecated: " + str(m["deprecation_notes"])[:80]
            if mid in forced:
                out.append(forced[mid])
            return out

        def meta(mid):
            m = catalog.get(mid) or {}
            return {"name": m.get("name"), "developer": m.get("developer"), "lifecycle": m.get("lifecycle"),
                    "verification_status": m.get("verification_status"), "flags": flags(mid)}
        for i, m in enumerate(base_rank):
            r = base_res[m]
            samples = sorted(ranks_samples[m])
            p5 = samples[int(0.05 * (len(samples) - 1))]
            p95 = samples[int(0.95 * (len(samples) - 1))]
            alts = {}
            for n in alt_names:
                rr = per_set[n][1]
                alts[n] = rr.index(m) + 1 if m in rr else None
            entry = {"rank": i + 1, "model_id": m, **{k: round(v, 4) for k, v in r.items()},
                     "confidence_label": label(r["confidence"], cfg["confidence_bands"]),
                     "rank_p5": p5, "rank_p95": p95, "rank_median": statistics.median(samples),
                     "alt_ranks": alts, "criteria": rationale[m], **meta(m)}
            board_out["ranked"].append(entry)
            md.append(f"| {i+1} | `{m}` | {r['score']:.2f} | {r['coverage']:.0%} | {entry['confidence_label']} "
                      f"({r['confidence']:.2f}) | {p5}–{p95} |" + "".join(f" {alts[n] if alts[n] else '—'} |" for n in alt_names)
                      + f" {'; '.join(entry['flags']) or '—'} |")
        if base_prov:
            md.append(f"\n**Provisional (coverage < {thr:.0%} or identity not officially verified; not ranked against "
                      f"the table above):** " +
                      ", ".join(f"`{m}` ({base_res[m]['score']:.2f}, cov {base_res[m]['coverage']:.0%}"
                                + (f"; {forced[m]}" if m in forced else "") + ")" for m in base_prov))
            for m in base_prov:
                r = base_res[m]
                board_out["provisional"].append({"model_id": m, **{k: round(v, 4) for k, v in r.items()},
                                                 "confidence_label": label(r["confidence"], cfg["confidence_bands"]),
                                                 "provisional_reason": forced.get(m) or f"coverage {r['coverage']:.0%} < {thr:.0%}",
                                                 "criteria": rationale[m], **meta(m)})
        results["boards"][b] = board_out
    if problems:
        md.append("\n## Input problems\n")
        md += [f"- {p}" for p in problems]
    suffix = ("-" + "-".join(sorted(only))) if only else ""
    if VARIANT:
        suffix += "-" + VARIANT
    with open(os.path.join(SC, f"results{suffix}.json"), "w", encoding="utf-8") as f:
        json.dump(results, f, indent=2)
    with open(os.path.join(SC, f"results{suffix}.md"), "w", encoding="utf-8") as f:
        f.write("\n".join(md) + "\n")
    print(f"boards scored: {len(results['boards'])}; problems: {len(problems)}")
    for p in problems[:20]:
        print("  ", p)
    return 0


if __name__ == "__main__":
    sys.exit(main())
