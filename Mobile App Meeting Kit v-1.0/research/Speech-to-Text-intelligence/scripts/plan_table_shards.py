"""Plan the scoring-table work: which tables each board-eligible model needs, grouped into shards by developer.

Deterministic, standard library only. Reads the merged catalog, boards.json and the board-criteria wiring, and
writes data/scoring/tables/_plan.json (the args for the table-building workflow) plus a short summary.
Run:  python -I scripts/plan_table_shards.py [--max-weight 24]      (from research/stt-intelligence)
Weights: a checklist (12 items) counts 3, a value table counts 1.
"""
from __future__ import annotations

import json
import os
import sys
from collections import defaultdict

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
from common import SC, eligibility, load_catalog, load_json  # noqa: E402

WEIGHT = {"checklist": 3, "table": 1}


def main() -> int:
    max_w = int(sys.argv[sys.argv.index("--max-weight") + 1]) if "--max-weight" in sys.argv else 24
    catalog = load_catalog()
    boards = load_json(os.path.join(SC, "boards.json"))["boards"]
    crit = load_json(os.path.join(SC, "groups", "_board-criteria.json"))["board_criteria"]
    table_boards: dict[tuple[str, str], set[str]] = defaultdict(set)
    for b, cs in crit.items():
        for spec in cs.values():
            for s in spec.get("sources", []):
                if s.get("type") in ("table", "checklist"):
                    table_boards[(s["type"], s["table"])].add(b)
    need: dict[str, dict[str, str]] = defaultdict(dict)  # model -> table -> type
    for (typ, name), bs in table_boards.items():
        for b in bs:
            for mid, m in catalog.items():
                st, _ = eligibility(m, boards[b].get("eligibility"))
                if st != "excluded":
                    need[mid][name] = typ
    # side table (not scored): verified openness class for every model with downloadable weights that a local or
    # diarization checklist already covers (the same licence reading); feeds scripts/apply_openness.py
    for mid, ts in need.items():
        if catalog[mid].get("weights_available") is True and ({"integration-local", "integration-diarization"} & set(ts)):
            ts["licence-openness"] = "table"
    table_boards[("table", "licence-openness")] = set()
    by_dev: dict[str, list[str]] = defaultdict(list)
    for mid in sorted(need):
        dev = (catalog[mid].get("developer") or mid.split("/")[0]).split("(")[0].strip().lower() or mid.split("/")[0]
        by_dev[dev].append(mid)
    # pack developers into shards (first-fit decreasing by weight); split a large developer across shards
    items = []
    for dev, mids in by_dev.items():
        chunk, w = [], 0
        for mid in mids:
            mw = sum(WEIGHT[t] for t in need[mid].values())
            if chunk and w + mw > max_w:
                items.append((w, dev, chunk))
                chunk, w = [], 0
            chunk.append(mid)
            w += mw
        if chunk:
            items.append((w, dev, chunk))
    items.sort(key=lambda t: -t[0])
    shards: list[dict] = []
    for w, dev, mids in items:
        for s in shards:
            if s["weight"] + w <= max_w:
                s["weight"] += w
                s["developers"].append(dev)
                s["models"] += mids
                break
        else:
            shards.append({"weight": w, "developers": [dev], "models": list(mids)})
    out = []
    for i, s in enumerate(shards, 1):
        key = f"T{i:02d}"
        out.append({"key": key, "weight": s["weight"], "developers": s["developers"],
                    "models": [{"id": mid, "tables": sorted(need[mid])} for mid in s["models"]]})
    plan = {"generated_from": "data/model-catalog.json + boards.json + groups/_board-criteria.json",
            "tables": {name: {"type": typ, "boards": sorted(bs)} for (typ, name), bs in sorted(table_boards.items())},
            "shards": out}
    os.makedirs(os.path.join(SC, "tables"), exist_ok=True)
    path = os.path.join(SC, "tables", "_plan.json")
    with open(path, "w", encoding="utf-8") as f:
        json.dump(plan, f, indent=1)
    per_table = defaultdict(int)
    for mid, ts in need.items():
        for t in ts:
            per_table[t] += 1
    print(f"models needing tables: {len(need)}; shards: {len(out)} (max weight {max_w}) -> {path}")
    for t, n in sorted(per_table.items()):
        print(f"  {t}: {n} models")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
