"""Dependency-free SVG chart primitives (scatter with Pareto frontier, heatmap, rank-interval dot plot).

Design rules follow the dataviz reference method: categorical hues in fixed order (≤3 series on a
scatter — all-pairs CVD limit), thin marks, ≥8px markers with a 2px surface ring, recessive grid,
text in text inks (never series colours), light + dark mode selected via CSS variables, a <title>
tooltip on every mark (visible when the SVG is opened directly in a browser), and a table view is
always emitted next to each chart in the Markdown deliverables.
"""
from __future__ import annotations

import html
import math

STYLE = """
<style>
  svg { --surface:#ffffff; --ink:#191919; --ink2:#666666; --grid:#e7e7e7; --axis:#c2c2c2;
        --s1:#257de0; --s2:#f47230; --s3:#00b894; --front:#191919; --seq0:#cce3fd; --seq1:#0e3d7e; }
  @media (prefers-color-scheme: dark) {
    svg { --surface:#191919; --ink:#efefef; --ink2:#9c9c9c; --grid:#303030; --axis:#474747;
          --s1:#338ced; --s2:#e76624; --s3:#00a888; --front:#efefef; }
  }
  text { font-family: system-ui, -apple-system, "Segoe UI", sans-serif; fill: var(--ink); }
  .t2 { fill: var(--ink2); font-size: 11px; }
  .title { font-size: 15px; font-weight: 600; }
  .sub { fill: var(--ink2); font-size: 11.5px; }
  .grid { stroke: var(--grid); stroke-width: 1; }
  .axis { stroke: var(--axis); stroke-width: 1; }
  .lbl { font-size: 10.5px; }
  .front { stroke: var(--front); stroke-width: 1.5; fill: none; stroke-dasharray: 4 3; opacity: .7; }
  .ring { stroke: var(--surface); stroke-width: 2; }
</style>
"""
SERIES = ["var(--s1)", "var(--s2)", "var(--s3)"]
SHAPES = ["circle", "square", "diamond"]


def _esc(s) -> str:
    return html.escape(str(s), quote=True)


def _ticks(lo, hi, log=False, n=6):
    if log:
        lo_e, hi_e = math.floor(math.log10(lo)), math.ceil(math.log10(hi))
        out = []
        for e in range(lo_e, hi_e + 1):
            for m in (1, 2, 5):
                v = m * 10 ** e
                if lo <= v <= hi:
                    out.append(v)
        return out
    span = hi - lo
    raw = span / n
    mag = 10 ** math.floor(math.log10(raw)) if raw > 0 else 1
    step = min((m * mag for m in (1, 2, 2.5, 5, 10) if m * mag >= raw), default=mag)
    start = math.ceil(lo / step) * step
    out, v = [], start
    while v <= hi + 1e-9:
        out.append(round(v, 10))
        v += step
    return out


def _fmt(v):
    if abs(v) >= 1000:
        return f"{v/1000:g}k"
    if abs(v) >= 10 or v == int(v):
        return f"{v:g}"
    return f"{v:.2g}"


def pareto(points, x_dir="min", y_dir="min"):
    """Return the non-dominated subset. A point is dominated if another is at least as good on both axes
    and strictly better on one."""
    sx = 1 if x_dir == "min" else -1
    sy = 1 if y_dir == "min" else -1
    front = []
    for p in points:
        dominated = False
        for q in points:
            if q is p:
                continue
            if sx * q["x"] <= sx * p["x"] and sy * q["y"] <= sy * p["y"] and (sx * q["x"] < sx * p["x"] or sy * q["y"] < sy * p["y"]):
                dominated = True
                break
        if not dominated:
            front.append(p)
    return sorted(front, key=lambda p: p["x"])


