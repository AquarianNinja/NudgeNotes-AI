"""List candidate duplicate catalog records and candidate targets for orphan benchmark ids.

Deterministic, standard library only. Candidates are leads for human/agent adjudication, never merges.
Run:  python -I scripts/dedupe_candidates.py      (from research/stt-intelligence)
Writes data/reconcile/dedupe-candidates.csv and data/reconcile/orphan-candidates.csv
"""
from __future__ import annotations

import csv
import difflib
import json
import os
import re
from collections import Counter, defaultdict

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DATA = os.path.join(ROOT, "data")
STOP = {"model", "api", "the", "hf", "v", "asr", "stt", "speech", "to", "text", "transcribe", "transcription",
        "realtime", "streaming", "batch", "service", "cloud"}
VENDOR_EQ = [{"amazon", "aws"}, {"microsoft", "azure"}, {"xai", "spacexai"}, {"meta", "facebook"},
             {"openmoss", "openmoss-team", "fnlp"}, {"mistral", "mistralai"}, {"google", "googlecloud"},
             {"qwen", "alibaba"}, {"moonshine-ai", "usefulsensors"}, {"nyrahealth", "nyralabs"}]


def vend(prefix: str) -> str:
    p = prefix.lower()
    for group in VENDOR_EQ:
        if p in group:
            return sorted(group)[0]
    return p


def toks(s: str) -> list[str]:
    s = s.lower().replace("_", "-").replace(".", "-").replace(":", "-").replace(" ", "-")
    return [t for t in re.split(r"[^a-z0-9]+", s) if t]


def key(mid: str) -> tuple[str, str]:
    pre, _, suf = mid.partition("/")
    return vend(pre), "-".join(toks(suf))


def jacc(a: set, b: set) -> float:
    return len(a & b) / len(a | b) if a | b else 0.0


def main() -> int:
    cat = json.load(open(os.path.join(DATA, "model-catalog.json"), encoding="utf-8"))
    models = {m["model_id"]: m for m in cat["models"]}
    ids = sorted(models)
    rows = []
    seen = set()

    def add(a, b, reason, score):
        p = tuple(sorted((a, b)))
        if p in seen or a == b:
            return
        seen.add(p)
        ma, mb = models[p[0]], models[p[1]]
        rows.append({"id_a": p[0], "id_b": p[1], "reason": reason, "score": f"{score:.2f}",
                     "name_a": ma.get("name", ""), "name_b": mb.get("name", ""),
                     "category_a": ma.get("category", ""), "category_b": mb.get("category", ""),
                     "developer_a": ma.get("developer", ""), "developer_b": mb.get("developer", ""),
                     "from_a": ";".join(sorted(set(ma.get("contributing_workstreams", []) or []))),
                     "from_b": ";".join(sorted(set(mb.get("contributing_workstreams", []) or [])))})

    keyed = {i: key(i) for i in ids}
    by_key = defaultdict(list)
    for i, k in keyed.items():
        by_key[k].append(i)
    for k, group in by_key.items():
        for x in range(len(group)):
            for y in range(x + 1, len(group)):
                add(group[x], group[y], "same normalised id (vendor-equivalent prefix)", 1.0)
    # same vendor, overlapping core tokens / prefix relation
    by_vendor = defaultdict(list)
    for i, (v, s) in keyed.items():
        by_vendor[v].append(i)
    for v, group in by_vendor.items():
        for x in range(len(group)):
            for y in range(x + 1, len(group)):
                a, b = group[x], group[y]
                ta = set(keyed[a][1].split("-")) - STOP
                tb = set(keyed[b][1].split("-")) - STOP
                j = jacc(ta, tb)
                sa, sb = keyed[a][1], keyed[b][1]
                pref = (sa.startswith(sb) or sb.startswith(sa)) and min(len(sa), len(sb)) >= 4
                if (ta and tb and ta == tb) or j >= 0.75 or pref:
                    add(a, b, "same vendor; core tokens equal/overlap or one id prefixes the other", max(j, 0.7 if pref else 0))
    # same id suffix across different vendors (re-hosted checkpoints, e.g. hf-audio/, onnx-community/)
    by_suffix = defaultdict(list)
    for i, (v, suf) in keyed.items():
        core = "-".join(t for t in suf.split("-") if t not in {"hf", "v"})
        if len(core) >= 6:
            by_suffix[core].append(i)
    for suf, group in by_suffix.items():
        for x in range(len(group)):
            for y in range(x + 1, len(group)):
                if keyed[group[x]][0] != keyed[group[y]][0]:
                    add(group[x], group[y], "same id suffix across vendors (possible re-host)", 0.8)
    # identical normalised display names across vendors
    by_name = defaultdict(list)
    for i, m in models.items():
        n = "-".join(t for t in toks(m.get("name", "")) if t not in {"pre", "recorded", "diarization"})
        if n:
            by_name[n].append(i)
    for n, group in by_name.items():
        for x in range(len(group)):
            for y in range(x + 1, len(group)):
                add(group[x], group[y], "same normalised display name", 0.9)
    rows.sort(key=lambda r: (-float(r["score"]), r["id_a"]))
    out = os.path.join(DATA, "reconcile", "dedupe-candidates.csv")
    with open(out, "w", encoding="utf-8", newline="") as f:
        w = csv.DictWriter(f, fieldnames=list(rows[0].keys()) if rows else ["id_a", "id_b"])
        w.writeheader()
        w.writerows(rows)
    # orphan benchmark ids -> best catalog candidates
    orphan_rows = Counter()
    evaluators = defaultdict(Counter)
    with open(os.path.join(DATA, "model-benchmarks.csv"), encoding="utf-8", newline="") as f:
        for r in csv.DictReader(f):
            if r["model_id"] not in models:
                orphan_rows[r["model_id"]] += 1
                evaluators[r["model_id"]][r.get("evaluator", "")] += 1
    orows = []
    keys_list = {i: keyed[i] for i in ids}
    for oid, n in orphan_rows.most_common():
        ov, os_ = key(oid)
        scored = []
        for i, (v, s) in keys_list.items():
            r = difflib.SequenceMatcher(None, os_, s).ratio() + (0.25 if v == ov else 0)
            scored.append((r, i))
        scored.sort(reverse=True)
        orows.append({"orphan_id": oid, "rows": n,
                      "evaluators": "; ".join(f"{e} ({c})" for e, c in evaluators[oid].most_common(4)),
                      "candidates": "; ".join(f"{i} ({r:.2f})" for r, i in scored[:4])})
    out2 = os.path.join(DATA, "reconcile", "orphan-candidates.csv")
    with open(out2, "w", encoding="utf-8", newline="") as f:
        w = csv.DictWriter(f, fieldnames=["orphan_id", "rows", "evaluators", "candidates"])
        w.writeheader()
        w.writerows(orows)
    print(f"duplicate candidate pairs: {len(rows)} -> {out}")
    print(f"orphan ids: {len(orows)} ({sum(orphan_rows.values())} rows) -> {out2}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
