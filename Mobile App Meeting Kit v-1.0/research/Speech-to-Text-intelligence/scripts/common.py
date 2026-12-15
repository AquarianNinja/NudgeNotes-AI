"""Shared helpers for the scoring scripts (standard library only).

Imported by derive_scores.py and score.py via sys.path.insert(0, scripts_dir) because `python -I` does not put the
script directory on sys.path.
"""
from __future__ import annotations

import csv
import json
import os
import re

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
DATA = os.path.join(ROOT, "data")
SC = os.path.join(DATA, "scoring")

TIER_FACTOR = {"A": 1.0, "B": 0.85, "C": 0.6, "D": 0.35, "U": 0.0}
TIER_ORDER = ["A", "B", "C", "D", "U"]

ASR_CATEGORIES = ["dedicated-asr", "audio-llm", "asr+diarization-service"]


def norm_id(s: str | None) -> str:
    return re.sub(r"\s+", "-", (s or "").strip().lower())


def load_json(path):
    with open(path, encoding="utf-8-sig") as f:
        return json.load(f)


def read_csv(path):
    with open(path, encoding="utf-8-sig", newline="") as f:
        return list(csv.DictReader(f))


def load_catalog() -> dict[str, dict]:
    p = os.path.join(DATA, "model-catalog.json")
    if not os.path.exists(p):
        return {}
    return {m["model_id"]: m for m in load_json(p).get("models", [])}


def load_bench() -> list[dict]:
    p = os.path.join(DATA, "model-benchmarks.csv")
    return read_csv(p) if os.path.exists(p) else []


_NUM = re.compile(r"[-+]?\d+(?:[.,]\d+)?(?:[eE][-+]?\d+)?")


def fnum(v) -> float | None:
    """Parse a plain numeric cell. Returns None for ranges, inequalities or text (never guesses)."""
    if v is None:
        return None
    s = str(v).strip().replace(" ", "").replace(",", "")
    if not s or s.startswith(("<", ">", "~", "≈")):
        return None
    s = s.rstrip("%").strip()
    m = _NUM.fullmatch(s)
    return float(m.group(0)) if m else None


def tier_letter(t: str | None) -> str:
    t = (t or "U").strip().upper()[:1]
    return t if t in TIER_FACTOR else "U"


def tier_from_factor(f: float) -> str:
    """Conservative mapping of a weighted mean tier factor back to a letter (floor)."""
    if f >= 0.999:
        return "A"
    if f >= 0.85 - 1e-9:
        return "B"
    if f >= 0.6 - 1e-9:
        return "C"
    if f >= 0.35 - 1e-9:
        return "D"
    return "U"


def _as_list(v):
    if v is None:
        return []
    return v if isinstance(v, list) else [v]


def _clause_ok(m: dict, clause: dict) -> bool:
    cats = clause.get("categories")
    if cats and (m.get("category") not in cats):
        return False
    dep = clause.get("deployment_any")
    if dep and not (set(dep) & set(_as_list(m.get("deployment")))):
        return False
    for field, allowed in (clause.get("field_in") or {}).items():
        if str(m.get(field)).strip().lower() not in [str(a).lower() for a in allowed]:
            return False
    for field, banned in (clause.get("field_not_in") or {}).items():
        if str(m.get(field)).strip().lower() in [str(a).lower() for a in banned]:
            return False
    if clause.get("requires_local_artifact"):
        exempt = clause.get("local_artifact_exempt_categories") or ["os-engine"]
        if m.get("category") not in exempt and m.get("weights_available") is not True:
            return False
    return True


def eligibility(m: dict | None, spec: dict | None) -> tuple[str, str]:
    """Return (status, reason). status: 'eligible' | 'provisional' | 'excluded'.

    spec = {"any_of": [clause, ...]} or a single clause; plus global rules:
      exclude_lifecycle (default ["retired"]), rank_verification (default ["official-verified"]),
      provisional_verification (default ["leaderboard-only"]).
    """
    if m is None:
        return "excluded", "model id not in data/model-catalog.json"
    if m.get("count_as_distinct_model") is False:
        # build/route records (e.g. a CoreML conversion) and version-ambiguous family labels: ranked through their
        # canonical record, never as a separate leaderboard entry (wiring decision W14)
        cw = m.get("consolidate_with")
        return "excluded", "count_as_distinct_model=false (build/route or version-ambiguous family record)" + \
            (f"; consolidate with {', '.join(cw) if isinstance(cw, list) else cw}" if cw else "")
    spec = spec or {}
    clauses = spec.get("any_of") or [spec]
    if not any(_clause_ok(m, c) for c in clauses):
        return "excluded", f"outside board scope (category={m.get('category')}, deployment={m.get('deployment')})"
    life = (m.get("lifecycle") or "unknown").lower()
    if life in [x.lower() for x in spec.get("exclude_lifecycle", ["retired"])]:
        return "excluded", f"lifecycle {life}"
    vs = (m.get("verification_status") or "unknown").lower()
    if vs in spec.get("rank_verification", ["official-verified"]):
        return "eligible", ""
    if vs in spec.get("provisional_verification", ["leaderboard-only"]):
        return "provisional", f"verification_status {vs} (identity not confirmed on an official page)"
    return "excluded", f"verification_status {vs}"