def scatter(points, *, title, subtitle, x_label, y_label, x_log=False, y_log=False, x_dir="min", y_dir="min",
            groups=None, footnote="", width=860, height=560, label_all=False, max_labels=14):
    """points: [{x, y, label, group}] ; groups: ordered list of ≤3 group names."""
    groups = groups or sorted({p.get("group", "") for p in points})
    if len(groups) > 3:
        raise ValueError("scatter supports at most 3 categorical series (all-pairs CVD cap)")
    ml, mr, mt, mb = 78, 30, 70, 92
    pw, ph = width - ml - mr, height - mt - mb
    xs = [p["x"] for p in points]
    ys = [p["y"] for p in points]

    def bounds(vals, log):
        lo, hi = min(vals), max(vals)
        if log:
            return lo / 1.4, hi * 1.4
        pad = (hi - lo) * 0.08 or (abs(hi) * 0.1 or 1)
        return max(0, lo - pad) if lo >= 0 else lo - pad, hi + pad

    x0, x1 = bounds(xs, x_log)
    y0, y1 = bounds(ys, y_log)

    def X(v):
        if x_log:
            return ml + (math.log10(v) - math.log10(x0)) / (math.log10(x1) - math.log10(x0)) * pw
        return ml + (v - x0) / (x1 - x0) * pw

    def Y(v):
        if y_log:
            return mt + ph - (math.log10(v) - math.log10(y0)) / (math.log10(y1) - math.log10(y0)) * ph
        return mt + ph - (v - y0) / (y1 - y0) * ph

    out = [f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {width} {height}" width="{width}" height="{height}" role="img" aria-label="{_esc(title)}">',
           STYLE, f'<rect width="{width}" height="{height}" fill="var(--surface)"/>',
           f'<text x="{ml}" y="26" class="title">{_esc(title)}</text>',
           f'<text x="{ml}" y="45" class="sub">{_esc(subtitle)}</text>']
    for t in _ticks(y0, y1, y_log):
        yy = Y(t)
        out.append(f'<line x1="{ml}" x2="{ml+pw}" y1="{yy:.1f}" y2="{yy:.1f}" class="grid"/>')
        out.append(f'<text x="{ml-8}" y="{yy+4:.1f}" class="t2" text-anchor="end">{_fmt(t)}</text>')
    for t in _ticks(x0, x1, x_log):
        xx = X(t)
        out.append(f'<line x1="{xx:.1f}" x2="{xx:.1f}" y1="{mt}" y2="{mt+ph}" class="grid"/>')
        out.append(f'<text x="{xx:.1f}" y="{mt+ph+16}" class="t2" text-anchor="middle">{_fmt(t)}</text>')
    out.append(f'<line x1="{ml}" x2="{ml+pw}" y1="{mt+ph}" y2="{mt+ph}" class="axis"/>')
    out.append(f'<line x1="{ml}" x2="{ml}" y1="{mt}" y2="{mt+ph}" class="axis"/>')
    out.append(f'<text x="{ml+pw/2}" y="{mt+ph+38}" class="t2" text-anchor="middle">{_esc(x_label)}</text>')
    out.append(f'<text transform="translate(20 {mt+ph/2}) rotate(-90)" class="t2" text-anchor="middle">{_esc(y_label)}</text>')
    front = pareto(points, x_dir, y_dir)
    if len(front) > 1:
        d = " ".join(f"{'M' if i == 0 else 'L'}{X(p['x']):.1f},{Y(p['y']):.1f}" for i, p in enumerate(front))
        out.append(f'<path d="{d}" class="front"><title>Pareto frontier (non-dominated models)</title></path>')
    front_ids = {id(p) for p in front}
    for p in points:
        gi = groups.index(p.get("group", groups[0])) if p.get("group") in groups else 0
        cx, cy = X(p["x"]), Y(p["y"])
        col = SERIES[gi]
        tip = f'{p["label"]} — {x_label}: {p["x"]:g}; {y_label}: {p["y"]:g}' + (" · Pareto-optimal" if id(p) in front_ids else "")
        if SHAPES[gi] == "circle":
            mark = f'<circle cx="{cx:.1f}" cy="{cy:.1f}" r="5" fill="{col}" class="ring">'
        elif SHAPES[gi] == "square":
            mark = f'<rect x="{cx-4.5:.1f}" y="{cy-4.5:.1f}" width="9" height="9" rx="1.5" fill="{col}" class="ring">'
        else:
            mark = f'<path d="M{cx:.1f},{cy-6:.1f} L{cx+6:.1f},{cy:.1f} L{cx:.1f},{cy+6:.1f} L{cx-6:.1f},{cy:.1f} Z" fill="{col}" class="ring">'
        tag = mark.split(" ")[0][1:]
        out.append(f'{mark}<title>{_esc(tip)}</title></{tag}>')
    # selective direct labels (frontier points first) with collision-aware placement: try 8 candidate
    # positions around the point; skip the label if none is free (the point stays in the table view + tooltip)
    labelled = list(front)[:max_labels]
    if label_all:
        labelled = points
    boxes = [(cx - 6, cy - 6, cx + 6, cy + 6) for cx, cy in ((X(p["x"]), Y(p["y"])) for p in points)]
    placed_boxes = []

    def free(b):
        if b[0] < ml or b[2] > ml + pw or b[1] < mt or b[3] > mt + ph:
            return False
        for o in placed_boxes:
            if not (b[2] < o[0] or b[0] > o[2] or b[3] < o[1] or b[1] > o[3]):
                return False
        return True

    skipped = 0
    for p in labelled:
        cx, cy = X(p["x"]), Y(p["y"])
        txt = p["label"] if len(p["label"]) <= 26 else p["label"][:25] + "…"
        w = 5.7 * len(txt) + 2
        cands = [(cx + 8, cy - 8, "start"), (cx + 8, cy + 13, "start"), (cx - 8, cy - 8, "end"), (cx - 8, cy + 13, "end"),
                 (cx + 8, cy - 20, "start"), (cx - 8, cy - 20, "end"), (cx + 8, cy + 25, "start"), (cx - 8, cy + 25, "end")]
        done = False
        for lx, ly, anchor in cands:
            b = (lx, ly - 10, lx + w, ly + 2) if anchor == "start" else (lx - w, ly - 10, lx, ly + 2)
            if free(b):
                placed_boxes.append(b)
                out.append(f'<text x="{lx:.1f}" y="{ly:.1f}" class="lbl" text-anchor="{anchor}">{_esc(txt)}</text>')
                done = True
                break
        if not done:
            skipped += 1
    if skipped:
        out.append(f'<text x="{ml + pw}" y="{mt - 6}" class="t2" text-anchor="end">{skipped} frontier label(s) omitted for legibility — see table view</text>')
    # legend (≥2 series)
    lx = ml
    ly = height - 34
    if len(groups) >= 2:
        for gi, g in enumerate(groups):
            col = SERIES[gi]
            if SHAPES[gi] == "circle":
                out.append(f'<circle cx="{lx+5}" cy="{ly-4}" r="5" fill="{col}"/>')
            elif SHAPES[gi] == "square":
                out.append(f'<rect x="{lx}" y="{ly-9}" width="9" height="9" rx="1.5" fill="{col}"/>')
            else:
                out.append(f'<path d="M{lx+5},{ly-10} L{lx+11},{ly-4} L{lx+5},{ly+2} L{lx-1},{ly-4} Z" fill="{col}"/>')
            out.append(f'<text x="{lx+16}" y="{ly}" class="t2">{_esc(g)}</text>')
            lx += 24 + 7 * len(g)
    out.append(f'<path d="M{lx+4},{ly-4} L{lx+30},{ly-4}" class="front"/><text x="{lx+36}" y="{ly}" class="t2">Pareto frontier</text>')
    if footnote:
        out.append(f'<text x="{ml}" y="{height-12}" class="t2">{_esc(footnote)}</text>')
    out.append("</svg>")
    return "\n".join(out), front


