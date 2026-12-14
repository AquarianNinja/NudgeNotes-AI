"""Build Pareto charts, capability heatmap and rank-interval charts from the merged evidence.

Rule enforced here (spec §10): a chart only ever plots measurements from ONE evaluator and ONE benchmark
definition, so incompatible numbers never share axes. Every chart also writes its table view to
charts/data/<chart>.csv, including a pareto/dominated flag per point.

Inputs : data/model-benchmarks.csv (falls back to data/partials/*-benchmarks.csv), data/model-catalog.json,
         data/scoring/results.json (optional, for rank-interval charts)
Outputs: charts/*.svg, charts/data/*.csv, charts/CHARTS.md
Run    : python -I scripts/build_charts.py
"""
from __future__ import annotations

import csv
import glob
import json
import os
import re
import sys
from collections import defaultdict

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import svgcharts as sc  # noqa: E402

ROOT = os.path.dirname(HERE)
CH = os.path.join(ROOT, "charts")
CHD = os.path.join(CH, "data")
os.makedirs(CHD, exist_ok=True)

OPEN_PREFIXES = ("openai/whisper", "distil-whisper/", "nvidia/", "mistralai/voxtral", "ibm-granite/", "coherelabs/",
                 "kyutai/", "qwen/", "funaudiollm/", "facebook/", "microsoft/phi-4", "usefulsensors/", "moonshine",
                 "deepdml/", "systran/", "mobiuslabsgmbh/", "ggerganov/", "speechbrain/", "pyannote/")


def load_bench():
    p = os.path.join(ROOT, "data", "model-benchmarks.csv")
    paths = [p] if os.path.exists(p) else sorted(glob.glob(os.path.join(ROOT, "data", "partials", "*-benchmarks.csv")))
    rows = []
    for path in paths:
        with open(path, encoding="utf-8-sig", newline="") as f:
            rows += list(csv.DictReader(f))
    return rows


def load_catalog():
    p = os.path.join(ROOT, "data", "model-catalog.json")
    if not os.path.exists(p):
        return {}
    with open(p, encoding="utf-8") as f:
        return {m["model_id"]: m for m in json.load(f)["models"]}


BENCH = load_bench()
CAT = load_catalog()


def fnum(v):
    try:
        return float(str(v).replace(",", "").strip())
    except ValueError:
        return None


def display(r):
    m = re.search(r"display='([^']+)'", r.get("condition", ""))
    return m.group(1) if m else r["model_id"].split("/")[-1]


def host(r):
    m = re.search(r"via ([^;,]+)", r.get("condition", ""))
    return m.group(1).strip() if m else ""


def openness(mid):
    m = CAT.get(mid)
    if m and m.get("openness"):
        return "open-weight (hosted)" if m["openness"] in ("open-weight", "open-source") else "proprietary API"
    return "open-weight (hosted)" if mid.startswith(OPEN_PREFIXES) else "proprietary API"


def select(evaluator_prefix, metric, dataset_prefix=None, subset_prefix=None, condition_contains=None):
    out = {}
    for r in BENCH:
        if not r["evaluator"].startswith(evaluator_prefix) or r["metric"] != metric:
            continue
        if dataset_prefix and not r["dataset"].startswith(dataset_prefix):
            continue
        if subset_prefix and not r["subset"].startswith(subset_prefix):
            continue
        if condition_contains and condition_contains not in r["condition"]:
            continue
        v = fnum(r["value"])
        if v is None:
            continue
        key = (r["model_id"], host(r) or r["condition"][:40])
        out[key] = (v, r)
    return out


def join(a, b):
    """Join two metric selections on (model_id, host). When one side has no host in its condition text,
    fall back to model_id — but only if that model_id is unambiguous on the other side."""
    out = []
    by_mid_b = defaultdict(list)
    for kb in b:
        by_mid_b[kb[0]].append(kb)
    for k in a:
        if k in b:
            out.append((k, a[k], b[k]))
            continue
        cands = by_mid_b.get(k[0], [])
        if len(cands) == 1:
            out.append((k, a[k], b[cands[0]]))
    return out


