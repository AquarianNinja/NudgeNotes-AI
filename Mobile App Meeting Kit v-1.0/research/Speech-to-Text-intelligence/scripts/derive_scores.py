"""Deterministic criterion sub-scores for every ranking board (01-research-plan.md §8.3; validation test VT-10).

Every sub-score that feeds scripts/score.py is computed here from curated, auditable inputs — never typed in by
hand. Four source types exist (configured per board and criterion under "board_criteria" in the group files):

  groups          comparison groups of benchmark rows (data/model-benchmarks.csv). A group = one evaluator, one
                  dataset/subset, one normaliser, one metric definition, so values inside a group are comparable
                  and values across groups never are. Per group:
                     ratio : s_g = 10 * best_g / v  (lower is better)   or  10 * v / best_g  (higher is better)
                     log2  : s_g = max(0, 10 - k * |log2(v / best_g)|)  (k = 2: twice as slow -> 8)
                     bands : first band [bound, score] with v < bound (lower) / v >= bound (higher), else `else`
                     pct   : rank percentile among catalogued models in the group (best 10, worst 0)
                  criterion = sum_g r_g * t_g * s_g / sum_g r_g * t_g  (r = meeting-relevance weight of the group,
                  t = evidence-tier factor of the row used). best_g is taken over all catalogued models in the
                  group, so a model gets the same s_g on every board. Groups with < min_models catalogued models
                  do not contribute. Several rows of one model in one group (e.g. hosting routes): route_policy
                  "best" (default; route logged) or "median".
  table           a curated value per model (data/scoring/tables/<name>.csv: model_id,value,tier,evidence,note),
                  e.g. effective meeting price in USD/h. Scored with log2/ratio/bands against the best value among
                  board-eligible models (cheapest price = 10).
  checklist       curated yes/no/unknown items per model (data/scoring/tables/<name>.csv:
                  model_id,item,status,tier,evidence,note). score = 10 * yes / (yes + no); unknown and n/a items
                  are excluded from the denominator; fewer than `min_items` assessed items -> no score.
  catalog-rubric  documented capability rubric over catalog fields (attribution readiness, code-switching,
                  streaming capability, local footprint bands). Always Tier C (vendor/official documentation).

A criterion may list several sources; "combine": "first" (default) takes the first source that yields a value
for the model, "mean" averages the available sources, "sum" adds them (each source may carry "scale", e.g. 0.4)
and clips at 10 — used for attribution readiness = documented capability (max 6) + up to 4 points from the
measured diarization-quality percentile, so an unmeasured model can never outrank a well-measured one.
Missing evidence is never scored as zero: the model simply has no row for that criterion.

A groups-source selects groups by id ("groups": [...]) and/or by tag ("tags": [...]; every group carrying any of
the tags). A group may carry "weight_multiplier" (default 1) to down-weight secondary evidence (e.g. partial-
transcript WER inside a streaming-accuracy criterion). Tables may use transform "identity" (score = value).
Group files: data/scoring/groups.json and/or data/scoring/groups/*.json (groups concatenated; board_criteria
merged — a later file appends groups to an existing groups-source of the same board/criterion).
Outputs: data/scoring/derived/groups/<group_id>.csv, data/scoring/derived/<board>--<criterion>.csv,
         data/scoring/inputs/derived--<board>--<criterion>.csv (consumed by score.py), derived/derive-report.md
Usage:   python -I scripts/derive_scores.py                      compute everything
         python -I scripts/derive_scores.py --inventory          write derived/benchmark-inventory.csv
         python -I scripts/derive_scores.py --eligible <board>   list catalog models eligible for a board
         python -I scripts/derive_scores.py --preview <group>    print the rows a group selects
         python -I scripts/derive_scores.py --check              validate configuration, write nothing
         python -I scripts/derive_scores.py --variant noaa --exclude-evaluator "^Artificial Analysis"
                                                                  sensitivity run without AA rows (inputs-noaa/, derived-noaa/)
         add --groups <file-or-dir> to use other group definitions (tests)
"""
from __future__ import annotations

import csv
import glob
import math
import os
import re
import statistics
import sys
from collections import Counter, defaultdict

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
from common import (SC, TIER_FACTOR, eligibility, fnum, load_bench, load_catalog, load_json,  # noqa: E402
                    read_csv, tier_from_factor, tier_letter)

DER = os.path.join(SC, "derived")
TABLES = os.path.join(SC, "tables")
FIELDS = ["benchmark_id", "model_id", "model_revision", "dataset", "subset", "condition", "metric", "value",
          "unit", "lower_is_better", "normalization", "evaluator", "hardware", "eval_date", "tier", "source_id",
          "notes"]
