#!/usr/bin/env python3
"""Build a self-contained static HTML report (report/) from the research Markdown documents.

Standard library only.  Run from anywhere:   python -I scripts/build_html_report.py
Inputs : README.md, NN-*.md (root), charts/*.svg + CHARTS.md, data/merge-report.md, data/scoring/results*.json
Outputs: report/index.html, report/<doc-stem>.html, report/charts.html, report/charts/, report/assets/{style.css,app.js}
"""
import ast, datetime, html, json, re, shutil, sys
from pathlib import Path
from types import SimpleNamespace
from urllib.parse import unquote

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / 'report'
BANNER = ('Contains Artificial Analysis data (artificialanalysis.ai) \u2014 internal decision material only; '
          'see the no-AA variant before any external use.')
MERMAID = 'https://cdn.jsdelivr.net/npm/mermaid@10.9.1/dist/mermaid.min.js'
FONTS = 'https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&display=swap'

def read(p):
    p = Path(p)
    return p.read_text(encoding='utf-8-sig', errors='replace') if p.exists() else ''

def esc(s, q=True): return html.escape(s, quote=q)
def strip_tags(h): return re.sub(r'<[^>]+>', '', h)

# --------------------------------------------------------------------------- inline Markdown
CODE = re.compile(r'(?<!`)(`+)(?!`)(.+?)(?<!`)\1(?!`)', re.S)
ESC = re.compile(r'\\([!-/:-@\[-`{-~])')
URLP = r'(<[^>]*>|[^\s()]*(?:\([^\s()]*\)[^\s()]*)*)(?:\s+"([^"]*)")?\s*\)'
IMG = re.compile(r'!\[([^\]]*)\]\(\s*' + URLP)
LINK = re.compile(r'\[((?:[^\[\]]|\[[^\[\]]*\])*)\]\(\s*' + URLP)
AUTO = re.compile(r'(?<!\]\()<((?:https?|ftp)://[^\s<>]+|mailto:[^\s<>]+|[\w.+-]+@[\w-]+(?:\.[\w-]+)+)>')
CITE = re.compile(r'(?<![\w-])(S-[A-Z0-9]+-\d+)(?![\w-])')
EM = [(re.compile(p, re.S), r) for p, r in [
    (r'\*\*\*(?=\S)(.+?)(?<=\S)\*\*\*', r'<strong><em>\1</em></strong>'),
    (r'\*\*(?=\S)(.+?)(?<=\S)\*\*', r'<strong>\1</strong>'),
    (r'(?<!\w)__(?=\S)(.+?)(?<=\S)__(?!\w)', r'<strong>\1</strong>'),
    (r'\*(?=[^\s*])(.+?)(?<=[^\s*])\*', r'<em>\1</em>'),
    (r'(?<!\w)_(?=[^\s_])(.+?)(?<=[^\s_])_(?!\w)', r'<em>\1</em>'),
    (r'~~(?=\S)(.+?)(?<=\S)~~', r'<del>\1</del>')]]

class Ctx:
    """Per-page conversion state."""
    def __init__(self, site, stem):
        self.site, self.stem, self.heads, self.slugs, self.local, self.mermaid = site, stem, [], {}, set(), False

    def slug(self, raw):
        t = re.sub(r'\[([^\]]*)\]\([^)]*\)', r'\1', raw)
        t = re.sub(r'[`*~]', '', re.sub(r'<[^>]+>', '', t)).strip().lower()
        s = re.sub(r'\s', '-', re.sub(r'[^\w\- ]', '', t)) or 'section'
        n = self.slugs.get(s, 0)
        self.slugs[s] = n + 1
        return s if n == 0 else f'{s}-{n}'

def resolve(url, ctx):
    """Map a Markdown link target to (kind, target); kind is ext | ok | local."""
    u = url.strip().strip('<>')
    if re.match(r'^[a-zA-Z][\w+.-]*:', u): return 'ext', u
    if u.startswith('#') or not u: return 'ok', u
    path, _, frag = u.partition('#')
    path = unquote(path).replace('\\', '/')
    d, _, base = path.rpartition('/')
    parts = [x for x in d.split('/') if x not in ('', '.', '..')]
    fr = '#' + frag if frag else ''
    if base == 'CHARTS.md' and parts in ([], ['charts']): return 'ok', 'charts.html' + fr
    if base in ctx.site.chartset and parts in ([], ['charts']): return 'ok', 'charts/' + base
    if base in ctx.site.docs and not parts: return 'ok', ctx.site.docs[base] + '.html' + fr
    return 'local', u

def link(inner, url, title, ctx):
    kind, tgt = resolve(url, ctx)
    if kind == 'local':
        ctx.local.add(tgt)
        why = 'document not generated yet' if re.match(r'\d\d-.*\.md', tgt.rsplit('/', 1)[-1]) else 'repository file, not part of the report'
        return f'<span class="localref" title="{esc(why)}: {esc(tgt)}">{inner}</span>'
    ext = ' class="ext" target="_blank" rel="noopener"' if kind == 'ext' else ''
    t = f' title="{esc(title)}"' if title else ''
    return f'<a href="{esc(tgt)}"{ext}{t}>{inner}</a>'

def image(alt, url, title, ctx):
    kind, tgt = resolve(url, ctx)
    if kind == 'local':
        ctx.local.add(tgt)
        return f'<span class="localref" title="Image not included: {esc(tgt)}">[image: {esc(alt)}]</span>'
    svg = f' data-svg="{esc(tgt)}"' if tgt.startswith('charts/') and tgt.endswith('.svg') else ''
    alt = re.sub(r'\x00\d+\x00', '', alt)
    return f'<img class="md-img" src="{esc(tgt)}" alt="{esc(alt)}" loading="lazy"{svg}>'

def _inl(s, st, ctx, nolink=False):
    def hold(h):
        st.append(h)
        return f'\x00{len(st) - 1}\x00'

    def code(m):
        c = m.group(2).replace('\n', ' ')
        if len(c) > 2 and c[0] == c[-1] == ' ' and c.strip(): c = c[1:-1]
        return hold('<code>' + esc(c, False) + '</code>')

    s = CODE.sub(code, s)
    s = AUTO.sub(lambda m: hold(link(esc(m.group(1), False), m.group(1) if ':' in m.group(1) else 'mailto:' + m.group(1), '', ctx)), s)
    s = ESC.sub(lambda m: hold(esc(m.group(1))), s)
    s = IMG.sub(lambda m: hold(image(m.group(1), m.group(2), m.group(3), ctx)), s)
    if not nolink:
        s = LINK.sub(lambda m: hold(link(_inl(m.group(1), st, ctx, True), m.group(2), m.group(3), ctx)), s)
    s = re.sub(r'(?: {2,}|\\)\n', lambda m: hold('<br>') + '\n', s)
    s = re.sub(r'&amp;(#\d+|#x[0-9a-fA-F]+|[A-Za-z]\w{1,8});', r'&\1;', esc(s, False))
    for rx, rep in EM: s = rx.sub(rep, s)
    if not nolink and ctx.site.cites and ctx.stem != ctx.site.bib:
        s = CITE.sub(lambda m: f'<a class="cite" href="{ctx.site.bib}.html#{m.group(1)}">{m.group(1)}</a>'
                     if m.group(1) in ctx.site.cites else m.group(0), s)
    return s