INDEX = []


def emit(name, title, subtitle, x_label, y_label, pts, *, x_log=False, y_log=False, x_dir="min", y_dir="min",
         groups=None, footnote="", note=""):
    if len(pts) < 3:
        INDEX.append((name, title, f"Skipped — only {len(pts)} comparable points", note))
        return
    svg, front = sc.scatter(pts, title=title, subtitle=subtitle, x_label=x_label, y_label=y_label, x_log=x_log,
                            y_log=y_log, x_dir=x_dir, y_dir=y_dir, groups=groups, footnote=footnote)
    with open(os.path.join(CH, f"{name}.svg"), "w", encoding="utf-8") as f:
        f.write(svg)
    fid = {id(p) for p in front}
    with open(os.path.join(CHD, f"{name}.csv"), "w", encoding="utf-8", newline="") as f:
        w = csv.writer(f)
        w.writerow(["label", "model_id", "group", x_label, y_label, "pareto_optimal", "benchmark_ids"])
        for p in sorted(pts, key=lambda p: (p["y"], p["x"])):
            w.writerow([p["label"], p.get("model_id", ""), p.get("group", ""), p["x"], p["y"],
                        "yes" if id(p) in fid else "dominated", p.get("bids", "")])
    INDEX.append((name, title, f"{len(pts)} points, {len(front)} Pareto-optimal", note))


def point(label, x, y, group, mid, bids):
    return {"label": label, "x": x, "y": y, "group": group, "model_id": mid, "bids": bids}


# ---------------------------------------------------------------- C1/C2: Artificial Analysis batch
wer = select("Artificial Analysis", "WER", "AA-WER Index")
price = select("Artificial Analysis", "price_usd_per_hour")
speed = select("Artificial Analysis", "speed_factor")
grp = ["proprietary API", "open-weight (hosted)"]
pts = [point(display(r1), p, w, openness(k[0]), k[0], f"{r1['benchmark_id']};{r2['benchmark_id']}")
       for k, (w, r1), (p, r2) in join(wer, price) if p > 0]
emit("c1-aa-wer-vs-price", "Batch accuracy vs list price (Artificial Analysis)",
     "AA-WER Index v2.2 (AgentTalk 50% · VoxPopuli 25% · Earnings-22 25%, English) vs USD per audio hour; one point per model×host",
     "List price, USD per audio hour (log)", "AA-WER (%, log) — lower is better", pts, x_log=True, y_log=True, groups=grp,
     footnote="Source: artificialanalysis.ai STT leaderboard, page snapshot 2026-12-12. Single evaluator; prices are list prices.",
     note="WER vs cost (spec §10). Hosts of the same open-weight model appear as separate points.")
pts = [point(display(r1), s, w, openness(k[0]), k[0], f"{r1['benchmark_id']};{r2['benchmark_id']}")
       for k, (w, r1), (s, r2) in join(wer, speed) if s > 0]
emit("c2-aa-wer-vs-speed", "Batch accuracy vs processing speed (Artificial Analysis)",
     "AA-WER Index v2.2 vs speed factor (audio seconds processed per wall-clock second, 10-min file, network included)",
     "Speed factor, × real time (log)", "AA-WER (%, log) — lower is better", pts, x_log=True, y_log=True, x_dir="max", groups=grp,
     footnote="Batch throughput, NOT live latency. Source: artificialanalysis.ai, snapshot 2026-12-12.",
     note="WER vs processing speed (spec §10).")

# ---------------------------------------------------------------- C3: AA streaming
swer = select("Artificial Analysis", "WER", "AA-WER Streaming Index")
slat = select("Artificial Analysis", "latency_final_ms", "AA streaming")
pts = [point(display(r1), l, w, openness(k[0]), k[0], f"{r1['benchmark_id']};{r2['benchmark_id']}")
       for k, (w, r1), (l, r2) in join(swer, slat) if l > 0]