DEFAULT_RW = {1: 1.0, 2: 0.8, 3: 0.6, 4: 0.3}


# ----------------------------------------------------------------------------------------- configuration
def load_config(path_arg: str | None):
    if path_arg:
        paths = sorted(glob.glob(os.path.join(path_arg, "*.json"))) if os.path.isdir(path_arg) else [path_arg]
    else:
        paths = ([os.path.join(SC, "groups.json")] if os.path.exists(os.path.join(SC, "groups.json")) else []) + \
                sorted(glob.glob(os.path.join(SC, "groups", "*.json")))
    cfg = {"relevance_weights": None, "min_models": None, "min_items": None, "groups": [], "board_criteria": {},
           "tag_vocabulary": [], "_files": paths}
    for p in paths:
        part = load_json(p)
        for k in ("relevance_weights", "min_models", "min_items"):
            if part.get(k) is not None:
                cfg[k] = part[k]
        cfg["tag_vocabulary"] += [t for t in part.get("tag_vocabulary", []) if t not in cfg["tag_vocabulary"]]
        for g in part.get("groups", []):
            g = dict(g)
            g["_file"] = os.path.basename(p)
            cfg["groups"].append(g)
        for b, crits in (part.get("board_criteria") or {}).items():
            for c, spec in crits.items():
                srcs = normalise_sources(spec)
                cur = cfg["board_criteria"].setdefault(b, {}).setdefault(c, {"sources": [], "combine": "first"})
                if spec.get("combine"):
                    cur["combine"] = spec["combine"]
                for s in srcs:
                    same = [x for x in cur["sources"] if x["type"] == "groups" == s["type"] and not x.get("tags")
                            and not s.get("tags") and x.get("transform", "ratio") == s.get("transform", "ratio")
                            and x.get("scale") == s.get("scale")]
                    if same:
                        same[0]["groups"] += [gid for gid in s["groups"] if gid not in same[0]["groups"]]
                    else:
                        cur["sources"].append(s)
    cfg["relevance_weights"] = {int(k): v for k, v in (cfg["relevance_weights"] or DEFAULT_RW).items()}
    cfg["min_models"] = cfg["min_models"] or 3
    cfg["min_items"] = cfg["min_items"] or 5
    return cfg


def normalise_sources(spec: dict) -> list[dict]:
    if "sources" in spec:
        return [dict(s) for s in spec["sources"]]
    if "groups" in spec:   # shorthand: {"transform": .., "groups": [..]}
        s = dict(spec)
        s["type"] = "groups"
        s.pop("combine", None)
        return [s]
    raise ValueError(f"criterion spec without sources: {spec}")


# ----------------------------------------------------------------------------------------- groups
def compile_clause(clause: dict):
    out = {}
    for k, v in clause.items():
        if k == "benchmark_ids":
            out[k] = set(v)
        elif k in FIELDS:
            out[k] = re.compile(v, re.I)
        else:
            raise ValueError(f"unknown filter field '{k}'")
    return out


def row_matches(r: dict, clause: dict) -> bool:
    for k, v in clause.items():
        if k == "benchmark_ids":
            if r["benchmark_id"] not in v:
                return False
        elif not v.search(r.get(k) or ""):
            return False
    return True


def select_rows(bench, g):
    inc = [compile_clause(c) for c in g.get("include", [])]
    exc = [compile_clause(c) for c in g.get("exclude", [])]
    return [r for r in bench if any(row_matches(r, c) for c in inc) and not any(row_matches(r, c) for c in exc)]