def heatmap(rows, cols, cells, *, title, subtitle, legend, width=None, cell_w=92, cell_h=24, row_label_w=230):
    """cells[(row, col)] = (level 0..4 or None, text). Sequential single-hue (blue) ramp; text label in every cell
    so meaning never relies on colour alone."""
    ramp_light = ["#f4f4f4", "#cce3fd", "#84b9f3", "#338ced", "#1757ac"]
    ramp_dark = ["#2a2a2a", "#0f4a96", "#1b64be", "#338ced", "#84b9f3"]
    ink_on = ["#191919", "#191919", "#191919", "#ffffff", "#ffffff"]
    ink_on_dark = ["#efefef", "#efefef", "#ffffff", "#ffffff", "#0b0b0b"]
    width = width or row_label_w + cell_w * len(cols) + 30
    height = 96 + cell_h * len(rows) + 46
    css = "".join(f".c{i}{{fill:{ramp_light[i]}}} .k{i}{{fill:{ink_on[i]}}}" for i in range(5))
    css_d = "".join(f".c{i}{{fill:{ramp_dark[i]}}} .k{i}{{fill:{ink_on_dark[i]}}}" for i in range(5))
    out = [f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {width} {height}" width="{width}" height="{height}" role="img" aria-label="{_esc(title)}">',
           STYLE.replace("</style>", f"{css} .cn{{fill:var(--surface)}} @media (prefers-color-scheme: dark) {{ {css_d} }}</style>"),
           f'<rect width="{width}" height="{height}" fill="var(--surface)"/>',
           f'<text x="16" y="26" class="title">{_esc(title)}</text>',
           f'<text x="16" y="45" class="sub">{_esc(subtitle)}</text>']
    y0 = 84
    for ci, c in enumerate(cols):
        out.append(f'<text x="{row_label_w + ci*cell_w + cell_w/2}" y="{y0-8}" class="t2" text-anchor="middle">{_esc(c)}</text>')
    for ri, r in enumerate(rows):
        yy = y0 + ri * cell_h
        out.append(f'<text x="{row_label_w-8}" y="{yy+cell_h/2+4}" class="lbl" text-anchor="end">{_esc(r)}</text>')
        for ci, c in enumerate(cols):
            lvl, txt = cells.get((r, c), (None, "—"))
            cls = f"c{lvl}" if lvl is not None else "cn"
            kcls = f"k{lvl}" if lvl is not None else "t2"
            xx = row_label_w + ci * cell_w
            out.append(f'<rect x="{xx+1}" y="{yy+1}" width="{cell_w-2}" height="{cell_h-2}" rx="3" class="{cls}"><title>{_esc(r)} · {_esc(c)}: {_esc(txt)}</title></rect>')
            out.append(f'<text x="{xx+cell_w/2}" y="{yy+cell_h/2+4}" class="lbl {kcls}" text-anchor="middle">{_esc(txt)}</text>')
    out.append(f'<text x="16" y="{height-16}" class="t2">{_esc(legend)}</text>')
    out.append("</svg>")
    return "\n".join(out)