emit("c3-aa-streaming-wer-vs-latency", "Streaming accuracy vs final-transcript latency (Artificial Analysis)",
     "AA-WER Streaming Index (final transcripts) vs mean final latency after end-of-speech (real-time 20 ms chunks)",
     "Mean final latency after end of speech, ms (log)", "Streaming AA-WER (%, log) — lower is better", pts, x_log=True, y_log=True,
     groups=grp, footnote="AA publishes means only (no P95/P99). Source: artificialanalysis.ai, snapshot 2026-12-12.",
     note="WER vs latency (spec §10), live mode.")

# ---------------------------------------------------------------- C4: Coval (open runner) streaming
cw = select("Coval", "WER", "Coval STT pooled")
cl = select("Coval", "latency_final_ms_p50")
cwk = {k[0]: v for k, v in cw.items()}
clk = {k[0]: v for k, v in cl.items()}
pts = [point(k.split("/")[-1], clk[k][0], cwk[k][0], openness(k), k,
             f"{cwk[k][1]['benchmark_id']};{clk[k][1]['benchmark_id']}") for k in cwk if k in clk and clk[k][0] > 0]
emit("c4-coval-wer-vs-latency", "Streaming accuracy vs P50 final latency (Coval open runner)",
     "Pooled WER over voice-agent turns + WildASR clean/clipping/far-field/noise-gap/phone-codec/accent sets vs P50 final latency (fixed probe clip)",
     "P50 final latency, ms (log)", "Pooled WER (%, log) — lower is better", pts, x_log=True, y_log=True, groups=grp,
     footnote="Source: benchmarks.coval.ai (30-day averages to 2026-12-13). Different evaluator from C3 — do not compare values across charts.",
     note="Second, independent view of WER vs live latency.")

# ---------------------------------------------------------------- C5/C6: HF Open ASR Leaderboard paper snapshot
ow = select("HF Open ASR Leaderboard (arXiv", "WER", "Open ASR Leaderboard short-form")
orx = select("HF Open ASR Leaderboard (arXiv", "RTFx", "Open ASR Leaderboard short-form")
owk = {k[0]: v for k, v in ow.items()}
ork = {k[0]: v for k, v in orx.items()}
pts = [point(k.split("/")[-1], ork[k][0], owk[k][0], "open-weight model", k,
             f"{owk[k][1]['benchmark_id']};{ork[k][1]['benchmark_id']}") for k in owk if k in ork and ork[k][0] > 0]
emit("c5-oal-wer-vs-rtfx", "Open models: accuracy vs throughput (Open ASR Leaderboard paper snapshot)",
     "Short-form English macro-average WER (8 sets, pre-cleaning) vs RTFx on one NVIDIA A100-80GB",
     "RTFx on A100 (log)", "Average WER (%) — lower is better", pts, x_log=True, x_dir="max",
     footnote="Source: arXiv 2510.06961 v4 (snapshot 2026-03-27). Superseded by leaderboard v1.19 dataset mix — values not comparable to current averages.",
     note="WER vs processing speed for open-weight models.")


def params_b(mid):
    m = CAT.get(mid) or {}
    s = str(m.get("parameters") or "")
    mm = re.search(r"([\d.]+)\s*([BM])", s, re.I)
    if not mm:
        return None
    v = float(mm.group(1))
    return v if mm.group(2).upper() == "B" else v / 1000


pts = []
for k, (w, r) in owk.items():
    pb = params_b(k)
    if pb:
        pts.append(point(k.split("/")[-1], pb, w, "open-weight model", k, r["benchmark_id"]))