def group_table(g, rows, catalog, min_models, problems):
    gid = g["group_id"]
    lower = g.get("direction", "lower") == "lower"
    units = Counter((r.get("unit") or "").strip() for r in rows)
    exp_unit = g.get("expected_unit")
    if exp_unit is not None:
        bad = [u for u in units if u != exp_unit]
        if bad:
            problems.append(f"group {gid}: unexpected units {bad} (expected '{exp_unit}') — those rows dropped")
            rows = [r for r in rows if (r.get("unit") or "").strip() == exp_unit]
    elif len(units) > 1:
        problems.append(f"group {gid}: mixed units {dict(units)} — set expected_unit")
    metrics = Counter(r["metric"] for r in rows)
    if len(metrics) > 1:
        problems.append(f"group {gid}: mixes metrics {dict(metrics)}")
    by_model = defaultdict(list)
    for r in rows:
        v = fnum(r["value"])
        if v is None:
            problems.append(f"group {gid}: non-numeric value '{r['value']}' in {r['benchmark_id']} — skipped")
            continue
        if v < 0 or (v == 0 and lower):
            # a zero error rate makes best/v undefined; a measured 0 on a higher-is-better metric is a real 0 and is kept
            problems.append(f"group {gid}: value {v} in {r['benchmark_id']} — skipped (ratio undefined)")
            continue
        by_model[r["model_id"]].append((v, r))
    for mid, vals in by_model.items():
        ds = {(r["dataset"], r["subset"]) for _, r in vals}
        if len(ds) > 1 and not g.get("allow_mixed_subsets"):
            problems.append(f"group {gid}: {mid} has rows from {len(ds)} dataset/subset combinations "
                            f"{sorted(ds)[:3]} — a group must hold one dataset+subset (routes may differ)")
    policy = g.get("route_policy", "best")
    per = {}
    for mid, vals in by_model.items():
        if policy == "median":
            v = statistics.median(x for x, _ in vals)
            chosen = min(vals, key=lambda t: abs(t[0] - v))[1]
        else:
            v, chosen = (min if lower else max)(vals, key=lambda t: t[0])
        per[mid] = {"value": v, "row": chosen, "n_rows": len(vals), "all_ids": [r["benchmark_id"] for _, r in vals]}
    cat_models = [m for m in per if m in catalog]
    contributes = len(cat_models) >= min_models
    if per:
        pool = cat_models if cat_models else list(per)
        best = (min if lower else max)(per[m]["value"] for m in pool)
        order = sorted(pool, key=lambda m: per[m]["value"], reverse=not lower)
        n = len(order)
        for m, e in per.items():
            v = e["value"]
            e["best"] = best
            if lower:
                e["ratio"] = min(10.0, 10 * best / v)
                e["log2"] = abs(math.log2(v / best))
            else:
                e["ratio"] = min(10.0, 10 * v / best) if best > 0 else 0.0
                e["log2"] = abs(math.log2(v / best)) if v > 0 and best > 0 else float("inf")
            e["pct"] = 10 * (1 - order.index(m) / (n - 1)) if (m in order and n > 1) else None
    info = {"rows": len(rows), "models": len(per), "catalog_models": len(cat_models), "units": dict(units),
            "contributes": contributes, "file": g.get("_file")}
    return per, contributes, info


def band_score(spec, v, lower=True):
    s = spec.get("else", 1)
    for bound, score in spec["bands"]:
        if (v < bound) if lower else (v >= bound):
            return score
    return s


def transform(spec, value, best, lower=True, pct=None):
    t = spec.get("transform", "ratio")
    if t == "ratio":
        if lower:
            s = 10 * best / value if value > 0 and best > 0 else None
        else:
            s = 10 * value / best if value >= 0 and best > 0 else None
    elif t == "log2":
        if value > 0 and best > 0:
            s = max(0.0, 10 - spec.get("k", 2) * abs(math.log2(value / best)))
        else:
            s = 0.0 if (not lower and value == 0 and best > 0) else None
    elif t == "bands":
        s = band_score(spec, value, lower)
    elif t == "pct":
        s = pct
    else:
        raise ValueError(f"unknown transform {t}")
    return None if s is None else max(0.0, min(10.0, s))


# ----------------------------------------------------------------------------------------- catalog rubrics
def _band(v, bounds):  # bounds: list of (upper_bound, score) ascending
    for ub, sc in bounds:
        if v <= ub:
            return sc
    return 1


