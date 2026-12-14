"""Generate 13-bibliography.md (spec §19 deliverable 23) from data/source-registry.csv.

Every source appears once (deduplicated by URL in merge_data.py); alternative ids used by other
workstreams are listed so any in-text citation [S-WSxx-NNN] can be resolved.
Run: python -I scripts/build_bibliography.py
"""
import csv
import os
from collections import defaultdict

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
TYPE_ORDER = ["leaderboard", "paper", "dataset-page", "model-card", "repo", "official-docs", "pricing-page", "legal",
              "blog-independent", "blog-vendor", "news", "forum"]
TYPE_TITLE = {"leaderboard": "Leaderboards and benchmark sites", "paper": "Academic papers and preprints",
              "dataset-page": "Dataset pages", "model-card": "Model cards", "repo": "Code repositories",
              "official-docs": "Official documentation", "pricing-page": "Pricing pages",
              "legal": "Licences, terms and legal texts", "blog-independent": "Independent analyses and blogs",
              "blog-vendor": "Vendor blogs and announcements", "news": "News", "forum": "Forums and community"}


def main():
    with open(os.path.join(ROOT, "data", "source-registry.csv"), encoding="utf-8-sig", newline="") as f:
        rows = list(csv.DictReader(f))
    # user decision 2026-12-14: research on vendors/hosts whose sites returned HTTP 503 is dropped completely
    import re as _re
    blocked = _re.compile(r"(deepgram\.com|together\.ai|sarvam\.ai|(^|[/.])x\.ai|grok\.com|inworld\.ai)", _re.I)
    n0 = len(rows)
    about_dropped = _re.compile(r"deepgram|\bgrok\b|inworld|saaras|sarvam(?!.*diarbench)", _re.I)
    rows = [r for r in rows if not blocked.search(r.get("url") or "")
            and not (about_dropped.search(r.get("title") or "") and "diarbench" not in (r.get("title") or "").lower()
                     and "diarbench" not in (r.get("url") or "").lower())]
    print(f"bibliography: {n0 - len(rows)} sources of dropped blocked-source vendors/hosts left out")
    groups = defaultdict(list)
    for r in rows:
        t = (r.get("source_type") or "other").strip().lower()
        groups[t if t in TYPE_TITLE else "other"].append(r)
    tiers = defaultdict(int)
    for r in rows:
        tiers[(r.get("tier") or "?").strip()[:1] or "?"] += 1
    out = ["# 13 — Bibliography", "",
           f"Generated from `data/source-registry.csv` by `scripts/build_bibliography.py`. **{len(rows)} unique sources** "
           f"(deduplicated by URL). Evidence tiers: " + ", ".join(f"{k}: {v}" for k, v in sorted(tiers.items())) + ".",
           "", "Citation ids in the deliverables (e.g. `[S-WS03-008]`) resolve here; ids that other workstreams used for "
           "the same URL are listed as *also*. Access dates are the date each workstream fetched the page.", ""]
    for t in TYPE_ORDER + ["other"]:
        items = groups.get(t)
        if not items:
            continue
        out += [f"## {TYPE_TITLE.get(t, 'Other sources')} ({len(items)})", ""]
        for r in sorted(items, key=lambda r: ((r.get("publisher") or "").lower(), (r.get("title") or "").lower())):
            also = f" · also {r['also_ids'].replace(';', ', ')}" if r.get("also_ids") else ""
            date = r.get("published_or_updated") or "n.d."
            out.append(f"- **[{r['source_id']}]** {r.get('title') or '(untitled)'} — {r.get('publisher') or 'unknown publisher'}"
                       f" ({date}; accessed {r.get('accessed') or '?'}) · Tier {r.get('tier') or '?'} · <{r.get('url')}>{also}")
        out.append("")
    with open(os.path.join(ROOT, "13-bibliography.md"), "w", encoding="utf-8") as f:
        f.write("\n".join(out))
    print(f"{len(rows)} sources written")


if __name__ == "__main__":
    main()