def inline(s, ctx, nolink=False):
    st = []
    out = _inl(s, st, ctx, nolink)
    while '\x00' in out: out = re.sub(r'\x00(\d+)\x00', lambda m: st[int(m.group(1))], out)
    return out

# --------------------------------------------------------------------------- block Markdown
FENCE = re.compile(r'^\s*(`{3,}|~{3,})\s*([^\s`]*)')
HEAD = re.compile(r'^ {0,3}(#{1,6})\s+(.*?)(?:\s+#+)?\s*$')
HR = re.compile(r'^ {0,3}([-*_])(?:[ \t]*\1){2,}[ \t]*$')
LI = re.compile(r'^(\s*)([-*+]|\d{1,9}[.)])[ \t]+(\S.*)$')
TSEP = re.compile(r'^\s*\|?\s*:?-+:?\s*(?:\|\s*:?-+:?\s*)*\|?\s*$')
NUM = re.compile(r'^[~\u2248<>\u2265\u2264\u00b1+\u2212\u2013-]?\s*[$\u20ac\u00a3]?\s*\d[\d,]*(?:\.\d+)?\s*(?:%|\u00d7|x|ms|s|h|GB|MB|KB|M|B|k|K|/h)?'
                 r'(?:\s*[\u2013-]\s*[$\u20ac\u00a3]?\d[\d,]*(?:\.\d+)?%?)?$')
CALLS = [(re.compile(r'^\*\*(note|caveat|warning)\b', re.I), None), (re.compile(r'^(?:\*\*)?(internal use)\b', re.I), 'internal')]

def callout(text):
    for rx, fixed in CALLS:
        m = rx.match(text.lstrip())
        if m: return fixed or m.group(1).lower()
    return ''

def closes(ln, fence):
    s = ln.strip()
    return bool(s) and set(s) == {fence[0]} and len(s) >= len(fence)

def strip_comments(lines):
    out, fence, inc = [], '', False
    for ln in lines:
        if fence:
            out.append(ln)
            if closes(ln, fence): fence = ''
            continue
        fm = None if inc else FENCE.match(ln)
        if fm:
            fence = fm.group(1)
            out.append(ln)
            continue
        res, pos = '', 0
        while pos < len(ln):
            if inc:
                e = ln.find('-->', pos)
                if e < 0: pos = len(ln)
                else: inc, pos = False, e + 3
                continue
            a = ln.find('<!--', pos)
            if a < 0: res, pos = res + ln[pos:], len(ln)
            elif ln.count('`', 0, a) % 2: res, pos = res + ln[pos:a + 4], a + 4
            else: res, inc, pos = res + ln[pos:a], True, a + 4
        out.append(res)
    return out

def is_table(lines, j):
    return j + 1 < len(lines) and '|' in lines[j] and '|' in lines[j + 1] and bool(TSEP.match(lines[j + 1]))

def starts_block(lines, j):
    ln = lines[j]
    if FENCE.match(ln) or HEAD.match(ln) or HR.match(ln) or ln.lstrip().startswith('>') or is_table(lines, j): return True
    m = LI.match(ln)
    return bool(m) and (not m.group(2)[0].isdigit() or m.group(2).startswith('1'))

def split_row(line):
    s = line.strip()
    spans = [m.span() for m in CODE.finditer(s)]
    cells, last = [], 0
    for m in re.finditer(r'\\?\|', s):
        if m.group(0) == '\\|' or any(a <= m.start() < b for a, b in spans): continue
        cells.append(s[last:m.start()])
        last = m.end()
    cells.append(s[last:])
    if s.startswith('|') and cells and not cells[0].strip(): cells.pop(0)
    if s.endswith('|') and not s.endswith('\\|') and cells and not cells[-1].strip(): cells.pop()
    return [c.strip().replace('\\|', '|') for c in cells]

def render_table(lines, ctx):
    hdr, sep, body = split_row(lines[0]), split_row(lines[1]), [split_row(x) for x in lines[2:]]
    nc = len(hdr)
    body = [(r + [''] * nc)[:nc] for r in body]
    al = [('right' if c.endswith(':') and not c.startswith(':') else 'center' if c.startswith(':') and c.endswith(':') else
           'left' if c.startswith(':') else '') for c in (sep + [''] * nc)[:nc]]
    cls = []
    for j in range(nc):
        vals = [re.sub(r'[`*_]', '', r[j]).strip() for r in body if r[j].strip() not in ('', '?', '-', '\u2014', '\u2013', 'n/a')]
        isn = len(vals) >= 2 and sum(bool(NUM.match(v)) for v in vals) >= 0.7 * len(vals)
        cls.append('num' if al[j] == 'right' or (not al[j] and isn) else 'c' if al[j] == 'center' else '')
    cell = lambda t, j, tag: f'<{tag}{f" class={cls[j]}" if cls[j] else ""}>{inline(t, ctx)}</{tag}>'
    th = ''.join(cell(c, j, 'th') for j, c in enumerate(hdr))
    tb = ''.join('<tr>' + ''.join(cell(c, j, 'td') for j, c in enumerate(r)) + '</tr>' for r in body)
    return (f'<div class="tablewrap{" big" if len(body) > 15 else ""}"><table><thead><tr>{th}</tr></thead>'
            f'<tbody>{tb}</tbody></table></div>')

def parse_list(lines, i, ctx):
    n, m = len(lines), LI.match(lines[i])
    base, ordered = len(m.group(1)), m.group(2)[0].isdigit()
    start = int(m.group(2)[:-1]) if ordered else 1
    items, loose = [], False
    while i < n:
        m = LI.match(lines[i])
        if not m or not base <= len(m.group(1)) < base + 2 or m.group(2)[0].isdigit() != ordered: break
        co, body, i = m.start(3), [m.group(3)], i + 1
        while i < n:
            ln = lines[i]
            if not ln.strip():
                k = i
                while k < n and not lines[k].strip(): k += 1
                if k >= n: i = n; break
                nx = lines[k]
                ind, nm = len(nx) - len(nx.lstrip()), LI.match(nx)
                if ind >= co or (nm and ind >= base + 2): body += lines[i:k]; i = k; continue
                if nm and base <= ind < base + 2 and nm.group(2)[0].isdigit() == ordered: loose, i = True, k
                break
            ind, lm = len(ln) - len(ln.lstrip()), LI.match(ln)
            if ind >= co or (lm and ind >= base + 2): body.append(ln[min(co, ind):]); i += 1
            elif lm or starts_block(lines, i): break
            else: body.append(ln.strip()); i += 1
        items.append(body)
    out = []
    for body in items:
        tight = not loose and all(x.strip() for x in body)
        bm = re.match(r'\*\*\[(S-[A-Z0-9]+-\d+)\]\*\*', body[0])
        attr = ''
        if bm:
            alts = [a for a in CITE.findall(body[0].split(' also ', 1)[1]) if a != bm.group(1)] if ' also ' in body[0] else []
            attr = f' id="{bm.group(1)}"'
            anchors = ''.join(f'<span id="{a}"></span>' for a in alts)
        else: anchors = ''
        out.append(f'<li{attr}>{anchors}{blocks(body, ctx, tight)}</li>')
    tag = 'ol' if ordered else 'ul'
    return f'<{tag}{f" start={start}" if ordered and start != 1 else ""}>' + ''.join(out) + f'</{tag}>', i