def rubric(name, m):
    """Return (score, note) or None. Documented-capability rubrics (Tier C); see 01-research-plan.md §8.3."""
    if name == "attribution":
        nd = str(m.get("native_diarization") or "").lower()
        ts = str(m.get("timestamps") or "").lower()
        if nd not in ("yes", "no") and ts in ("", "none", "unknown"):
            return None
        if nd == "yes":
            s = 6 if ts == "word" else 5
            return s, f"native diarization documented; timestamps={ts or 'unknown'} (documented capability)"
        if ts == "word":
            return 4, "no native diarization; word timestamps allow external diarization + alignment"
        if ts == "segment":
            return 2, "no native diarization; segment timestamps only"
        if nd == "no":
            return 1, f"no native diarization; timestamps={ts or 'unknown'}"
        return None
    if name == "code_switching":
        cs = str(m.get("code_switching") or "").lower()
        table = {"documented": 6, "claimed": 4, "not-supported": 1}
        return (table[cs], f"code_switching={cs} (documentation, not measured)") if cs in table else None
    if name == "streaming_capability":
        st = str(m.get("streaming") or "").lower()
        table = {"native": 10, "simulated": 5, "none": 1}
        return (table[st], f"streaming={st} (documented capability)") if st in table else None
    if name == "footprint":
        loc = m.get("local") or {}
        bands, notes = [], []
        ram = fnum(loc.get("ram_gb"))
        if ram is not None and ram > 0:
            bands.append(_band(ram, [(1, 10), (2, 8), (4, 6), (8, 4), (16, 2)]))
            notes.append(f"RAM {ram:g} GB")
        disk = fnum(loc.get("disk_size_mb"))
        if disk is not None and disk > 0:
            bands.append(_band(disk / 1024, [(0.25, 10), (0.5, 8), (1, 6), (2, 4), (4, 2)]))
            notes.append(f"disk {disk:g} MB")
        if not bands:
            return None
        return sum(bands) / len(bands), "footprint bands: " + ", ".join(notes)
    raise ValueError(f"unknown rubric {name}")


# ----------------------------------------------------------------------------------------- tables
def load_table(name, problems):
    """tables/<name>.csv plus every tables/<name>.d/*.csv (shards written in parallel by different agents)."""
    paths = ([os.path.join(TABLES, f"{name}.csv")] if os.path.exists(os.path.join(TABLES, f"{name}.csv")) else []) + \
        sorted(glob.glob(os.path.join(TABLES, f"{name}.d", "*.csv")))
    if not paths:
        problems.append(f"table {name}: no file data/scoring/tables/{name}.csv or tables/{name}.d/*.csv")
        return []
    rows = []
    for p in paths:
        rows += read_csv(p)
    return rows


def table_values(name, problems):
    out = {}
    for r in load_table(name, problems):
        mid = (r.get("model_id") or "").strip().lower()
        v = fnum(r.get("value"))
        if not mid or v is None:
            if mid and (r.get("value") or "").strip():
                problems.append(f"table {name}: non-numeric value '{r.get('value')}' for {mid} — skipped")
            continue
        if mid in out:
            problems.append(f"table {name}: duplicate model {mid} — first kept")
            continue
        out[mid] = {"value": v, "tier": tier_letter(r.get("tier")), "evidence": r.get("evidence", ""),
                    "note": r.get("note", "")}
    return out


def checklist_values(name, min_items, problems):
    items = defaultdict(list)
    for r in load_table(name, problems):
        mid = (r.get("model_id") or "").strip().lower()
        st = (r.get("status") or "").strip().lower()
        if not mid:
            continue
        if st not in ("yes", "no", "unknown", "n/a", "na"):
            problems.append(f"checklist {name}: bad status '{st}' for {mid}/{r.get('item')}")
            continue
        items[mid].append(r)
    out = {}
    for mid, rows in items.items():
        dup = [k for k, n in Counter(r.get("item") for r in rows).items() if n > 1]
        if dup:
            problems.append(f"checklist {name}: duplicate items {dup} for {mid}")
        yes = [r for r in rows if r["status"].strip().lower() == "yes"]
        no = [r for r in rows if r["status"].strip().lower() == "no"]
        assessed = yes + no
        if len(assessed) < min_items:
            continue
        tf = sum(TIER_FACTOR[tier_letter(r.get("tier"))] for r in assessed) / len(assessed)
        ev = ";".join(sorted({e for r in assessed for e in re.split(r"[;\s]+", r.get("evidence") or "") if e}))
        out[mid] = {"score": 10 * len(yes) / len(assessed), "tier": tier_from_factor(tf), "evidence": ev,
                    "note": f"{len(yes)}/{len(assessed)} checklist items met ({len(rows) - len(assessed)} unknown/n.a.)"}
    return out


