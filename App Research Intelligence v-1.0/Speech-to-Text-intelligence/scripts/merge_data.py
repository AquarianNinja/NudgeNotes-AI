"""Merge workstream partial datasets into the machine-readable deliverables.

Inputs  (data/partials/):  <WS>-models.json, <WS>-benchmarks.csv, <WS>-sources.csv, WS09-licenses.csv
Optional (data/):          model-aliases.json  {"variant_id": "canonical_id", ...}
                           catalog-overrides.json  {"model_id": {field: value, ...}}  (audit corrections)
                           benchmark-rekeys.csv  benchmark_id,new_model_id,note  (row-level re-keys, e.g. a
                                                 leaderboard label that maps to different snapshots by run date)
                           benchmark-drops.csv + drops/*.csv  benchmark_id,kept_id,note  (the same datapoint
                                                 recorded twice under different evaluator/subset strings: the
                                                 listed copy is dropped and the kept row's notes say so)
Records with verification_status "not-found" are excluded from `models` and listed in `excluded_records`.
Outputs (data/):           model-catalog.json, model-benchmarks.csv, source-registry.csv, merge-report.md

Standard library only. Run:  python -I scripts/merge_data.py   (from research/stt-intelligence)
Validation tests implemented here: VT-07 (no duplicate underlying models), referential integrity
of source ids and benchmark model ids.
"""
from __future__ import annotations

import csv
import glob
import json
import os
import re
import sys
from collections import Counter, defaultdict
from datetime import date

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PARTIALS = os.path.join(ROOT, "data", "partials")
DATA = os.path.join(ROOT, "data")

BENCH_COLS = ["benchmark_id", "model_id", "model_revision", "dataset", "subset", "condition", "metric",
              "value", "unit", "lower_is_better", "normalization", "evaluator", "hardware", "eval_date",
              "tier", "source_id", "notes"]
SOURCE_COLS = ["source_id", "title", "publisher", "url", "source_type", "tier", "published_or_updated",
               "accessed", "notes"]
LIST_FIELDS = {"deployment", "strengths", "weaknesses", "source_ids"}


def norm_id(s: str | None) -> str:
    return re.sub(r"\s+", "-", (s or "").strip().lower())


def norm_url(u: str | None) -> str:
    u = (u or "").strip()
    u = re.sub(r"^https?://(www\.)?", "", u, flags=re.I)
    u = u.split("#")[0].rstrip("/")
    return u.lower()


def load_json(path):
    with open(path, encoding="utf-8-sig") as f:
        return json.load(f)


def read_csv(path):
    with open(path, encoding="utf-8-sig", newline="") as f:
        return list(csv.DictReader(f))


def ws_of(path: str) -> str:
    return os.path.basename(path).split("-")[0]