def blocks(lines, ctx, tight=False):
    out, i, n = [], 0, len(lines)
    while i < n:
        ln = lines[i]
        if not ln.strip(): i += 1; continue
        fm, hm = FENCE.match(ln), HEAD.match(ln)
        if fm:
            fch, lang, ind, code = fm.group(1), fm.group(2).lower(), len(ln) - len(ln.lstrip()), []
            i += 1
            while i < n and not closes(lines[i], fch): code.append(lines[i][ind:] if not lines[i][:ind].strip() else lines[i]); i += 1
            i += 1
            txt = esc('\n'.join(code), False)
            if lang == 'mermaid': ctx.mermaid = True; out.append(f'<pre class="mermaid">{txt}</pre>')
            else: out.append(f'<pre{f" data-lang={lang}" if lang else ""}><code>{txt}</code></pre>')
        elif hm:
            lvl, inl = len(hm.group(1)), inline(hm.group(2), ctx)
            sl = ctx.slug(hm.group(2))
            ctx.heads.append((lvl, strip_tags(inl), sl))
            out.append(f'<h{lvl} id="{sl}">{inl}<a class="anchor" href="#{sl}" aria-label="Link to this section">#</a></h{lvl}>')
            i += 1
        elif HR.match(ln): out.append('<hr>'); i += 1
        elif ln.lstrip().startswith('>'):
            q = []
            while i < n and lines[i].strip() and (lines[i].lstrip().startswith('>') or (q and q[-1].strip() and not starts_block(lines, i))):
                q.append(re.sub(r'^\s*>\s?', '', lines[i])); i += 1
            c = callout(next((x for x in q if x.strip()), ''))
            inner = blocks(q, ctx)
            if c: inner = re.sub(r'<p class="callout \w+">', '<p>', inner)
            out.append(f'<blockquote class="callout {c}">{inner}</blockquote>' if c else f'<blockquote>{inner}</blockquote>')
        elif is_table(lines, i):
            j = i + 2
            while j < n and lines[j].strip() and '|' in lines[j]: j += 1
            out.append(render_table(lines[i:j], ctx))
            i = j
        elif LI.match(ln):
            h, i = parse_list(lines, i, ctx)
            out.append(h)
        else:
            buf = [ln.lstrip()]
            i += 1
            while i < n and lines[i].strip() and not starts_block(lines, i): buf.append(lines[i].lstrip()); i += 1
            raw = '\n'.join(buf).rstrip()
            h = inline(raw, ctx)
            if tight: out.append(h)
            elif re.fullmatch(r'<img [^>]*>', h):
                alt, src = re.search(r'alt="([^"]*)"', h).group(1), re.search(r'src="([^"]*)"', h).group(1)
                out.append(f'<figure class="chart"><a href="{src}" target="_blank">{h}</a><figcaption>{alt}</figcaption></figure>')
            else:
                c = callout(raw)
                out.append(f'<p class="callout {c}">{h}</p>' if c else f'<p>{h}</p>')
    return '\n'.join(out)

def md(text, ctx):
    lines = text.replace('\r\n', '\n').replace('\r', '\n').expandtabs(4).split('\n')
    return blocks(strip_comments(lines), ctx)

# --------------------------------------------------------------------------- site model and page shell
def toc_html(heads):
    hs = [h for h in heads if h[0] in (2, 3)]
    return ('<ul class="toc">' + ''.join(f'<li class="l{l}"><a href="#{s}">{t}</a></li>' for l, t, s in hs) + '</ul>') if hs else ''

def render_page(site, stem, title, body, heads, mermaid=False):
    order = site.order
    k = [o[0] for o in order].index(stem)
    nav = ''.join(f'<li{" class=on" if s == stem else ""}><a href="{s}.html"><b class="num">{nm}</b><span>{lb}</span></a>'
                  f'{toc_html(heads) if s == stem else ""}</li>' for s, nm, lb in order)
    pg = lambda o, lab: (f'<a class="{lab}" href="{o[0]}.html"><small>{"Previous" if lab == "prev" else "Next"}</small>{o[2]}</a>' if o else '<span></span>')
    pager = f'<nav class="pager">{pg(order[k - 1] if k else None, "prev")}{pg(order[k + 1] if k + 1 < len(order) else None, "next")}</nav>'
    mm = f'<script defer src="{MERMAID}"></script>' if mermaid else ''
    return f'''<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="color-scheme" content="light dark"><meta name="robots" content="noindex">
<title>{esc(html.unescape(title))} \u00b7 STT Intelligence report</title>
<script>try{{var t=localStorage.getItem('stt-theme');if(t)document.documentElement.dataset.theme=t}}catch(e){{}}</script>
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="{FONTS}" media="print" onload="this.media='all'"><noscript><link rel="stylesheet" href="{FONTS}"></noscript>
<link rel="stylesheet" href="assets/style.css"></head>
<body><header class="topbar"><button class="btn" id="menu-btn" aria-label="Open navigation" aria-expanded="false">\u2630</button>
<a class="brand" href="index.html"><i></i>STT Intelligence</a><span class="spacer"></span>
<button class="btn" id="theme-toggle" aria-label="Toggle light/dark theme">\u25d0</button></header>
<div class="shell"><aside class="sidebar" id="sidebar"><nav aria-label="Report pages"><ul class="docs">{nav}</ul></nav></aside>
<main class="content"><article class="doc">
{body}
</article>{pager}</main></div>
<div class="aa-banner" role="note">{BANNER}</div>
{mm}<script defer src="assets/app.js"></script></body></html>
'''

def build_doc(site, f):
    ctx = Ctx(site, f.stem)
    body = md(read(f), ctx)
    h1 = next((t for l, t, s in ctx.heads if l == 1), f.stem)
    m = re.match(r'^(\d\d)\s*[\u2014\u2013-]\s*(.*)$', html.unescape(h1))
    num, label = (m.group(1), m.group(2)) if m else ('i', 'Overview' if f.stem == 'README' else html.unescape(h1))
    return SimpleNamespace(stem=f.stem, name=f.name, h1=h1, num=num, label=esc(label), body=body, heads=ctx.heads,
                           mermaid=ctx.mermaid, local=ctx.local, ctx=ctx)

# --------------------------------------------------------------------------- charts gallery
CHART_GROUPS = [(r'c\d+-', 'Benchmark scatter charts (published evidence)'), (r'h\d+-', 'Capability heat-map'),
                (r'r-', 'Rank stability (sensitivity analysis)'), (r'p-', 'Score vs price Pareto views (this programme\'s scoring)')]