# ----------------------------------------------------------------------------------------- main
def inventory(bench, catalog):
    key = lambda r: (r["evaluator"], r["dataset"], r["subset"], r["metric"], r["unit"], r["normalization"])
    agg = defaultdict(list)
    for r in bench:
        agg[key(r)].append(r)
    os.makedirs(DER, exist_ok=True)
    out = os.path.join(DER, "benchmark-inventory.csv")
    with open(out, "w", encoding="utf-8", newline="") as f:
        w = csv.writer(f)
        w.writerow(["evaluator", "dataset", "subset", "metric", "unit", "normalization", "n_rows", "n_models",
                    "n_catalog_models", "tiers", "workstreams", "source_ids", "eval_dates", "min", "max",
                    "condition_examples", "example_benchmark_ids"])
        for k, rows in sorted(agg.items(), key=lambda kv: -len(kv[1])):
            vals = [x for x in (fnum(r["value"]) for r in rows) if x is not None]
            models = {r["model_id"] for r in rows}
            w.writerow([*k, len(rows), len(models), len(models & set(catalog)),
                        ";".join(sorted({r["tier"] for r in rows})),
                        ";".join(sorted({r["benchmark_id"].split("-")[1] for r in rows if r["benchmark_id"].count("-") >= 2})),
                        ";".join(sorted({r["source_id"] for r in rows}))[:300],
                        ";".join(sorted({r["eval_date"] for r in rows if r["eval_date"]}))[:120],
                        min(vals) if vals else "", max(vals) if vals else "",
                        " || ".join(sorted({r["condition"][:90] for r in rows})[:3]),
                        ";".join(r["benchmark_id"] for r in rows[:4])])
    print(f"inventory: {len(agg)} distinct (evaluator, dataset, subset, metric, unit, normalization) keys -> {out}")