def rank_intervals(entries, *, title, subtitle, width=860, row_h=22, label_w=300):
    """entries: [{label, rank, p5, p95, score}] — dot = R1 rank, bar = 5th–95th percentile rank under weight perturbation."""
    n = len(entries)
    max_rank = max(e["p95"] for e in entries) if entries else 1
    height = 90 + n * row_h + 40
    pw = width - label_w - 40
    def X(r):
        return label_w + (r - 0.5) / max_rank * pw
    out = [f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {width} {height}" width="{width}" height="{height}" role="img" aria-label="{_esc(title)}">',
           STYLE, f'<rect width="{width}" height="{height}" fill="var(--surface)"/>',
           f'<text x="16" y="26" class="title">{_esc(title)}</text>',
           f'<text x="16" y="45" class="sub">{_esc(subtitle)}</text>']
    y0 = 78
    for t in range(1, max_rank + 1, max(1, max_rank // 10)):
        out.append(f'<line x1="{X(t):.1f}" x2="{X(t):.1f}" y1="{y0-6}" y2="{y0 + n*row_h}" class="grid"/>')
        out.append(f'<text x="{X(t):.1f}" y="{y0-10}" class="t2" text-anchor="middle">{t}</text>')
    for i, e in enumerate(entries):
        yy = y0 + i * row_h + row_h / 2
        out.append(f'<text x="{label_w-10}" y="{yy+4}" class="lbl" text-anchor="end">{_esc(e["label"])}</text>')
        out.append(f'<line x1="{X(e["p5"]):.1f}" x2="{X(e["p95"]):.1f}" y1="{yy}" y2="{yy}" stroke="var(--s1)" stroke-width="2" stroke-linecap="round" opacity=".55"/>')
        out.append(f'<circle cx="{X(e["rank"]):.1f}" cy="{yy}" r="5" fill="var(--s1)" class="ring"><title>{_esc(e["label"])}: rank {e["rank"]} (range {e["p5"]}–{e["p95"]}), score {e["score"]:.2f}</title></circle>')
    out.append(f'<text x="16" y="{height-14}" class="t2">Dot = rank under adopted weights (R1). Bar = 5th–95th percentile rank across 2,000 perturbed weight vectors.</text>')
    out.append("</svg>")
    return "\n".join(out)