def build_charts(site):
    ctx = Ctx(site, 'charts')
    rows, seen = {}, set()
    for ln in read(ROOT / 'charts' / 'CHARTS.md').splitlines():
        m = re.match(r'^\|\s*\[([^\]]+)\]\(([^)]+\.svg)\)', ln)
        if m:
            c = split_row(ln)
            rows[m.group(2).rsplit('/', 1)[-1]] = (m.group(1), c[1] if len(c) > 1 else m.group(1), c[2] if len(c) > 2 else '', c[3] if len(c) > 3 else '')
    groups = {g: [] for _, g in CHART_GROUPS}
    groups['Other charts'] = []
    for fn in [f for f in rows if f in site.chartset] + [f for f in site.charts if f not in rows]:
        cid, title, content, purpose = rows.get(fn, (fn[:-4], fn[:-4], '', ''))
        g = next((g for rx, g in CHART_GROUPS if re.match(rx, cid)), 'Other charts')
        tag = '<em class="tag">AA data</em>' if re.search(r'Artificial Analysis', title + content) and 'no-AA' not in title else ''
        groups[g].append(f'<figure class="chart-card" id="{esc(cid)}"><a href="charts/{fn}" target="_blank" title="Open full size">'
                         f'<img class="md-img" loading="lazy" src="charts/{fn}" data-svg="charts/{fn}" alt="{esc(strip_tags(inline(title, ctx)))}"></a>'
                         f'<figcaption><strong>{inline(title, ctx)}</strong>{tag}<span>{inline(content, ctx)}</span><small>{inline(purpose, ctx)}</small></figcaption></figure>')
    body = [f'<h1>Charts gallery</h1><p class="lede">{len(site.charts)} generated SVG charts (<code>charts/</code>). Chart colours follow the light/dark theme. '
            'Charts tagged <em class="tag">AA data</em> contain Artificial Analysis data: internal use only, use the no-AA variants before any external use.</p>']
    heads = [(1, 'Charts gallery', 'charts-gallery')]
    for g, figs in groups.items():
        if figs:
            sl = ctx.slug(g)
            heads.append((2, esc(g), sl))
            body.append(f'<h2 id="{sl}">{esc(g)}<a class="anchor" href="#{sl}">#</a></h2><div class="chart-grid">{"".join(figs)}</div>')
    return '\n'.join(body), heads

# --------------------------------------------------------------------------- cover page
def board_doc(bid):
    if 'diariz' in bid: return '06'
    if bid in ('noisy-meetings', 'multilingual'): return '07'
    return '05' if 'realtime' in bid else '04' if 'local' in bid else '03'

def load_stats():
    t = read(ROOT / 'data' / 'merge-report.md')
    g = lambda pat: (lambda m: int(m.group(1).replace(',', '')) if m else None)(re.search(pat, t))
    cats = re.search(r'By category:\s*(\{.*\})', t)
    try: cats = ast.literal_eval(cats.group(1)) if cats else {}
    except (ValueError, SyntaxError): cats = {}
    return dict(models=g(r'Models \(unique underlying\):\s*\*\*([\d,]+)\*\*'), rows=g(r'Benchmark rows:\s*\*\*([\d,]+)\*\*'),
                sources=g(r'Sources \(unique URLs\):\s*\*\*([\d,]+)\*\*'), cats=cats)

def load_json(p):
    try: return json.loads(read(p) or '{}')
    except ValueError: return {}

def board_row(r):
    nm, sc = str(r.get('name', r.get('model_id', ''))), float(r.get('score') or 0)
    short = re.sub(r' +[(].*$', '', nm) if len(nm) > 30 else nm
    return (f'<li><span class="rk">{r.get("rank", "")}</span><span class="nm"><b title="{esc(nm)}">{esc(short)}</b><small>{esc(str(r.get("developer", "")))}</small></span>'
            f'<span class="sc"><em>{sc:.2f}</em><span class="bar"><i style="width:{min(100, max(0, sc * 10)):.0f}%"></i></span></span></li>')

def build_cover(site):
    ctx = Ctx(site, 'index')
    st, res, noaa = load_stats(), load_json(ROOT / 'data/scoring/results.json'), load_json(ROOT / 'data/scoring/results-noaa.json')
    boards = res.get('boards', {})
    readme = read(ROOT / 'README.md')
    h1 = (re.search(r'^#\s+(.+)$', readme, re.M) or [0, 'Speech-to-Text Intelligence'])[1]
    lede = (re.search(r'^#\s+.*\n+((?:[^\n#>|\-][^\n]*\n?)+)', readme, re.M) or [0, ''])[1]
    quote = re.search(r'(?m)^>.*(?:\n>.*)*', readme)
    f = lambda v: f'{v:,}' if isinstance(v, int) else '\u2014'
    bib_n = (re.search(r'\*\*([\d,]+) unique sources\*\*', read(ROOT / '13-bibliography.md')) or [0, ''])[1]
    src_note = f'bibliography: {bib_n} unique URLs' if bib_n and bib_n.replace(',', '') != str(st['sources']) else 'cited, with evidence tiers'
    stats = [(f(st['models']), 'Models catalogued', 'one record per underlying model'), (f(st['rows']), 'Benchmark rows', 'every datapoint with conditions'),
             (f(st['sources']), 'Sources', src_note), (str(len(boards)), 'Leaderboards', 'scored, with sensitivity analysis'),
             (str(len(site.charts)), 'Charts', 'Pareto and rank-stability SVGs'), (str(len(site.pages)), 'Documents', 'in this report')]
    hero = (f'<section class="hero"><p class="eyebrow">Research report \u00b7 built {datetime.date.today().isoformat()}</p><h1>{inline(h1, ctx)}</h1>'
            f'<p class="lede">{inline(lede.strip(), ctx)}</p><div class="stats">'
            + ''.join(f'<div class="stat"><b>{a}</b><span>{b}</span><small>{c}</small></div>' for a, b, c in stats) + '</div></section>')
    body = [hero, '<h2 id="at-a-glance">At a glance</h2>']
    if quote: body.append(blocks([re.sub(r'^>\s?', '', x) for x in quote.group(0).split('\n')], ctx))
    pal = ['#6366f1', '#06b6d4', '#a855f7', '#f59e0b', '#10b981', '#ec4899', '#3b82f6', '#84cc16']
    cats = sorted(st['cats'].items(), key=lambda kv: -kv[1])
    if cats:
        body.append('<p class="muted">Catalogue composition by category</p><div class="seg">' + ''.join(f'<i style="flex:{v};background:{pal[k % 8]}" title="{esc(c)}: {v}"></i>' for k, (c, v) in enumerate(cats)) + '</div>'
                    '<ul class="legend">' + ''.join(f'<li><i style="background:{pal[k % 8]}"></i>{esc(c)} <b>{v}</b></li>' for k, (c, v) in enumerate(cats)) + '</ul>')
    body.append('<h2 id="leaderboards">Leaderboards</h2><p class="muted">Top 5 per board on the 0\u201310 suitability score (coverage and confidence are in the documents). '
                'Scores include Artificial Analysis evidence; the line under each card names the leader without it.</p><div class="boards">')
    for bid, b in boards.items():
        m = re.match(r'^Leaderboard ([A-Z]\d?)\s*[\u2014\u2013-]\s*(.+)$', b.get('title', bid))
        badge, name = (m.group(1), m.group(2)) if m else ('\u2022', b.get('title', bid))
        prov = b.get('provisional')
        prov = len(prov) if isinstance(prov, list) else int(bool(prov))
        na = (noaa.get('boards', {}).get(bid, {}).get('ranked') or [None])[0]
        stem = next((s for s in site.docs.values() if s.startswith(board_doc(bid) + '-')), None)
        lk = f'<a class="more" href="{stem}.html">Read the analysis \u2192</a>' if stem else '<span class="more pending">Document not generated yet</span>'
        body.append(f'<article class="board"><header><span class="badge">{esc(badge)}</span><h3>{esc(name)}</h3></header>'
                    f'<p class="meta">{len(b.get("ranked", []))} ranked \u00b7 {prov} provisional</p><ol>{"".join(board_row(r) for r in b.get("ranked", [])[:5])}</ol>'
                    f'<p class="noaa">No-AA leader: {esc(na["name"]) if na else "n/a"}</p>{lk}</article>')
    body.append('</div><h2 id="documents">Documents</h2><div class="docgrid">')
    desc = dict(re.findall(r'(?m)^\|\s*`(\d\d-[^`]+\.md)`\s*\|\s*([^|]+?)\s*\|', readme))
    for p in site.pages:
        body.append(f'<a class="doccard" href="{p.stem}.html"><b class="num">{p.num}</b><strong>{p.label}</strong>'
                    f'<span>{inline(desc.get(p.name, "Overview, status and reproduction steps." if p.stem == "README" else ""), ctx)}</span></a>')
    body.append('<a class="doccard" href="charts.html"><b class="num">\u25a6</b><strong>Charts gallery</strong><span>Every generated chart with its title and purpose.</span></a></div>')
    missing = [n for n in (sorted(desc) or [f'{k:02d}-*.md' for k in range(2, 14)]) if n not in site.docs]
    if missing:
        body.append('<h3 id="not-generated">Not generated yet</h3><p class="muted">These documents are listed in the README but do not exist yet; '
                    'links to them are shown as plain text.</p><ul class="chips">' + ''.join(f'<li>{esc(n)}</li>' for n in missing) + '</ul>')
    heads = [(2, 'At a glance', 'at-a-glance'), (2, 'Leaderboards', 'leaderboards'), (2, 'Documents', 'documents')]
    return '\n'.join(body), heads

