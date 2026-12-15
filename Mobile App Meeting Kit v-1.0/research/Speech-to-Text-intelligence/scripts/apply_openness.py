"""Apply one openness rule catalog-wide (open-source vs open-weight), wiring decision W16.

Brief §2 item 4: an open-source model has an OSI licence on code + weights; an open-weight model has downloadable
weights under any other (possibly restrictive) licence. The WS12 conflict review found the label applied
inconsistently (permissive-licence records split 70 open-source / 46 open-weight).

Inputs
  data/model-catalog.json                                  merged catalog (run merge_data.py first)
  data/scoring/tables/licence-openness.d/*.csv (optional)  verified rows from the scoring-tables workflow:
      model_id,openness,license_weights,license_code,tier,evidence,note
Outputs
  data/overrides/zz-openness.json        {model_id: {"openness": value}} (sorted last, so it wins over earlier overrides)
  data/reconcile/openness-normalisation.md   every change, every ambiguous record left as is, licence-text mismatches

Precedence: a verified table row wins; otherwise a deterministic rule decides only clear cases (both licence fields
name OSI licences and carry no qualifier -> open-source; the weights licence names a non-OSI licence -> open-weight);
everything else keeps its current label and is listed for review. Records without downloadable weights are not touched.
Then re-run merge_data.py so the override takes effect.  Standard library only:  python -I scripts/apply_openness.py
"""
from __future__ import annotations

import csv
import glob
import json
import os
import re
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
DATA = os.path.join(ROOT, "data")

OSI = re.compile(r"\b(apache[- ]?(license[- ]?)?2\.0|mit|bsd[- ]?[23][- ]?clause|bsd|mpl[- ]?2\.0|[al]?gpl[- ]?v?[23](\.0)?|[al]?gpl|isc)\b", re.I)
NON_OSI = re.compile(r"cc[- ]?by|creative commons|non[- ]?commercial|\bnc\b|community (model )?licen|open (model )?licen|"
                     r"model licen|terms of use|llama|gemma|openrail|rail-m|non[- ]?production|research[- ]?only|"
                     r"with additional conditions|additional terms|openmdw|custom licen|proprietary", re.I)
QUALIFIER = re.compile(r"mixed|varies|depends|contradict|not stated|unstated|unknown|undisclosed|not covered|"
                       r"no licen|per (model|checkpoint)|confirm per|not re-verified|not verified|see license_weig", re.I)
VALID = {"open-source", "open-weight", "proprietary"}


def clean_osi(s: str) -> bool:
    return bool(s) and bool(OSI.search(s)) and not NON_OSI.search(s) and not QUALIFIER.search(s)


def rule(m: dict) -> tuple[str | None, str]:
    w, c = (m.get("license_weights") or "").strip(), (m.get("license_code") or "").strip()
    if NON_OSI.search(w) and not QUALIFIER.search(w):
        return "open-weight", "weights licence is not OSI-approved"
    if clean_osi(w) and clean_osi(c):
        return "open-source", "weights and code licences both name OSI licences"
    if clean_osi(w) and not c:
        return None, "weights licence OSI but code licence not recorded"
    return None, "licence text ambiguous or qualified"


def main() -> int:
    cat = json.load(open(os.path.join(DATA, "model-catalog.json"), encoding="utf-8"))
    models = {m["model_id"]: m for m in cat["models"]}
    table: dict[str, dict] = {}
    for p in sorted(glob.glob(os.path.join(DATA, "scoring", "tables", "licence-openness.d", "*.csv"))):
        with open(p, encoding="utf-8", newline="") as f:
            for r in csv.DictReader(f):
                mid = (r.get("model_id") or "").strip()
                val = (r.get("openness") or "").strip().lower()
                if mid and val in VALID:
                    table[mid] = {**r, "_file": os.path.basename(p)}
    over, changes, ambiguous, mismatch, unknown_ids = {}, [], [], [], []
    for mid, r in sorted(table.items()):
        m = models.get(mid)
        if m is None:
            unknown_ids.append(mid)
            continue
        val = r["openness"].strip().lower()
        over[mid] = {"openness": val}
        if val != m.get("openness"):
            changes.append((mid, m.get("openness"), val, f"verified table row ({r['_file']}): {(r.get('note') or '')[:160]}"))
        for fld in ("license_weights", "license_code"):
            a = OSI.findall(r.get(fld) or "")
            b = OSI.findall(m.get(fld) or "")
            ta = sorted({x[0].lower().replace(" ", "-") for x in a})
            tb = sorted({x[0].lower().replace(" ", "-") for x in b})
            if (r.get(fld) or "").strip() and ta != tb:
                mismatch.append((mid, fld, (m.get(fld) or "")[:120], (r.get(fld) or "")[:120]))
    for mid, m in sorted(models.items()):
        if mid in table or m.get("weights_available") is not True:
            continue
        val, why = rule(m)
        if val is None:
            ambiguous.append((mid, m.get("openness"), why, (m.get("license_weights") or "")[:100], (m.get("license_code") or "")[:80]))
            continue
        if val != m.get("openness"):
            over[mid] = {"openness": val}
            changes.append((mid, m.get("openness"), val, f"rule: {why}"))
    os.makedirs(os.path.join(DATA, "overrides"), exist_ok=True)
    with open(os.path.join(DATA, "overrides", "zz-openness.json"), "w", encoding="utf-8") as f:
        json.dump(over, f, indent=1, ensure_ascii=False, sort_keys=True)
    md = ["# Openness normalisation (wiring decision W16)", "",
          "Generated by `scripts/apply_openness.py`. Rule: brief §2 item 4 and `_SCORING-BRIEF.md` §5 (`licence-openness`).",
          f"Verified table rows: {len(table)}; override entries written: {len(over)}; label changes: {len(changes)}; "
          f"left unchanged as ambiguous: {len(ambiguous)}; licence-text mismatches to review: {len(mismatch)}.", "",
          "## Label changes", "", "| model | was | now | basis |", "|---|---|---|---|"]
    md += [f"| `{a}` | {b} | {c} | {d.replace('|', '/')} |" for a, b, c, d in changes]
    md += ["", "## Ambiguous records left unchanged (not covered by a verified table row)", "",
           "| model | label | why | licence (weights) | licence (code) |", "|---|---|---|---|---|"]
    md += [f"| `{a}` | {b} | {c} | {d.replace('|', '/')} | {e.replace('|', '/')} |" for a, b, c, d, e in ambiguous]
    md += ["", "## Licence-text mismatches between the verified table and the catalog (review by hand)", "",
           "| model | field | catalog | verified table |", "|---|---|---|---|"]
    md += [f"| `{a}` | {b} | {c.replace('|', '/')} | {d.replace('|', '/')} |" for a, b, c, d in mismatch]
    if unknown_ids:
        md += ["", "## Table ids not in the catalog", ""] + [f"- `{x}`" for x in unknown_ids]
    with open(os.path.join(DATA, "reconcile", "openness-normalisation.md"), "w", encoding="utf-8") as f:
        f.write("\n".join(md) + "\n")
    print(f"table rows {len(table)}; overrides {len(over)}; changes {len(changes)}; ambiguous {len(ambiguous)}; "
          f"mismatches {len(mismatch)}; unknown ids {len(unknown_ids)}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