emit("c6-oal-wer-vs-params", "Open models: accuracy vs model size (Open ASR Leaderboard paper snapshot)",
     "Short-form English macro-average WER vs parameter count (catalog)",
     "Parameters, billions (log)", "Average WER (%) — lower is better", pts, x_log=True,
     footnote="Parameter counts from model cards via the catalog. Source of WER: arXiv 2510.06961 v4.",
     note="WER vs model size (spec §10).")

# ---------------------------------------------------------------- C7/C8: AA diarization
dw = select("Artificial Analysis", "WDER", "AA Diarization Index (97")
pts = [point(display(r1), p, w, openness(k[0]), k[0], f"{r1['benchmark_id']};{r2['benchmark_id']}")
       for k, (w, r1), (p, r2) in join(dw, price) if p > 0]
emit("c7-aa-wder-vs-price", "Diarization accuracy vs list price (Artificial Analysis)",
     "Word diarization error rate (AA Diarization Index: 97 conversations, 2–8 speakers, equal mean of speaker bands) vs USD per hour",
     "List price, USD per audio hour (log)", "WDER (%, log) — lower is better", pts, x_log=True, y_log=True, groups=grp,
     footnote="Batch APIs with diarization on, speaker count not given. Source: artificialanalysis.ai, snapshot 2026-12-12.",
     note="Diarization accuracy vs cost (spec §10).")
pts = [point(display(r1), s, w, openness(k[0]), k[0], f"{r1['benchmark_id']};{r2['benchmark_id']}")
       for k, (w, r1), (s, r2) in join(dw, speed) if s > 0]
emit("c8-aa-wder-vs-speed", "Diarization accuracy vs processing speed (Artificial Analysis)",
     "WDER (AA Diarization Index) vs batch speed factor (transcription-only speed test; diarization may add time)",
     "Speed factor, × real time (log)", "WDER (%, log) — lower is better", pts, x_log=True, y_log=True, x_dir="max", groups=grp,
     footnote="Speed factor is measured without diarization by AA — treat as an approximation of diarized latency.",
     note="Diarization accuracy vs latency (spec §10) — approximation, see footnote.")

# ---------------------------------------------------------------- C9/C10: Picovoice (local + cloud engines, vendor-run)
pw = select("Picovoice", "WER", "Average of 4")
pc = select("Picovoice", "core_hours_per_100h_audio")
pd = select("Picovoice", "disk_mb")
pwk = {k[0]: v for k, v in pw.items()}
pck = {k[0]: v for k, v in pc.items()}
pdk = {k[0]: v for k, v in pd.items()}
pts = [point(k.split("/")[-1], pck[k][0], pwk[k][0], "local engine", k,
             f"{pwk[k][1]['benchmark_id']};{pck[k][1]['benchmark_id']}") for k in pwk if k in pck and pck[k][0] > 0]
emit("c9-picovoice-wer-vs-compute", "Local engines: accuracy vs CPU compute (Picovoice benchmark, vendor-run)",
     "Average WER over 4 read/clean sets vs CPU core-hours per 100 h of audio",
     "Core-hours per 100 h audio (log)", "Average WER (%) — lower is better", pts, x_log=True,
     footnote="Tier C: run by Picovoice, includes its own engines; read speech, not meetings. Open code: github.com/Picovoice/speech-to-text-benchmark.",
     note="Local accuracy vs compute/energy proxy (spec §10).")
pts = [point(k.split("/")[-1], pdk[k][0], pwk[k][0], "local engine", k,
             f"{pwk[k][1]['benchmark_id']};{pdk[k][1]['benchmark_id']}") for k in pwk if k in pdk and pdk[k][0] > 0]
emit("c10-picovoice-wer-vs-disk", "Local engines: accuracy vs model size on disk (Picovoice benchmark, vendor-run)",
     "Average WER over 4 read/clean sets vs model disk footprint (MB)",
     "Disk footprint, MB (log)", "Average WER (%) — lower is better", pts, x_log=True,
     footnote="Tier C, vendor-run. RAM is reported for only a few streaming engines; disk is used as the footprint proxy.",
     note="Local accuracy vs footprint (spec §10: accuracy vs RAM — RAM data too sparse; disk used).")