# --------------------------------------------------------------------------- output + checks
def theme_variants(svg):
    return (svg.replace('@media (prefers-color-scheme: dark)', '@media not all'), svg.replace('@media (prefers-color-scheme: dark)', '@media all'))

def check(out):
    files = {p.name: p.read_text(encoding='utf-8') for p in out.glob('*.html')}
    ids = {n: set(re.findall(r'\bid="([^"]+)"', t)) for n, t in files.items()}
    bad, n = [], 0
    for name, t in files.items():
        for url in re.findall(r'\b(?:href|src)="([^"]+)"', t):
            if re.match(r'^(?:[a-zA-Z][\w+.-]*:|//)', url): continue
            path, _, frag = html.unescape(url).partition('#')
            n += 1
            if path and not (out / unquote(path)).exists(): bad.append(f'{name}: missing file {url}')
            elif frag and (path or name).endswith('.html') and unquote(frag) not in ids.get(path or name, ()): bad.append(f'{name}: missing anchor {url}')
    return n, bad

def main():
    files = [f for f in [ROOT / 'README.md'] + sorted(ROOT.glob('[0-1][0-9]-*.md')) if f.exists()]
    site = SimpleNamespace(docs={f.name: f.stem for f in files}, charts=sorted(p.name for p in (ROOT / 'charts').glob('*.svg')))
    site.chartset = set(site.charts)
    bib = next((f for f in files if f.name.startswith('13-')), None)
    site.bib = bib.stem if bib else ''
    site.cites = set(CITE.findall(read(bib))) if bib else set()
    site.pages = [build_doc(site, f) for f in files]
    site.order = [('index', '\u2302', 'Cover')] + [(p.stem, p.num, p.label) for p in site.pages] + [('charts', '\u25a6', 'Charts gallery')]
    if OUT.exists():
        for p in list(OUT.glob('*.html')) + list((OUT / 'charts').rglob('*.svg')): p.unlink()
    for d in ('assets', 'charts/light', 'charts/dark'): (OUT / d).mkdir(parents=True, exist_ok=True)
    (OUT / 'assets' / 'style.css').write_text(CSS, encoding='utf-8', newline='\n')
    (OUT / 'assets' / 'app.js').write_text(JS, encoding='utf-8', newline='\n')
    for fn in site.charts:
        shutil.copyfile(ROOT / 'charts' / fn, OUT / 'charts' / fn)
        light, dark = theme_variants(read(ROOT / 'charts' / fn))
        (OUT / 'charts' / 'light' / fn).write_text(light, encoding='utf-8', newline='\n')
        (OUT / 'charts' / 'dark' / fn).write_text(dark, encoding='utf-8', newline='\n')
    pages = {}
    body, heads = build_cover(site)
    pages['index'] = render_page(site, 'index', 'Cover', body, heads)
    for p in site.pages: pages[p.stem] = render_page(site, p.stem, p.h1, p.body, p.heads, p.mermaid)
    body, heads = build_charts(site)
    pages['charts'] = render_page(site, 'charts', 'Charts gallery', body, heads)
    for stem, h in pages.items(): (OUT / f'{stem}.html').write_text(h, encoding='utf-8', newline='\n')
    n, bad = check(OUT)
    local = sorted(set().union(*[p.local for p in site.pages]))
    print(f'Built {len(pages)} pages + {len(site.charts)} charts into {OUT}')
    print('Pages: ' + ', '.join(f'{k}.html' for k in pages))
    print(f'Links checked: {n}; problems: {len(bad)}; non-report local links shown as plain text: {len(local)}')
    for b in bad[:30]: print('  BAD', b)
    sys.exit(1 if bad else 0)

LIGHT = ('--bg:#f6f7fb;--surface:#fff;--surface2:#eef0f8;--ink:#161a30;--ink2:#464d6b;--muted:#6b7290;--line:#e1e4f0;--brand:#5457e8;--brand2:#0a8fa0;'
         '--brandsoft:#eceeff;--code:#eceefa;--shadow:0 1px 2px rgba(20,24,60,.06),0 8px 28px rgba(20,24,60,.07);--note:#1d4ed8;--notebg:#e8f0ff;'
         '--caveat:#92400e;--caveatbg:#fff4e0;--warning:#b4182e;--warningbg:#ffebee;--internal:#6d28d9;--internalbg:#f1eaff;--zebra:#f7f8fd;'
         '--prebg:#14172b;--preink:#e6e8f7;--hero1:#6366f1;--hero2:#a855f7;--hero3:#06b6d4;color-scheme:light')
DARK = ('--bg:#0a0d1a;--surface:#11152a;--surface2:#1a2040;--ink:#eceefb;--ink2:#b4b9d6;--muted:#8d94b8;--line:#252b4b;--brand:#9193ff;--brand2:#2dd4bf;'
        '--brandsoft:#222957;--code:#1c2242;--shadow:0 1px 2px rgba(0,0,0,.4),0 10px 30px rgba(0,0,0,.35);--note:#8cb2ff;--notebg:#14213f;'
        '--caveat:#fbbf6a;--caveatbg:#33260f;--warning:#ff8a9a;--warningbg:#3a1520;--internal:#c4a5ff;--internalbg:#2a1d4a;--zebra:#0e1226;'
        '--prebg:#070a16;--preink:#dfe2f5;color-scheme:dark')