def main() -> int:
    # aliases: data/model-aliases.json plus any data/aliases/*.json (later files win on the same key)
    aliases = {}
    for ap in [os.path.join(DATA, "model-aliases.json")] + sorted(glob.glob(os.path.join(DATA, "aliases", "*.json"))):
        if os.path.exists(ap):
            raw = load_json(ap)
            if isinstance(raw, dict) and "aliases" in raw and isinstance(raw["aliases"], dict):
                raw = raw["aliases"]
            for k, v in raw.items():
                if isinstance(v, str) and not k.startswith("_"):
                    aliases[norm_id(k)] = norm_id(v)
    # overrides: data/catalog-overrides.json plus any data/overrides/*.json (applied in file order; later wins)
    overrides: dict[str, dict] = {}
    for op in [os.path.join(DATA, "catalog-overrides.json")] + sorted(glob.glob(os.path.join(DATA, "overrides", "*.json"))):
        if os.path.exists(op):
            for mid, patch in load_json(op).items():
                if mid.startswith("_") or not isinstance(patch, dict):
                    continue
                overrides.setdefault(mid, {}).update(patch)

    def canon(mid: str) -> str:
        m = norm_id(mid)
        seen = set()
        while m in aliases and m not in seen:
            seen.add(m)
            m = aliases[m]
        return m

    report: list[str] = []
    problems: list[str] = []

    # ---------------- models ----------------
    models: dict[str, dict] = {}
    conflicts: dict[str, list] = defaultdict(list)
    prov: dict[str, dict] = defaultdict(dict)  # model_id -> field -> workstream that supplied the kept value
    for path in sorted(glob.glob(os.path.join(PARTIALS, "*-models.json"))):
        ws = ws_of(path)
        try:
            records = load_json(path)
        except Exception as e:  # noqa: BLE001
            problems.append(f"JSON parse error in {os.path.basename(path)}: {e}")
            continue
        if isinstance(records, dict):
            records = records.get("models", [])
        for rec in records:
            if not isinstance(rec, dict) or not rec.get("model_id"):
                problems.append(f"{ws}: record without model_id skipped")
                continue
            mid = canon(rec["model_id"])
            rec = dict(rec)
            rec["model_id"] = mid
            if mid not in models:
                rec.setdefault("routes", [])
                rec["contributing_workstreams"] = [ws]
                models[mid] = rec
                for k in rec:
                    prov[mid][k] = ws
                continue
            cur = models[mid]
            if ws not in cur["contributing_workstreams"]:
                cur["contributing_workstreams"].append(ws)
            for k, v in rec.items():
                if k in ("model_id", "contributing_workstreams"):
                    continue
                if k == "routes":
                    existing = {(norm_id(r.get("provider")), norm_id(r.get("model_identifier"))): r for r in cur["routes"]}
                    for r in v or []:
                        key = (norm_id(r.get("provider")), norm_id(r.get("model_identifier")))
                        if key in existing:
                            for rk, rv in r.items():
                                if existing[key].get(rk) in (None, "", []) and rv not in (None, "", []):
                                    existing[key][rk] = rv
                        else:
                            cur["routes"].append(r)
                            existing[key] = r
                elif k == "local":
                    if not cur.get("local"):
                        cur["local"] = v
                    elif isinstance(v, dict):
                        for lk, lv in v.items():
                            if cur["local"].get(lk) in (None, "", []) and lv not in (None, "", []):
                                cur["local"][lk] = lv
                elif k in LIST_FIELDS:
                    vals = v if isinstance(v, list) else [v]
                    cur.setdefault(k, [])
                    if not isinstance(cur[k], list):
                        cur[k] = [cur[k]]
                    for item in vals:
                        if item not in cur[k] and item not in (None, ""):
                            cur[k].append(item)
                else:
                    if cur.get(k) in (None, "", []):
                        cur[k] = v
                        prov[mid][k] = ws
                    elif v not in (None, "", []) and str(v).strip().lower() != str(cur[k]).strip().lower():
                        conflicts[mid].append({"field": k, "kept": cur[k], "kept_from": prov[mid].get(k),
                                               "other": v, "from": ws})

    for mid, patch in overrides.items():
        m = canon(mid)
        if m in models:
            models[m].update(patch)
            models[m].setdefault("audit_overrides", []).extend(sorted(patch.keys()))
        else:
            problems.append(f"override for unknown model {mid}")

    excluded = []
    for mid in sorted(models):
        if (models[mid].get("verification_status") or "").lower() in ("not-found", "rejected-identity",
                                                                     "dropped-blocked-source"):
            m = models.pop(mid)
            excluded.append({"model_id": mid, "verification_status": m.get("verification_status"),
                             "contributing_workstreams": m.get("contributing_workstreams"),
                             "reason": m.get("notes") or m.get("deprecation_notes")})

    # ---------------- licences ----------------
    lic_path = os.path.join(PARTIALS, "WS09-licenses.csv")
    licences = {}
    if os.path.exists(lic_path):
        for row in read_csv(lic_path):
            licences[canon(row.get("model_or_component_id", ""))] = row
    for mid, m in models.items():
        if mid in licences:
            m["license_verification"] = {k: licences[mid].get(k) for k in
                                         ("weights_license", "code_license", "commercial_use", "redistribution",
                                          "attribution_required", "gated", "osi_open_source", "verdict", "source_id", "notes")}

    # ---------------- sources ----------------
    sources_by_url: dict[str, dict] = {}
    id_map: dict[str, str] = {}
    for path in sorted(glob.glob(os.path.join(PARTIALS, "*-sources.csv"))):
        ws = ws_of(path)
        for row in read_csv(path):
            sid = (row.get("source_id") or "").strip()
            if not sid:
                continue
            key = norm_url(row.get("url")) or sid
            if key in sources_by_url:
                s = sources_by_url[key]
                if sid != s["source_id"] and sid not in s["also_ids"]:
                    s["also_ids"].append(sid)
                if ws not in s["used_by_ws"]:
                    s["used_by_ws"].append(ws)
                id_map[sid] = s["source_id"]
            else:
                s = {c: (row.get(c) or "").strip() for c in SOURCE_COLS}
                s["also_ids"] = []
                s["used_by_ws"] = [ws]
                sources_by_url[key] = s
                id_map[sid] = sid
    all_source_ids = set(id_map)

    # ---------------- benchmarks ----------------
    rekeys = {}
    # row-level re-keys: data/benchmark-rekeys.csv plus any data/rekeys/*.csv (later files win on the same id)
    for rk_path in [os.path.join(DATA, "benchmark-rekeys.csv")] + sorted(glob.glob(os.path.join(DATA, "rekeys", "*.csv"))):
        if not os.path.exists(rk_path):
            continue
        for row in read_csv(rk_path):
            if (row.get("benchmark_id") or "").strip() and (row.get("new_model_id") or "").strip():
                rekeys[row["benchmark_id"].strip()] = (norm_id(row["new_model_id"]), (row.get("note") or "").strip())
    rekeyed = 0
    drops = {}
    for dp_path in [os.path.join(DATA, "benchmark-drops.csv")] + sorted(glob.glob(os.path.join(DATA, "drops", "*.csv"))):
        if not os.path.exists(dp_path):
            continue
        for row in read_csv(dp_path):
            if (row.get("benchmark_id") or "").strip():
                drops[row["benchmark_id"].strip()] = ((row.get("kept_id") or "").strip(), (row.get("note") or "").strip())
    dropped_same_datapoint = []
    bench: list[dict] = []
    seen_keys = set()
    dup = 0
    blocked_ids = {mid for mid, m in list(models.items()) + [(e["model_id"], e) for e in excluded]
                   if (m.get("verification_status") or "").lower() == "dropped-blocked-source"}
    BLOCKED_HOST = re.compile(r"via together", re.I)
    dropped_blocked = 0
    for path in sorted(glob.glob(os.path.join(PARTIALS, "*-benchmarks.csv"))):
        for row in read_csv(path):
            r = {c: (row.get(c) or "").strip() for c in BENCH_COLS}
            if not r["benchmark_id"] or not r["model_id"]:
                continue
            r["model_id"] = canon(r["model_id"])
            if r["benchmark_id"] in rekeys:
                new_mid, note = rekeys[r["benchmark_id"]]
                if canon(new_mid) != r["model_id"]:
                    r["notes"] = (r["notes"] + " | " if r["notes"] else "") + f"re-keyed from {r['model_id']}" + (f" ({note})" if note else "")
                    r["model_id"] = canon(new_mid)
                    rekeyed += 1
            if r["benchmark_id"] in drops:
                dropped_same_datapoint.append(r["benchmark_id"])
                continue
            # user decision 2026-12-14: research on vendors/hosts whose sites returned HTTP 503 is dropped completely
            if r["model_id"] in blocked_ids or BLOCKED_HOST.search(r["condition"]):
                dropped_blocked += 1
                continue
            k = (r["model_id"], r["dataset"].lower(), r["subset"].lower(), r["metric"].lower(), r["value"],
                 r["evaluator"].lower(), r["condition"].lower())
            if k in seen_keys:
                dup += 1
                continue
            seen_keys.add(k)
            bench.append(r)
    by_bid = {r["benchmark_id"]: r for r in bench}
    for bid in dropped_same_datapoint:
        kept, note = drops[bid]
        if kept in by_bid:
            kr = by_bid[kept]
            kr["notes"] = (kr["notes"] + " | " if kr["notes"] else "") + f"same datapoint also recorded as {bid} (dropped)" + (f": {note}" if note else "")

    bench_by_model = defaultdict(list)
    for r in bench:
        bench_by_model[r["model_id"]].append(r["benchmark_id"])
    for mid, m in models.items():
        m["benchmark_refs"] = bench_by_model.get(mid, [])

    # ---------------- integrity checks ----------------
    missing_src = Counter()
    for m in models.values():
        for sid in m.get("source_ids") or []:
            if sid not in all_source_ids:
                missing_src[sid] += 1
        for r in m.get("routes") or []:
            for sid in r.get("source_ids") or []:
                if sid not in all_source_ids:
                    missing_src[sid] += 1
    for r in bench:
        for sid in re.split(r"[;|,\s]+", r["source_id"]):
            if sid and sid not in all_source_ids:
                missing_src[sid] += 1
    orphan_bench = Counter(r["model_id"] for r in bench if r["model_id"] not in models)

    # near-duplicate detection (VT-07): same normalised display name
    by_name = defaultdict(list)
    for mid, m in models.items():
        key = re.sub(r"[^a-z0-9]", "", (m.get("name") or mid).lower())
        by_name[key].append(mid)
    near_dupes = {k: v for k, v in by_name.items() if len(v) > 1}
    # second VT-07 signal: two different records exposing the identical provider route
    by_route = defaultdict(set)
    for mid, m in models.items():
        for r in m.get("routes") or []:
            key = (norm_id(r.get("provider")), norm_id(r.get("model_identifier")))
            if key[0] and key[1]:
                by_route[key].add(mid)
    route_dupes = {f"{k[0]} :: {k[1]}": sorted(v) for k, v in by_route.items() if len(v) > 1}

    # ---------------- write outputs ----------------
    providers = defaultdict(set)
    for mid, m in models.items():
        for r in m.get("routes") or []:
            providers[r.get("provider") or "unknown"].add(mid)
    catalog = {
        "schema_version": "1.0",
        "generated": date.today().isoformat(),
        "description": "Speech-to-text, diarization and preprocessing model catalog. One record per underlying model; "
                       "hosting providers are routes. Values are published evidence; null = unknown.",
        "evidence_tiers": {"A": "independent reproducible", "B": "academic / independently documented",
                           "C": "official vendor docs or vendor-reported", "D": "community / unverified", "U": "unknown"},
        "counts": {},
        "providers": {p: sorted(v) for p, v in sorted(providers.items())},
        "models": [models[k] for k in sorted(models)],
        "excluded_records": excluded,
    }
    for m in models.values():
        # default verification status: records from discovery workstreams were verified on official pages
        # (WS01A/B/C, WS02, WS05, WS06); WS11 supplementary records carry their own status.
        m.setdefault("verification_status", "official-verified" if any(w != "WS11" for w in m.get("contributing_workstreams", [])) else "unknown")
    asr_cats = {"dedicated-asr", "audio-llm", "asr+diarization-service", "os-engine"}
    live = lambda m: (m.get("lifecycle") or "unknown") not in ("retired",)
    ver = lambda m: m.get("verification_status") == "official-verified"
    cloud_asr = [m for m in models.values() if m.get("category") in asr_cats and
                 ({"cloud-api", "cloud-hosted-open-weight"} & set(m.get("deployment") or []))]
    local_asr = [m for m in models.values() if m.get("category") in asr_cats - {"os-engine"} and m.get("weights_available") and
                 ({"local-mobile", "local-desktop", "local-server", "browser"} & set(m.get("deployment") or []))]
    # records flagged count_as_distinct_model=false (build/route records, version-ambiguous family labels) are kept in
    # the catalog for their evidence but never counted as a separate model (wiring decision W14)
    distinct = lambda m: m.get("count_as_distinct_model") is not False
    cloud_asr = [m for m in cloud_asr if distinct(m)]
    local_asr = [m for m in local_asr if distinct(m)]
    target_counts = {
        "cloud_asr_total": len(cloud_asr),
        "cloud_asr_official_verified_not_retired": sum(1 for m in cloud_asr if ver(m) and live(m)),
        "cloud_asr_official_verified_not_deprecated": sum(1 for m in cloud_asr if ver(m) and (m.get("lifecycle") or "") not in ("retired", "deprecated")),
        "cloud_asr_leaderboard_only": sum(1 for m in cloud_asr if m.get("verification_status") == "leaderboard-only"),
        "local_asr_downloadable_total": len(local_asr),
        "local_asr_official_verified": sum(1 for m in local_asr if ver(m) and live(m)),
    }
    cat_counts = Counter(m.get("category") or "unknown" for m in models.values())
    dep_counts = Counter(d for m in models.values() for d in (m.get("deployment") or []))
    catalog["counts"] = {"models": len(models), "by_category": dict(cat_counts), "by_deployment": dict(dep_counts),
                         "by_verification_status": dict(Counter(m.get("verification_status") for m in models.values())),
                         "spec_targets": target_counts, "benchmarks": len(bench), "sources": len(sources_by_url)}
    with open(os.path.join(DATA, "model-catalog.json"), "w", encoding="utf-8") as f:
        json.dump(catalog, f, indent=2, ensure_ascii=False)

    with open(os.path.join(DATA, "model-benchmarks.csv"), "w", encoding="utf-8", newline="") as f:
        w = csv.DictWriter(f, fieldnames=BENCH_COLS)
        w.writeheader()
        w.writerows(sorted(bench, key=lambda r: (r["model_id"], r["evaluator"], r["dataset"], r["metric"])))

    with open(os.path.join(DATA, "source-registry.csv"), "w", encoding="utf-8", newline="") as f:
        cols = ["source_id", "also_ids", "title", "publisher", "url", "source_type", "tier", "published_or_updated",
                "accessed", "used_by_ws", "notes"]
        w = csv.DictWriter(f, fieldnames=cols)
        w.writeheader()
        for s in sorted(sources_by_url.values(), key=lambda s: s["source_id"]):
            row = dict(s)
            row["also_ids"] = ";".join(s["also_ids"])
            row["used_by_ws"] = ";".join(s["used_by_ws"])
            w.writerow(row)

    report.append(f"# Merge report — {date.today().isoformat()}\n")
    report.append(f"- Models (unique underlying): **{len(models)}**")
    report.append(f"- By category: {dict(cat_counts)}")
    report.append(f"- By deployment: {dict(dep_counts)}")
    report.append(f"- By verification status: {dict(Counter(m.get('verification_status') for m in models.values()))}")
    report.append(f"- Spec target counts (VT-09): {target_counts}")
    report.append(f"- Benchmark rows: **{len(bench)}** (exact duplicates dropped: {dup}; same-datapoint copies dropped via drops lists: "
                  f"{len(dropped_same_datapoint)}; row-level re-keys applied: {rekeyed}; rows of dropped blocked-source vendors/hosts: {dropped_blocked})")
    report.append(f"- Records not counted as distinct models (count_as_distinct_model=false; excluded from VT-09 counts and boards): "
                  f"{sum(1 for m in models.values() if m.get('count_as_distinct_model') is False)}")
    report.append(f"- Records excluded (identity not found, or dropped because the vendor's site returned HTTP 503): {len(excluded)}"
                  f" (dropped blocked-source: {sum(1 for e in excluded if (e.get('verification_status') or '').lower() == 'dropped-blocked-source')})")
    report.append(f"- Sources (unique URLs): **{len(sources_by_url)}**")
    report.append(f"- Field conflicts between workstreams: {sum(len(v) for v in conflicts.values())} across {len(conflicts)} models")
    report.append(f"- Benchmark rows whose model_id has no catalog record: {sum(orphan_bench.values())} ({len(orphan_bench)} ids)")
    report.append(f"- Referenced source ids not found in any sources CSV: {len(missing_src)}")
    report.append(f"- Possible duplicate records by display name: {len(near_dupes)}")
    report.append(f"- Possible duplicate records sharing an identical provider route: {len(route_dupes)}\n")
    if problems:
        report.append("## Problems\n")
        report += [f"- {p}" for p in problems]
    if near_dupes:
        report.append("\n## Possible duplicates (VT-07)\n")
        report += [f"- {', '.join(v)}" for v in near_dupes.values()]
    if route_dupes:
        report.append("\n## Records sharing an identical provider route (VT-07)\n")
        report += [f"- `{k}`: {', '.join(v)}" for k, v in sorted(route_dupes.items())]
    if orphan_bench:
        report.append("\n## Benchmark model ids without catalog record (top 80)\n")
        report += [f"- `{k}` ({n})" for k, n in orphan_bench.most_common(80)]
    if missing_src:
        report.append("\n## Missing source ids (top 50)\n")
        report += [f"- `{k}` ({n})" for k, n in missing_src.most_common(50)]
    if conflicts:
        report.append("\n## Field conflicts (first kept; review in audit)\n")
        for mid, items in sorted(conflicts.items()):
            for c in items[:6]:
                report.append(f"- `{mid}` · **{c['field']}**: kept `{str(c['kept'])[:90]}` ({c.get('kept_from')}) vs `{str(c['other'])[:90]}` ({c['from']})")
    os.makedirs(os.path.join(DATA, "reconcile"), exist_ok=True)
    with open(os.path.join(DATA, "reconcile", "conflicts.json"), "w", encoding="utf-8") as f:
        json.dump({"generated": date.today().isoformat(),
                   "note": "Field conflicts between workstream partials. 'kept' is the value currently in the catalog "
                           "(first non-empty in file order) unless data/catalog-overrides.json patches the field.",
                   "overridden_fields": {m: sorted(p.keys()) for m, p in overrides.items()},
                   "conflicts": {m: v for m, v in sorted(conflicts.items())},
                   "route_duplicates": route_dupes,
                   "name_duplicates": list(near_dupes.values())}, f, indent=2, ensure_ascii=False)
    with open(os.path.join(DATA, "merge-report.md"), "w", encoding="utf-8") as f:
        f.write("\n".join(report) + "\n")
    print("\n".join(report[:13]))
    return 0


if __name__ == "__main__":
    sys.exit(main())