# ---------------------------------------------------------------- H1: cloud capability heatmap from catalog
if CAT:
    cols = ["Streaming", "Batch diar.", "Live diar.", "Word ts", "Keyterms", "Code-switch", "BYOK", "Lifecycle"]
    rows, cells = [], {}
    cloud = [m for m in CAT.values() if "cloud-api" in (m.get("deployment") or []) and
             m.get("category") in ("dedicated-asr", "audio-llm", "asr+diarization-service")]
    cloud.sort(key=lambda m: (m.get("developer") or "", m.get("name") or ""))
    for m in cloud[:60]:
        name = f"{m.get('name') or m['model_id']}"[:34]
        rows.append(name)
        st = (m.get("streaming") or "unknown").lower()
        cells[(name, "Streaming")] = (4, "native") if st == "native" else ((2, "simulated") if st == "simulated" else ((0, "no") if st == "none" else (None, "?")))
        nd = (m.get("native_diarization") or "unknown").lower()
        notes = (m.get("diarization_notes") or "").lower()
        cells[(name, "Batch diar.")] = (4, "yes") if nd == "yes" else ((0, "no") if nd == "no" else (None, "?"))
        live = "stream" in notes or "real-time" in notes or "realtime" in notes or "live" in notes
        neg = "no stream" in notes or "batch only" in notes or "not in stream" in notes or "not available in stream" in notes
        cells[(name, "Live diar.")] = (0, "no") if (nd == "no" or neg) else ((3, "documented") if (nd == "yes" and live) else (None, "?"))
        ts = (m.get("timestamps") or "unknown").lower()
        cells[(name, "Word ts")] = (4, "word") if ts.startswith("word") else ((2, "segment") if ts.startswith("seg") else ((0, "none") if ts == "none" else (None, "?")))
        kp = (m.get("keyword_prompting") or "").lower()
        cells[(name, "Keyterms")] = (0, "none") if kp in ("none", "no") else ((3, "yes") if kp and kp != "unknown" else (None, "?"))
        cs = (m.get("code_switching") or "unknown").lower()
        cells[(name, "Code-switch")] = {"documented": (4, "documented"), "claimed": (2, "claimed"), "not-supported": (0, "no")}.get(cs, (None, "?"))
        byok = {(r.get("byok") or "").lower() for r in m.get("routes") or []}
        cells[(name, "BYOK")] = (4, "yes") if "yes" in byok else ((0, "no") if "no" in byok else (None, "?"))
        lc = (m.get("lifecycle") or "unknown")
        cells[(name, "Lifecycle")] = {"GA": (4, "GA"), "preview": (2, "preview"), "beta": (2, "beta"),
                                      "deprecated": (0, "deprecated"), "retired": (0, "retired")}.get(lc, (None, lc))
    svg = sc.heatmap(rows, cols, cells, title="Cloud ASR capability matrix (catalog, documented capabilities)",
                     subtitle="Darker = stronger documented support; '?' = not verified. From official documentation (Tier C), audited.",
                     legend="Cells carry text labels so meaning never relies on colour. Source: data/model-catalog.json.")
    with open(os.path.join(CH, "h1-cloud-capabilities.svg"), "w", encoding="utf-8") as f:
        f.write(svg)
    with open(os.path.join(CHD, "h1-cloud-capabilities.csv"), "w", encoding="utf-8", newline="") as f:
        w = csv.writer(f)
        w.writerow(["model"] + cols)
        for r in rows:
            w.writerow([r] + [cells.get((r, c), (None, "?"))[1] for c in cols])
    INDEX.append(("h1-cloud-capabilities", "Cloud ASR capability matrix", f"{len(rows)} models", "Heatmap (spec §10)"))