CSS = r''':root{@LIGHT@;--bh:44px;--th:56px;--sw:292px}
@media (prefers-color-scheme:dark){:root:not([data-theme=light]){@DARK@}}
:root[data-theme=dark]{@DARK@}
*{box-sizing:border-box}
html{scroll-behavior:smooth;-webkit-text-size-adjust:100%}
body{margin:0;background:var(--bg);color:var(--ink);font:16px/1.65 Inter,system-ui,-apple-system,"Segoe UI",Roboto,"Helvetica Neue",Arial,sans-serif;padding-bottom:calc(var(--bh) + 12px);-webkit-font-smoothing:antialiased;overflow-wrap:break-word}
[hidden]{display:none!important}
a{color:var(--brand);text-underline-offset:3px}a:hover{color:var(--brand2)}
code,pre{font-family:ui-monospace,"Cascadia Code",Consolas,Menlo,monospace}
.topbar{position:sticky;top:0;z-index:60;height:var(--th);display:flex;align-items:center;gap:12px;padding:0 16px;background:var(--surface);background:color-mix(in srgb,var(--surface) 84%,transparent);-webkit-backdrop-filter:blur(14px);backdrop-filter:blur(14px);border-bottom:1px solid var(--line)}
.brand{display:flex;align-items:center;gap:10px;font-weight:800;letter-spacing:-.02em;font-size:17px;color:var(--ink);text-decoration:none}
.brand i{width:26px;height:26px;border-radius:8px;background:linear-gradient(135deg,var(--hero1),var(--hero3))}
.spacer{flex:1}
.btn{font:inherit;font-size:15px;line-height:1;height:36px;min-width:36px;padding:0 10px;border:1px solid var(--line);border-radius:10px;background:var(--surface);color:var(--ink);cursor:pointer}
.btn:hover{border-color:var(--brand);color:var(--brand)}#menu-btn{display:none}
.shell{display:grid;grid-template-columns:var(--sw) minmax(0,1fr);max-width:1600px;margin:0 auto}
.sidebar{position:sticky;top:var(--th);align-self:start;height:calc(100vh - var(--th) - var(--bh));overflow:auto;padding:18px 12px 28px 16px;border-right:1px solid var(--line);font-size:14px;overscroll-behavior:contain}
.sidebar ul{list-style:none;margin:0;padding:0}
.docs>li>a{display:flex;gap:10px;align-items:baseline;padding:7px 10px;border-radius:10px;color:var(--ink2);text-decoration:none;line-height:1.35}
.docs>li>a:hover{background:var(--surface2);color:var(--ink)}.docs>li.on>a{background:var(--brandsoft);color:var(--brand);font-weight:600}
.num{flex:none;min-width:22px;font-size:11px;font-weight:700;color:var(--muted);font-variant-numeric:tabular-nums}.on>a .num{color:var(--brand)}
.toc{margin:4px 0 10px 20px!important;padding-left:6px!important;border-left:2px solid var(--line)}
.toc a{display:block;padding:3px 8px;border-radius:6px;color:var(--muted);text-decoration:none;font-size:13px;line-height:1.35}
.toc .l3 a{padding-left:20px;font-size:12.5px}.toc a:hover{color:var(--ink)}.toc a.active{color:var(--brand);background:var(--brandsoft);font-weight:600}
.content{min-width:0;padding:34px clamp(16px,4vw,56px) 56px;overflow-x:clip}
.doc{max-width:1080px;margin:0 auto}.doc>p,.doc>blockquote{max-width:80ch}.doc>ul,.doc>ol{max-width:96ch}
.doc h1{font-size:clamp(1.9rem,4.2vw,2.6rem);line-height:1.15;letter-spacing:-.03em;font-weight:800;margin:0 0 .6em}
.doc h1:after{content:"";display:block;width:72px;height:5px;margin-top:16px;border-radius:5px;background:linear-gradient(90deg,var(--hero1),var(--hero3))}
.doc h2{font-size:1.55rem;letter-spacing:-.02em;margin:2.2em 0 .6em;padding-top:.9em;border-top:1px solid var(--line);font-weight:700}
.doc h3{font-size:1.2rem;margin:1.8em 0 .5em;font-weight:650}.doc h4,.doc h5,.doc h6{margin:1.4em 0 .4em}
.doc :is(h1,h2,h3,h4){scroll-margin-top:calc(var(--th) + 16px)}
.anchor{margin-left:.4em;font-weight:400;font-size:.8em;text-decoration:none;opacity:0;color:var(--muted)}:is(h1,h2,h3,h4):hover>.anchor{opacity:1}
.doc p{margin:.8em 0}.doc hr{border:0;border-top:1px solid var(--line);margin:2em 0 0}.doc hr+h2{border-top:0;margin-top:1.2em}.doc strong{font-weight:650}
.doc :is(ul,ol){padding-left:1.4em}.doc li{margin:.25em 0}.doc li>:is(ul,ol){margin:.25em 0}.muted{color:var(--muted)}
.doc code{font-size:.86em;padding:.12em .4em;border-radius:6px;background:var(--code);overflow-wrap:anywhere}
.doc pre{position:relative;margin:1.1em 0;padding:16px 18px;border-radius:12px;background:var(--prebg);color:var(--preink);overflow:auto;font-size:13px;line-height:1.55}
.doc pre code{padding:0;background:none;color:inherit;font-size:inherit;overflow-wrap:normal}
pre[data-lang]:before{content:attr(data-lang);position:absolute;top:6px;right:68px;font-size:11px;color:#8d94b8;text-transform:uppercase;letter-spacing:.06em}
.doc pre.mermaid{background:var(--surface);color:var(--ink);border:1px solid var(--line)}
.copy{position:absolute;top:6px;right:8px;font:inherit;font-size:11px;padding:2px 9px;border-radius:7px;border:1px solid #3a4170;background:#1e2342;color:#cfd3ee;cursor:pointer}
.doc blockquote,.callout{margin:1.2em 0;padding:14px 18px;border-radius:12px;border:1px solid var(--line);border-left:4px solid var(--c,var(--brand));background:var(--brandsoft)}
.doc blockquote>:first-child{margin-top:0}.doc blockquote>:last-child{margin-bottom:0}
.callout strong:first-child{color:var(--c)}.callout.note{--c:var(--note);background:var(--notebg)}.callout.caveat{--c:var(--caveat);background:var(--caveatbg)}
.callout.warning{--c:var(--warning);background:var(--warningbg)}.callout.internal{--c:var(--internal);background:var(--internalbg)}
.tablewrap{overflow:auto;margin:18px 0;border:1px solid var(--line);border-radius:12px;background:var(--surface);box-shadow:var(--shadow)}.tablewrap.big{max-height:78vh}
table{border-collapse:separate;border-spacing:0;width:max-content;min-width:100%;font-size:13.5px;line-height:1.45}
th,td{padding:8px 12px;text-align:left;vertical-align:top;border-bottom:1px solid var(--line);max-width:46ch;overflow-wrap:anywhere}
th{position:sticky;top:0;z-index:2;background:var(--surface2);font-weight:650;font-size:12px;letter-spacing:.02em}tbody tr:last-child td{border-bottom:0}
.num,td.num,th.num{text-align:right;font-variant-numeric:tabular-nums}th.num,td.num{min-width:4.5ch}.c{text-align:center}
tbody tr:nth-child(even) td{background:var(--zebra)}tbody tr:hover td{background:var(--brandsoft)}
.filter{display:flex;align-items:center;gap:12px;margin:18px 0 -6px}.filter.sticky{position:sticky;top:calc(var(--th) + 8px);z-index:5;margin:14px 0}
.filter input{flex:1;max-width:420px;height:38px;padding:0 14px;border-radius:10px;border:1px solid var(--line);background:var(--surface);color:var(--ink);font:inherit;font-size:14px}
.filter input:focus{outline:2px solid var(--brand);border-color:transparent}.filter .count{font-size:12.5px;color:var(--muted)}
.md-img{max-width:100%;height:auto;border-radius:12px;border:1px solid var(--line);background:var(--surface)}
figure.chart{margin:1.4em 0;text-align:center}figure.chart figcaption{font-size:13px;color:var(--muted);margin-top:6px}
a.cite{color:inherit;text-decoration:none;border-bottom:1px dotted var(--muted);font-variant-numeric:tabular-nums}a.cite:hover{color:var(--brand);border-color:var(--brand)}
.localref{border-bottom:1px dashed var(--muted);cursor:help}a.ext:after{content:"\2197";font-size:.75em;margin-left:2px;opacity:.6}
.chart-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(100%,460px),1fr));gap:18px}
.chart-card{margin:0;background:var(--surface);border:1px solid var(--line);border-radius:16px;overflow:hidden;box-shadow:var(--shadow)}
.chart-card .md-img{display:block;width:100%;border:0;border-radius:0;border-bottom:1px solid var(--line)}
.chart-card figcaption{padding:12px 16px 16px;display:flex;flex-direction:column;gap:4px;font-size:14px}.chart-card small{color:var(--muted)}.chart-card figcaption>span{color:var(--ink2)}
.tag{font-style:normal;font-size:11px;font-weight:700;letter-spacing:.04em;padding:2px 8px;border-radius:99px;background:var(--internalbg);color:var(--internal);align-self:flex-start}
.lede{font-size:1.1rem;color:var(--ink2)}
.doc .hero{position:relative;overflow:hidden;border-radius:24px;padding:clamp(24px,5vw,56px);color:#fff;box-shadow:var(--shadow);background:radial-gradient(900px 420px at 88% -10%,rgba(255,255,255,.24),transparent 60%),radial-gradient(640px 420px at -5% 115%,rgba(6,182,212,.6),transparent 60%),linear-gradient(135deg,var(--hero1),var(--hero2) 58%,#ec4899)}
.hero h1{color:#fff;margin:.3em 0 .5em;font-size:clamp(1.9rem,4.6vw,3rem)}.hero h1:after{background:rgba(255,255,255,.7)}
.eyebrow{margin:0;font-size:12.5px;font-weight:600;letter-spacing:.1em;text-transform:uppercase;opacity:.85}
.hero .lede{max-width:70ch;color:#fff;opacity:.95}.hero a{color:#fff}.doc .hero code{background:rgba(255,255,255,.2);color:#fff}
.stats{display:grid;grid-template-columns:repeat(3,1fr);gap:12px;margin-top:26px;line-height:1.3}
.stat{padding:16px 18px;border-radius:16px;background:rgba(255,255,255,.14);border:1px solid rgba(255,255,255,.28);-webkit-backdrop-filter:blur(8px);backdrop-filter:blur(8px)}
.stat b{display:block;font-size:2rem;line-height:1.1;letter-spacing:-.02em;font-variant-numeric:tabular-nums}.stat span{display:block;font-weight:600;margin-top:4px}.stat small{display:block;margin-top:2px;opacity:.85;font-size:12px}
.seg{display:flex;height:14px;border-radius:99px;overflow:hidden;margin:8px 0;gap:2px}.seg i{display:block;min-width:4px}
.doc .legend{display:flex;flex-wrap:wrap;gap:6px 16px;list-style:none;padding:0;font-size:13px;color:var(--ink2);max-width:none}.legend i{display:inline-block;width:10px;height:10px;border-radius:3px;margin-right:6px}
.boards{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(100%,340px),1fr));gap:16px}
.board{display:flex;flex-direction:column;min-width:0;padding:18px;border:1px solid var(--line);border-radius:18px;background:var(--surface);box-shadow:var(--shadow)}
.board header{display:flex;gap:10px;align-items:center}.doc .board h3{margin:0;font-size:1rem;line-height:1.3}
.badge{flex:none;display:grid;place-items:center;min-width:32px;height:32px;padding:0 6px;border-radius:10px;background:linear-gradient(135deg,var(--hero1),var(--hero2));color:#fff;font-weight:800;font-size:13px}
.board .meta{margin:6px 0 10px;font-size:12.5px;color:var(--muted)}.doc .board ol{list-style:none;margin:0;padding:0;display:grid;gap:8px;max-width:none}
.board li{display:grid;grid-template-columns:22px minmax(0,1fr) 84px;gap:10px;align-items:center;margin:0}.rk{font-weight:700;color:var(--muted);font-size:13px;text-align:center}
.nm{min-width:0;display:flex;flex-direction:column;line-height:1.25}.nm b,.nm small{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.nm b{font-size:13.5px;font-weight:600}.nm small{color:var(--muted);font-size:12px}
.sc{display:flex;flex-direction:column;align-items:flex-end;gap:3px}.sc em{font-style:normal;font-weight:700;font-size:13px;font-variant-numeric:tabular-nums}
.bar{display:block;width:100%;height:6px;border-radius:6px;background:var(--surface2);overflow:hidden}.bar i{display:block;height:100%;border-radius:6px;background:linear-gradient(90deg,var(--hero1),var(--hero3))}
.noaa{margin:12px 0 4px;font-size:12px;color:var(--muted)}.more{margin-top:auto;padding-top:8px;font-weight:600;font-size:14px;text-decoration:none}.more.pending{color:var(--muted);font-weight:400}
.docgrid{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(100%,260px),1fr));gap:14px}
.doccard{display:flex;flex-direction:column;gap:4px;padding:16px 18px;border:1px solid var(--line);border-radius:16px;background:var(--surface);text-decoration:none;color:var(--ink);transition:transform .15s,box-shadow .15s}
.doccard:hover{transform:translateY(-2px);box-shadow:var(--shadow);border-color:var(--brand);color:var(--ink)}.doccard .num{color:var(--brand)}.doccard span{color:var(--muted);font-size:13.5px;line-height:1.45}
.doc .chips{display:flex;flex-wrap:wrap;gap:8px;list-style:none;padding:0;max-width:none}.chips li{margin:0;padding:4px 12px;border-radius:99px;border:1px dashed var(--muted);color:var(--muted);font-size:13px}
.pager{display:flex;justify-content:space-between;gap:12px;max-width:1080px;margin:48px auto 0}
.pager a{display:flex;flex-direction:column;max-width:48%;padding:12px 18px;border:1px solid var(--line);border-radius:14px;background:var(--surface);text-decoration:none;color:var(--ink);font-weight:600}
.pager a:hover{border-color:var(--brand)}.pager small{color:var(--muted);font-weight:500;font-size:12px}.pager .next{text-align:right;margin-left:auto}
.aa-banner{position:fixed;left:0;right:0;bottom:0;z-index:70;min-height:var(--bh);display:flex;align-items:center;justify-content:center;padding:6px 16px;text-align:center;font-size:12.5px;line-height:1.35;font-weight:500;color:var(--internal);background:var(--internalbg);border-top:1px solid var(--internal)}
@media (max-width:900px){#menu-btn{display:inline-block}.shell{display:block}.content{padding-top:24px}
.sidebar{position:fixed;top:var(--th);left:0;right:0;z-index:55;height:auto;max-height:calc(100vh - var(--th) - var(--bh));background:var(--surface);border:0;border-bottom:1px solid var(--line);box-shadow:var(--shadow);transform:translateY(-110%);visibility:hidden;transition:transform .2s,visibility .2s}
body.nav-open .sidebar{transform:none;visibility:visible}}
@media (max-width:600px){:root{--bh:68px}.stats{grid-template-columns:repeat(2,1fr)}.stat{padding:12px 14px}.stat b{font-size:1.6rem}.aa-banner{font-size:11.5px}.board li{grid-template-columns:20px minmax(0,1fr) 70px}.pager{flex-direction:column}.pager a{max-width:100%}.doc .hero{border-radius:18px}}
@media print{:root,:root[data-theme]{@LIGHT@}.topbar,.sidebar,.pager,.filter,.copy,.anchor{display:none!important}.shell{display:block}.content{padding:0;overflow:visible}
body{padding:0;background:#fff;font-size:11pt}.aa-banner{position:static;margin-top:24px}.tablewrap,.tablewrap.big{max-height:none;overflow:visible;box-shadow:none}table{font-size:9pt}th{position:static}
tr,figure,pre{break-inside:avoid}h2,h3{break-after:avoid}.doc .hero{background:none;color:var(--ink);border:1px solid #999;box-shadow:none}.hero h1,.hero .lede,.hero a,.doc .hero code{color:var(--ink)}.stat{background:none;border-color:#999}}'''.replace('@LIGHT@', LIGHT).replace('@DARK@', DARK)
JS = r'''(function () {
  'use strict';
  var D = document, R = D.documentElement;
  function $(s, r) { return (r || D).querySelector(s); }
  function $$(s, r) { return Array.prototype.slice.call((r || D).querySelectorAll(s)); }
  var mq = matchMedia('(prefers-color-scheme: dark)');
  function isDark() { return (R.dataset.theme || (mq.matches ? 'dark' : 'light')) === 'dark'; }
  function charts(v) { $$('img[data-svg]').forEach(function (i) { i.src = i.dataset.svg.replace(/^charts\//, 'charts/' + v + '/'); }); }
  function sync() {
    var b = $('#theme-toggle'), d = isDark();
    if (b) { b.textContent = d ? '☀' : '☾'; b.setAttribute('aria-pressed', d); }
    charts(d ? 'dark' : 'light');
  }
  var tb = $('#theme-toggle');
  if (tb) tb.onclick = function () {
    R.dataset.theme = isDark() ? 'light' : 'dark';
    try { localStorage.setItem('stt-theme', R.dataset.theme); } catch (e) {}
    sync();
  };
  if (mq.addEventListener) mq.addEventListener('change', sync);
  addEventListener('beforeprint', function () { charts('light'); });
  addEventListener('afterprint', sync);
  sync();
  /* mobile drawer */
  var mb = $('#menu-btn'), sb = $('#sidebar');
  function nav(o) { D.body.classList.toggle('nav-open', o); mb.setAttribute('aria-expanded', o); }
  mb.onclick = function () { nav(!D.body.classList.contains('nav-open')); };
  D.addEventListener('keydown', function (e) { if (e.key === 'Escape') nav(false); });
  D.addEventListener('click', function (e) {
    if (D.body.classList.contains('nav-open') && (e.target.closest('#sidebar a') || !e.target.closest('#sidebar,#menu-btn'))) nav(false);
  });
  var on = $('.docs > li.on', sb);
  if (on) sb.scrollTop = Math.max(0, on.offsetTop - 80);
  /* scroll-spy over the in-page table of contents */
  var heads = $$('.doc h2[id], .doc h3[id]'), links = {};
  $$('.toc a').forEach(function (a) { links[decodeURIComponent(a.hash.slice(1))] = a; });
  var cur = null, ticking = false;
  function spy() {
    ticking = false;
    var act = null;
    for (var i = 0; i < heads.length; i++) { if (heads[i].getBoundingClientRect().top <= 110) act = heads[i].id; else break; }
    if (act === cur) return;
    if (cur && links[cur]) links[cur].classList.remove('active');
    cur = act;
    var a = act && links[act];
    if (!a) return;
    a.classList.add('active');
    var r = a.getBoundingClientRect(), s = sb.getBoundingClientRect();
    if (r.top < s.top + 40 || r.bottom > s.bottom - 40) sb.scrollTop += r.top - s.top - s.height / 2;
  }
  addEventListener('scroll', function () { if (!ticking) { ticking = true; requestAnimationFrame(spy); } }, { passive: true });
  spy();
  /* client-side filters for big tables and lists */
  function filter(before, items, label, cls, unit) {
    var box = D.createElement('div');
    box.className = 'filter ' + (cls || '');
    box.innerHTML = '<input type="search" placeholder="Filter ' + label + '…" aria-label="Filter ' + label + '"><span class="count"></span>';
    before.parentNode.insertBefore(box, before);
    var inp = $('input', box), cnt = $('.count', box), txt = items.map(function (e) { return e.textContent.toLowerCase(); }), t;
    function run() {
      var q = inp.value.trim().toLowerCase().split(/\s+/).filter(Boolean), n = 0;
      items.forEach(function (e, i) { var ok = q.every(function (w) { return txt[i].indexOf(w) > -1; }); e.hidden = !ok; if (ok) n++; });
      cnt.textContent = q.length ? n + ' of ' + items.length + ' shown' : items.length + ' ' + (unit || 'rows');
    }
    inp.addEventListener('input', function () { clearTimeout(t); t = setTimeout(run, 120); });
    run();
  }
  $$('.tablewrap').forEach(function (w) {
    var rows = $$('tbody tr', w);
    if (rows.length > 15) filter(w, rows, 'table');
  });
  var big = $$('.doc > ul').filter(function (u) { return u.children.length > 15; });
  if (big.length === 1) filter(big[0], $$(':scope > li', big[0]), 'list', '', 'entries');
  else if (big.length > 1) {
    var h1 = $('.doc h1');
    filter(h1 ? h1.nextElementSibling || big[0] : big[0], [].concat.apply([], $$('.doc > ul').map(function (u) { return $$(':scope > li', u); })), 'entries', 'sticky', 'entries');
  }
  /* copy buttons */
  $$('.doc pre:not(.mermaid)').forEach(function (p) {
    var b = D.createElement('button'), c = p.textContent;
    b.className = 'copy'; b.textContent = 'Copy';
    b.onclick = function () {
      if (!navigator.clipboard) return;
      navigator.clipboard.writeText(c).then(function () { b.textContent = 'Copied'; setTimeout(function () { b.textContent = 'Copy'; }, 1200); });
    };
    p.appendChild(b);
  });
  /* Mermaid is only loaded (by the page) when it contains a mermaid block; offline the code simply stays visible */
  if (window.mermaid && $('pre.mermaid')) {
    try {
      mermaid.initialize({ startOnLoad: false, theme: isDark() ? 'dark' : 'default' });
      mermaid.run({ querySelector: 'pre.mermaid', suppressErrors: true });
    } catch (e) {}
  }
})();
'''

if __name__ == '__main__':
    main()
