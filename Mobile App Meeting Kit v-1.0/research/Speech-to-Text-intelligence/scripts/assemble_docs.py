"""Assemble the deliverables 02-12 from section files in drafts/sections/, expanding generated includes.

Manifest: deliverable -> (title, ordered list of section files). Every deliverable is written by synthesis agents as
section files; the final top-level file is always produced here, so generated numbers (leaderboards, matrices) are
copied verbatim and never retyped. A line of the form
    <!-- include: generated/<name>.md -->
inside a section is replaced by drafts/generated/<name>.md (written by scripts/render_leaderboards.py and
scripts/build_matrices.py). A missing section or include is shown in the output and reported, never skipped silently.
Section files are written with links relative to the deliverable location (research/stt-intelligence/).
Run: python -I scripts/assemble_docs.py   [--only 03-cloud-asr-models.md,...]
"""
import os
import re
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SEC = os.path.join(ROOT, "drafts", "sections")
DRAFTS = os.path.join(ROOT, "drafts")
INCLUDE = re.compile(r"^\s*<!--\s*include:\s*([\w./-]+)\s*-->\s*$")
MANIFEST = {
    "02-executive-summary.md": ("02 — Executive Summary and Final Decision Framework",
                                ["02a-executive-summary.md", "02b-decision-framework.md"]),
    "03-cloud-asr-models.md": ("03 — Global ASR Landscape, Cloud Leaderboard A and Cloud Value (G1)",
                               ["03a-landscape.md", "03b-cloud-leaderboards.md", "03c-model-matrix.md"]),
    "04-local-asr-models.md": ("04 — Local ASR Models: Leaderboard B, Device Classes and Local Value (G2)",
                               ["04-local-asr.md"]),
    "05-streaming-asr.md": ("05 — Real-Time (Streaming) ASR: Leaderboard C",
                            ["05-streaming-asr.md"]),
    "06-speaker-diarization.md": ("06 — Speaker Diarization: Leaderboard D and ASR + Diarization Combinations",
                                  ["06a-diarization.md", "06b-combinations.md"]),
    "07-benchmark-analysis.md": ("07 — Benchmark Analysis, Datasets, Pareto Frontiers and Leaderboards E–F",
                                 ["07a-benchmarks-datasets-pareto.md", "07b-leaderboards-e-f.md", "07c-benchmark-protocol.md"]),
    "08-device-compatibility.md": ("08 — Mobile, Desktop and Server Compatibility",
                                   ["08-device-compatibility.md"]),
    "09-pricing-and-licensing.md": ("09 — Pricing, BYOK, Total Cost and Licensing",
                                    ["09a-pricing-byok-tco.md", "09b-licensing-security-privacy.md"]),
    "10-recommended-architecture.md": ("10 — Real-World Meeting Audio, Recommended Architecture and Model-Selection Experience",
                                       ["10a-meeting-audio.md", "10b-architecture.md", "10c-model-selection-ux.md"]),
    "11-integration-roadmap.md": ("11 — Prioritised Model Integration Roadmap",
                                  ["11-integration-roadmap.md"]),
    "12-verification-report.md": ("12 — Verification Report: Review Stages, Audit Findings and Unresolved Limitations",
                                  ["12-verification-report.md"]),
}


def expand(lines, missing_inc, part):
    out = []
    for ln in lines:
        m = INCLUDE.match(ln)
        if not m:
            out.append(ln)
            continue
        p = os.path.normpath(os.path.join(DRAFTS, m.group(1)))
        if not p.startswith(DRAFTS) or not os.path.exists(p):
            missing_inc.append(f"{part} -> {m.group(1)}")
            out.append(f"> **Missing generated content:** `{m.group(1)}` — run the generator scripts.")
            continue
        with open(p, encoding="utf-8") as f:
            out += f.read().rstrip().splitlines()
    return out


def main() -> int:
    only = set(sys.argv[sys.argv.index("--only") + 1].split(",")) if "--only" in sys.argv else None
    missing, missing_inc = [], []
    for target, (title, parts) in MANIFEST.items():
        if only and target not in only:
            continue
        multi = len(parts) > 1
        chunks = [f"# {title}\n"]
        if multi:
            chunks.append("> Assembled from section files by `scripts/assemble_docs.py`; each part was written by a separate "
                          "synthesis agent and reviewed in the verification stages (see [12-verification-report.md]"
                          "(12-verification-report.md)).\n")
        toc, present = [], 0
        for p in parts:
            path = os.path.join(SEC, p)
            if not os.path.exists(path):
                missing.append(p)
                chunks.append(f"\n> **Missing section:** `{p}` — not yet written.\n")
                continue
            present += 1
            with open(path, encoding="utf-8") as f:
                lines = f.read().strip().splitlines()
            if lines and lines[0].startswith("# "):
                if multi:      # demote a part's H1 to H2 so the document has one H1
                    lines[0] = "#" + lines[0]
                    toc.append(lines[0].lstrip("# ").strip())
                else:          # a single part's H1 is replaced by the manifest title
                    lines = lines[1:]
            chunks.append("\n" + "\n".join(expand(lines, missing_inc, p)) + "\n")
        if toc:
            chunks.insert(2, "**Parts:** " + " · ".join(toc) + "\n")
        if present:
            with open(os.path.join(ROOT, target), "w", encoding="utf-8") as f:
                f.write("\n".join(chunks))
        print(f"{target}: {present}/{len(parts)} parts" + ("" if present else " (not written)"))
    if missing:
        print("MISSING SECTIONS:", ", ".join(missing))
    if missing_inc:
        print("MISSING INCLUDES:", ", ".join(missing_inc))
    return 0


if __name__ == "__main__":
    sys.exit(main())