# ---------------------------------------------------------------- R*: rank intervals from scoring results
rp = os.path.join(ROOT, "data", "scoring", "results.json")
if os.path.exists(rp):
    with open(rp, encoding="utf-8") as f:
        res = json.load(f)
    for b, out in res["boards"].items():
        ents = [{"label": (CAT.get(e["model_id"], {}).get("name") or e["model_id"])[:44], "rank": e["rank"],
                 "p5": e["rank_p5"], "p95": e["rank_p95"], "score": e["score"]} for e in out["ranked"]][:40]
        if len(ents) < 2:
            continue
        svg = sc.rank_intervals(ents, title=f"{out['title']} — rank stability",
                                subtitle="Sensitivity of each model's rank to the weighting scheme")
        with open(os.path.join(CH, f"r-{b}.svg"), "w", encoding="utf-8") as f:
            f.write(svg)
        INDEX.append((f"r-{b}", f"{out['title']} — rank stability", f"{len(ents)} ranked models", "Sensitivity analysis (spec §09)"))


# ---------------------------------------------------------------- P*: board score vs scored effective price
# Both axes are this programme's own single-definition measures (board score from score.py; effective list price
# from the verified price tables, wiring decisions W17-W24), so the one-evaluator rule is respected.
def load_price(kind):
    out = {}
    for p in sorted(glob.glob(os.path.join(ROOT, "data", "scoring", "tables", f"price-cloud-{kind}.d", "*.csv"))):
        with open(p, encoding="utf-8", newline="") as f:
            for r in csv.DictReader(f):
                v = fnum(r.get("value", ""))
                if v is not None and v > 0:
                    out[r["model_id"]] = v
    return out


for suffix, fname, tag in (("", "results.json", "internal — includes Artificial Analysis rows"),
                           ("-noaa", "results-noaa.json", "no-AA variant")):
    rp2 = os.path.join(ROOT, "data", "scoring", fname)
    if not os.path.exists(rp2):
        continue
    with open(rp2, encoding="utf-8") as f:
        res2 = json.load(f)
    for b, kind, title, cw in (("cloud-batch", "batch", "Cloud batch suitability vs effective price", "10%"),
                               ("cloud-realtime", "stream", "Cloud real-time suitability vs effective price", "5%")):
        out = res2.get("boards", {}).get(b)
        if not out:
            continue
        prices = load_price(kind)
        pts = [point((CAT.get(e["model_id"], {}).get("name") or e["model_id"])[:30], prices[e["model_id"]], e["score"],
                     openness(e["model_id"]), e["model_id"], "")
               for e in out["ranked"] if e["model_id"] in prices]
        emit(f"p-{b}-score-vs-price{suffix}", f"{title} ({tag})",
             f"Ranked models only. Board score 0–10 under R1 weights (cost is {cw} of the score) vs scored effective "
             f"{kind} price (cheapest pay-as-you-go tier, diarization surcharge included where sold)",
             "Effective list price, USD per audio hour (log)", "Board score 0–10 — higher is better", pts, x_log=True,
             y_dir="max", groups=grp,
             footnote=("Sources: data/scoring/" + fname + "; data/scoring/tables/price-cloud-" + kind + ".d/. "
                       + ("Internal decision material: scores use Artificial Analysis data (artificialanalysis.ai)."
                          if not suffix else "Artificial Analysis rows removed.")),
             note="Accuracy/suitability vs cost Pareto view (spec §10), from this programme's own scores.")

with open(os.path.join(CH, "CHARTS.md"), "w", encoding="utf-8") as f:
    f.write("# Chart index (generated by scripts/build_charts.py)\n\n| Chart | Title | Content | Purpose |\n|---|---|---|---|\n")
    for name, title, content, note in INDEX:
        link = f"[{name}]({name}.svg)" if not content.startswith("Skipped") else name
        f.write(f"| {link} | {title} | {content} | {note} |\n")
for row in INDEX:
    print(" | ".join(row))