def main() -> int:
    global DER
    catalog = load_catalog()
    bench = load_bench()
    # --variant <name> --exclude-evaluator <regex>: sensitivity run without one evaluator family (e.g. the
    # no-AA variant required by the Artificial Analysis data terms); outputs go to derived-<name>/ and inputs-<name>/
    variant = sys.argv[sys.argv.index("--variant") + 1] if "--variant" in sys.argv else ""
    inputs_dir = os.path.join(SC, "inputs-" + variant if variant else "inputs")
    if variant:
        DER = os.path.join(SC, "derived-" + variant)
    if "--exclude-evaluator" in sys.argv:
        rx = re.compile(sys.argv[sys.argv.index("--exclude-evaluator") + 1])
        before = len(bench)
        bench = [r for r in bench if not rx.search(r.get("evaluator") or "")]
        print(f"excluded {before - len(bench)} benchmark rows whose evaluator matches {rx.pattern!r}")
    boards = load_json(os.path.join(SC, "boards.json"))["boards"]
    if "--inventory" in sys.argv:
        inventory(bench, catalog)
        return 0
    if "--eligible" in sys.argv:
        b = sys.argv[sys.argv.index("--eligible") + 1]
        for mid, m in sorted(catalog.items()):
            st, why = eligibility(m, boards[b].get("eligibility"))
            if st != "excluded":
                print(f"{st:11s} {mid} | {m.get('name')} | lifecycle={m.get('lifecycle')} | {why}")
        return 0
    cfg = load_config(sys.argv[sys.argv.index("--groups") + 1] if "--groups" in sys.argv else None)
    rw, min_models = cfg["relevance_weights"], cfg["min_models"]
    groups = {}
    problems: list[str] = []
    for g in cfg["groups"]:
        if g["group_id"] in groups:
            problems.append(f"duplicate group_id {g['group_id']} ({g['_file']} and {groups[g['group_id']]['_file']})")
        groups[g["group_id"]] = g
    for b, crits in cfg["board_criteria"].items():
        if b not in boards:
            problems.append(f"board_criteria: unknown board {b}")
            continue
        for c, spec in crits.items():
            if c not in boards[b]["criteria"]:
                problems.append(f"board_criteria: board {b} has no criterion '{c}'")
            for s in spec["sources"]:
                for gid in s.get("groups", []):
                    if gid not in groups:
                        problems.append(f"board_criteria: {b}/{c} references unknown group {gid}")
    known_tags = set(cfg.get("tag_vocabulary") or [])
    for g in groups.values():
        unk = set(g.get("tags", [])) - known_tags if known_tags else set()
        if unk:
            problems.append(f"group {g['group_id']}: unknown tags {sorted(unk)}")
        if not g.get("tags"):
            problems.append(f"group {g['group_id']}: has no tags (it will not feed any criterion)")
    for b, crits in cfg["board_criteria"].items():
        for c, spec in crits.items():
            for s_ in spec["sources"]:
                for t in s_.get("tags", []):
                    if not any(t in g.get("tags", []) for g in groups.values()):
                        problems.append(f"board_criteria: {b}/{c} tag '{t}' matches no group yet")
    if "--preview" in sys.argv:
        gid = sys.argv[sys.argv.index("--preview") + 1]
        per, _, info = group_table(groups[gid], select_rows(bench, groups[gid]), catalog, min_models, problems)
        print(gid, info)
        lower = groups[gid].get("direction", "lower") == "lower"
        for mid, e in sorted(per.items(), key=lambda kv: kv[1]["value"], reverse=not lower):
            r = e["row"]
            print(f"  {e['value']:>10.4g}  s={e['ratio']:.2f}  {'cat   ' if mid in catalog else 'ORPHAN'}  {mid}  "
                  f"[{r['benchmark_id']}; n={e['n_rows']}; {r['tier']}] {r['condition'][:70]}")
        for p in problems:
            print("PROBLEM:", p)
        return 0

    if "--uncovered" in sys.argv or "--overlaps" in sys.argv:
        member = defaultdict(list)
        for gid, g in groups.items():
            for r in select_rows(bench, g):
                member[r["benchmark_id"]].append(gid)
        if "--overlaps" in sys.argv:
            n = 0
            for bid, gids in sorted(member.items()):
                for i in range(len(gids)):
                    for j in range(i + 1, len(gids)):
                        if set(groups[gids[i]].get("tags", [])) & set(groups[gids[j]].get("tags", [])):
                            n += 1
                            print(f"{bid}: {gids[i]} & {gids[j]} share tags {sorted(set(groups[gids[i]].get('tags', [])) & set(groups[gids[j]].get('tags', [])))}")
            print(f"{n} overlapping (row, group-pair) cases")
            return 1 if n else 0
        key = lambda r: (r["evaluator"], r["dataset"], r["subset"], r["metric"], r["unit"])
        agg = defaultdict(list)
        for r in bench:
            if r["benchmark_id"] not in member:
                agg[key(r)].append(r)
        out = os.path.join(DER, "uncovered.csv")
        os.makedirs(DER, exist_ok=True)
        rows_out = []
        for k, rows in agg.items():
            models = {r["model_id"] for r in rows}
            cat_n = len(models & set(catalog))
            if cat_n >= min_models:
                rows_out.append((len(rows), cat_n, k, rows))
        rows_out.sort(key=lambda t: -t[0])
        with open(out, "w", encoding="utf-8", newline="") as f:
            w = csv.writer(f)
            w.writerow(["n_rows", "n_catalog_models", "evaluator", "dataset", "subset", "metric", "unit", "tiers",
                        "condition_examples", "example_benchmark_ids"])
            for n, cn, k, rows in rows_out:
                w.writerow([n, cn, *k, ";".join(sorted({r["tier"] for r in rows})),
                            " || ".join(sorted({r["condition"][:90] for r in rows})[:3]),
                            ";".join(r["benchmark_id"] for r in rows[:4])])
        print(f"{len(rows_out)} uncovered keys with >= {min_models} catalogued models ({sum(t[0] for t in rows_out)} rows) -> {out}")
        return 0

    tables, infos = {}, {}
    for gid, g in groups.items():
        rows = select_rows(bench, g)
        if not rows:
            problems.append(f"group {gid}: selects no rows")
        if g.get("relevance_level") not in rw:
            problems.append(f"group {gid}: relevance_level {g.get('relevance_level')} not in {sorted(rw)}")
        for k in ("title", "rationale"):
            if not g.get(k):
                problems.append(f"group {gid}: missing '{k}'")
        tables[gid], _, infos[gid] = group_table(g, rows, catalog, min_models, problems)

    results = {}   # (board, criterion) -> {model: (score, tier, evidence, rationale, detail_rows)}
    for b, crits in cfg["board_criteria"].items():
        if b not in boards:
            continue
        espec = boards[b].get("eligibility")
        elig = {mid for mid, m in catalog.items() if eligibility(m, espec)[0] != "excluded"}
        for c, spec in crits.items():
            per_source = []
            for s in spec["sources"]:
                vals = {}
                st = s["type"]
                if st == "groups":
                    agg = defaultdict(list)
                    sel = list(s.get("groups", []))
                    tags = set(s.get("tags", []))
                    sel += [gid for gid, g in groups.items() if tags & set(g.get("tags", [])) and gid not in sel]
                    for gid in sel:
                        if gid not in tables or not infos[gid]["contributes"]:
                            continue
                        lower = groups[gid].get("direction", "lower") == "lower"
                        for mid, e in tables[gid].items():
                            if mid not in elig:
                                continue
                            sc = transform(s, e["value"], e["best"], lower, e.get("pct"))
                            if sc is None:
                                continue
                            t = tier_letter(e["row"]["tier"])
                            r_g = rw.get(groups[gid].get("relevance_level"), 0) * float(groups[gid].get("weight_multiplier", 1))
                            if r_g * TIER_FACTOR[t] <= 0:
                                continue
                            agg[mid].append((gid, sc, r_g, t, e))
                    for mid, items in agg.items():
                        tot = sum(r * TIER_FACTOR[t] for _, _, r, t, _ in items)
                        score = sum(sc * r * TIER_FACTOR[t] for _, sc, r, t, _ in items) / tot
                        rsum = sum(r for _, _, r, _, _ in items)
                        tier = tier_from_factor(sum(r * TIER_FACTOR[t] for _, _, r, t, _ in items) / rsum)
                        ev = ";".join(e["row"]["benchmark_id"] for *_, e in items)
                        rat = (f"{s.get('transform', 'ratio')} over {len(items)} group(s): " +
                               ", ".join(f"{gid}={e['value']:g} (best {e['best']:g}) s={sc:.2f}" for gid, sc, _, _, e in items))
                        detail = [(gid, round(sc, 4), round(r * TIER_FACTOR[t], 4), e["value"], e["best"],
                                   e["row"]["benchmark_id"], e["row"]["condition"][:120]) for gid, sc, r, t, e in items]
                        vals[mid] = (score, tier, ev, rat, detail)
                elif st == "table":
                    tv = {m: v for m, v in table_values(s["table"], problems).items() if m in elig}
                    unknown = [m for m in table_values(s["table"], []) if m not in catalog]
                    if unknown:
                        problems.append(f"table {s['table']}: ids not in catalog {unknown[:8]}")
                    lower = s.get("direction", "lower") == "lower"
                    if tv:
                        best = (min if lower else max)(v["value"] for v in tv.values() if v["value"] > 0) \
                            if any(v["value"] > 0 for v in tv.values()) and s.get("transform") not in ("identity", "bands") else None
                        for mid, v in tv.items():
                            if s.get("transform") == "identity":
                                sc = max(0.0, min(10.0, v["value"]))
                            elif s.get("transform") == "bands":
                                sc = band_score(s, v["value"], lower)
                            elif best is None or v["value"] <= 0:
                                if s.get("transform") in ("identity", "bands"):
                                    continue
                                problems.append(f"table {s['table']}: value {v['value']} for {mid} cannot be scaled — skipped")
                                continue
                            else:
                                sc = transform(s, v["value"], best, lower)
                            vals[mid] = (sc, v["tier"], v["evidence"],
                                         f"{s['table']}={v['value']:g}" + (f" (best {best:g})" if best else "") +
                                         (f"; {v['note']}" if v["note"] else ""),
                                         [(s["table"], round(sc, 4), "", v["value"], best, v["evidence"], v["note"][:120])])
                elif st == "checklist":
                    for mid, v in checklist_values(s["table"], cfg["min_items"], problems).items():
                        if mid in elig:
                            vals[mid] = (v["score"], v["tier"], v["evidence"], f"{s['table']}: {v['note']}",
                                         [(s["table"], round(v["score"], 4), "", "", "", v["evidence"], v["note"])])
                elif st == "catalog-rubric":
                    for mid in elig:
                        r = rubric(s["rubric"], catalog[mid])
                        if r:
                            ev = ";".join((catalog[mid].get("source_ids") or [])[:4])
                            vals[mid] = (float(r[0]), "C", ev, f"rubric {s['rubric']}: {r[1]}",
                                         [("rubric:" + s["rubric"], r[0], "", "", "", ev, r[1])])
                else:
                    problems.append(f"{b}/{c}: unknown source type {st}")
                if s.get("scale") is not None:
                    vals = {m: (v[0] * s["scale"], v[1], v[2], v[3] + f" ×{s['scale']}", v[4]) for m, v in vals.items()}
                per_source.append(vals)
            merged = {}
            if spec.get("combine", "first") == "sum":
                for mid in set().union(*[set(v) for v in per_source]) if per_source else []:
                    got = [v[mid] for v in per_source if mid in v]
                    tf = sum(TIER_FACTOR[g[1]] for g in got) / len(got)
                    merged[mid] = (min(10.0, sum(g[0] for g in got)), tier_from_factor(tf),
                                   ";".join(g[2] for g in got if g[2]), " + ".join(g[3] for g in got),
                                   [d for g in got for d in g[4]])
            elif spec.get("combine", "first") == "mean":
                for mid in set().union(*[set(v) for v in per_source]) if per_source else []:
                    got = [v[mid] for v in per_source if mid in v]
                    tf = sum(TIER_FACTOR[g[1]] for g in got) / len(got)
                    merged[mid] = (sum(g[0] for g in got) / len(got), tier_from_factor(tf),
                                   ";".join(g[2] for g in got if g[2]), " | ".join(g[3] for g in got),
                                   [d for g in got for d in g[4]])
            else:
                for vals in per_source:
                    for mid, v in vals.items():
                        merged.setdefault(mid, v)
            results[(b, c)] = merged

    if "--check" in sys.argv:
        for gid, info in infos.items():
            print(f"{gid}: {info}")
        for (b, c), v in sorted(results.items()):
            print(f"{b}/{c}: {len(v)} models")
        print(f"problems: {len(problems)}")
        for p in problems:
            print("  ", p)
        return 1 if problems else 0

    os.makedirs(os.path.join(DER, "groups"), exist_ok=True)
    os.makedirs(inputs_dir, exist_ok=True)
    for old in glob.glob(os.path.join(inputs_dir, "derived--*.csv")) + glob.glob(os.path.join(DER, "groups", "*.csv")) \
            + glob.glob(os.path.join(DER, "*--*.csv")):
        os.remove(old)
    for gid, per in tables.items():
        lower = groups[gid].get("direction", "lower") == "lower"
        with open(os.path.join(DER, "groups", f"{gid}.csv"), "w", encoding="utf-8", newline="") as f:
            w = csv.writer(f)
            w.writerow(["group_id", "model_id", "in_catalog", "value", "best", "s_ratio", "s_rank_pct", "n_rows",
                        "chosen_benchmark_id", "chosen_condition", "tier", "all_benchmark_ids"])
            for mid, e in sorted(per.items(), key=lambda kv: kv[1]["value"], reverse=not lower):
                r = e["row"]
                w.writerow([gid, mid, mid in catalog, e["value"], e.get("best"), round(e["ratio"], 4),
                            "" if e.get("pct") is None else round(e["pct"], 4), e["n_rows"], r["benchmark_id"],
                            r["condition"], tier_letter(r["tier"]), ";".join(e["all_ids"])])
    for (b, c), merged in results.items():
        with open(os.path.join(DER, f"{b}--{c}.csv"), "w", encoding="utf-8", newline="") as f:
            w = csv.writer(f)
            w.writerow(["board", "criterion", "model_id", "score", "tier", "source", "s", "weight", "value", "best",
                        "evidence", "condition_or_note"])
            for mid, (score, tier, ev, rat, detail) in sorted(merged.items()):
                for d in detail:
                    w.writerow([b, c, mid, round(score, 4), tier, *d])
        with open(os.path.join(inputs_dir, f"derived--{b}--{c}.csv"), "w", encoding="utf-8", newline="") as f:
            w = csv.writer(f)
            w.writerow(["board", "model_id", "criterion", "score", "tier", "evidence", "rationale"])
            for mid, (score, tier, ev, rat, _) in sorted(merged.items()):
                w.writerow([b, mid, c, round(score, 4), tier, ev, rat])

    report = ["# Derived sub-scores report (generated by `scripts/derive_scores.py` — do not edit)\n",
              f"Group files: {', '.join(os.path.basename(p) for p in cfg['_files'])}\n",
              "| Group | File | Relevance | Rows | Models | Catalogued | Contributes | Units |",
              "|---|---|---:|---:|---:|---:|---|---|"]
    report += [f"| `{gid}` | {i['file']} | {groups[gid].get('relevance_level')} | {i['rows']} | {i['models']} | "
               f"{i['catalog_models']} | {'yes' if i['contributes'] else 'no (< min_models)'} | {i['units']} |"
               for gid, i in infos.items()]
    report.append("\n| Board | Criterion | Models with a score | Sources |\n|---|---|---:|---|")
    for (b, c), merged in sorted(results.items()):
        srcs = cfg["board_criteria"][b][c]["sources"]
        report.append(f"| `{b}` | {c} | {len(merged)} | " +
                      "; ".join(f"{s['type']}:{s.get('table') or s.get('rubric') or len(s.get('groups', []))}" for s in srcs) + " |")
    if problems:
        report.append("\n## Problems\n")
        report += [f"- {p}" for p in problems]
    with open(os.path.join(DER, "derive-report.md"), "w", encoding="utf-8") as f:
        f.write("\n".join(report) + "\n")
    print(f"groups: {len(groups)}; board criteria: {len(results)}; problems: {len(problems)}")
    for p in problems[:30]:
        print("  ", p)
    return 0


if __name__ == "__main__":
    sys.exit(main())
