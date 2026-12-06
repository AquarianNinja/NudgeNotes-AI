#!/usr/bin/env python3
"""Convert the NudgeNotes iPhone wireframe deck (PPTX, vector shapes only)
into a self-contained interactive HTML prototype (ios/prototype/wireframes.html).

The deck contains no bitmaps, so every wireframe is rebuilt from its exact
shape geometry, fills, strokes, icons (custGeom -> SVG paths) and text runs.
Usage: python3 pptx_wireframes.py <deck.pptx> [out.html]
"""
import sys, json, zipfile, re
import xml.etree.ElementTree as ET
from html import escape

NS_P = '{http://schemas.openxmlformats.org/presentationml/2006/main}'
NS_A = '{http://schemas.openxmlformats.org/drawingml/2006/main}'
NS_R = '{http://schemas.openxmlformats.org/officeDocument/2006/relationships}'
EMU = 9525.0  # EMU per px


def px(v):
    return round(int(v) / EMU, 1)


def resolve_color(el, theme):
    if el is None:
        return None
    alpha = 1.0
    for c in el:
        tag = c.tag.replace(NS_A, '')
        if tag == 'srgbClr':
            hexv = '#' + (c.get('val') or '000000')
            for mod in c:
                if mod.tag.replace(NS_A, '') == 'alpha':
                    alpha = int(mod.get('val', '100000')) / 100000.0
            return (hexv, alpha)
        if tag == 'schemeClr':
            val = c.get('val')
            for mod in c:
                if mod.tag.replace(NS_A, '') == 'alpha':
                    alpha = int(mod.get('val', '100000')) / 100000.0
            return (theme.get(val, '#000000'), alpha)
        if tag == 'sysClr':
            return ('#' + (c.get('lastClr') or '000000'), 1.0)
    return None


def load_theme(z):
    root = ET.fromstring(z.read('ppt/theme/theme1.xml'))
    theme = {}
    cs = root.find(f'{NS_A}themeElements/{NS_A}clrScheme')
    for c in cs:
        theme[c.tag.replace(NS_A, '')] = (resolve_color(c, {}) or ('#000000', 1))[0]
    theme['tx1'] = theme.get('dk1', '#000000')
    theme['bg1'] = theme.get('lt1', '#FFFFFF')
    return theme


def direct(el, tag):
    return el.find(NS_A + tag) if el is not None else None


def shape_fill(spPr, theme):
    for child in spPr:
        tag = child.tag.replace(NS_A, '')
        if tag == 'noFill':
            return None
        if tag == 'solidFill':
            col = resolve_color(child, theme)
            if col:
                return col
    return None


def shape_line(spPr, theme):
    ln = direct(spPr, 'ln')
    if ln is None:
        return None
    fill = None
    for child in ln:
        tag = child.tag.replace(NS_A, '')
        if tag == 'noFill':
            return None
        if tag == 'solidFill':
            fill = resolve_color(child, theme)
    if fill is None:
        return None
    return {'c': fill[0], 'a': fill[1], 'w': px(ln.get('w', '9525')), 'cap': ln.get('cap', 'flat')}


def round_radius(prstGeom, w, h):
    adj = 16667
    av = direct(prstGeom, 'avLst')
    if av is not None:
        for gd in av:
            m = re.search(r'val (-?\d+)', gd.get('fmla', ''))
            if m:
                adj = int(m.group(1))
    return round(adj / 100000.0 * min(w, h), 1)


def custgeom_svg(prstGeom, ext):
    pl = direct(prstGeom, 'pathLst')
    if pl is None:
        return None
    cx, cy = int(ext.get('cx')), int(ext.get('cy'))
    parts = []
    for path in pl.findall(NS_A + 'path'):
        pw = int(path.get('w', cx))
        ph = int(path.get('h', cy))
        sx = cx / pw if pw else 1
        sy = cy / ph if ph else 1
        d = []
        for cmd in path:
            tag = cmd.tag.replace(NS_A, '')
            pts = [(round(int(p.get('x')) * sx, 1), round(int(p.get('y')) * sy, 1))
                   for p in cmd.findall(NS_A + 'pt')]
            if tag == 'moveTo' and pts:
                d.append('M' + ' '.join(f'{x} {y}' for x, y in pts))
            elif tag == 'lnTo' and pts:
                d.append('L' + ' '.join(f'{x} {y}' for x, y in pts))
            elif tag == 'cubicBezTo' and len(pts) >= 3:
                d.append('C' + ' '.join(f'{x} {y}' for x, y in pts))
            elif tag == 'quadBezTo' and len(pts) >= 2:
                d.append('Q' + ' '.join(f'{x} {y}' for x, y in pts))
            elif tag == 'close':
                d.append('Z')
        if d:
            parts.append(' '.join(d))
    if not parts:
        return None
    return (' '.join(parts), cx, cy)


def text_body(txBody, theme, fill):
    if txBody is None:
        return None
    bodyPr = direct(txBody, 'bodyPr')
    paras = []
    for p in txBody.findall(NS_A + 'p'):
        pPr = direct(p, 'pPr')
        algn = pPr.get('algn', 'l') if pPr is not None else 'l'
        lnspc = None
        if pPr is not None:
            ls = direct(pPr, 'lnSpc')
            if ls is not None:
                pct = direct(ls, 'spcPct')
                if pct is not None:
                    lnspc = int(pct.get('val', '100000')) / 100000.0
        runs = []
        for r in p:
            tag = r.tag.replace(NS_A, '')
            if tag == 'r':
                t = r.find(NS_A + 't')
                rPr = r.find(NS_A + 'rPr')
                sz = rPr.get('sz') if rPr is not None else None
                col = None
                if rPr is not None:
                    sf = rPr.find(NS_A + 'solidFill')
                    c = resolve_color(sf, theme) if sf is not None else None
                    col = c[0] if c else None
                if col is None and fill:
                    # dark shapes get light text, light shapes get dark text
                    col = '#FFFFFF' if luminance(fill[0]) < 128 else '#16141F'
                runs.append({'t': (t.text if t is not None and t.text else ''),
                             'sz': int(sz) / 100 if sz else None,
                             'b': (rPr.get('b') == '1') if rPr is not None else False,
                             'i': (rPr.get('i') == '1') if rPr is not None else False,
                             'u': rPr.get('u') if rPr is not None else None,
                             'c': col})
            elif tag == 'br':
                runs.append({'br': True})
            elif tag == 'fld':
                t = r.find(NS_A + 't')
                rPr = r.find(NS_A + 'rPr')
                sz = rPr.get('sz') if rPr is not None else None
                col = None
                if rPr is not None:
                    sf = rPr.find(NS_A + 'solidFill')
                    c = resolve_color(sf, theme) if sf is not None else None
                    col = c[0] if c else None
                runs.append({'t': (t.text if t is not None and t.text else ''),
                             'sz': int(sz) / 100 if sz else None, 'b': False, 'i': False, 'u': None, 'c': col})
        if not runs:
            runs = [{'br': True}]
        paras.append({'al': algn, 'ln': lnspc, 'r': runs})
    if not paras:
        return None
    scale = 1.0
    if bodyPr is not None:
        na = bodyPr.find(NS_A + 'normAutofit')
        if na is not None:
            scale = int(na.get('fontScale', '100000')) / 100000.0
    insets = {}
    if bodyPr is not None:
        for k in ('lIns', 'tIns', 'rIns', 'bIns'):
            v = bodyPr.get(k)
            if v is not None:
                insets[k] = px(v)
    return {'p': paras,
            'an': bodyPr.get('anchor', 't') if bodyPr is not None else 't',
            'nw': bodyPr.get('wrap', 'sq') == 'none' if bodyPr is not None else False,
            'in': insets, 'fs': scale}


def luminance(hexcol):
    try:
        r = int(hexcol[1:3], 16)
        g = int(hexcol[3:5], 16)
        b = int(hexcol[5:7], 16)
    except (ValueError, IndexError):
        return 255
    return 0.299 * r + 0.587 * g + 0.114 * b


def make_shape(spPr, xfrm, off, ext, x, y, w, h, name, txBody, theme):
    if w < 0.3 and h < 0.3:
        return None
    prst = None
    geom = direct(spPr, 'prstGeom')
    cust = spPr.find(NS_A + 'custGeom')
    if geom is not None:
        prst = geom.get('prst')
    fill = shape_fill(spPr, theme)
    line = shape_line(spPr, theme)
    shp = {'x': round(x, 1), 'y': round(y, 1), 'w': round(w, 1), 'h': round(h, 1),
           't': 'r', 'n': name or None}
    if fill:
        shp['f'] = fill[0]
        if fill[1] < 1:
            shp['fa'] = round(fill[1], 2)
    if line:
        shp['s'] = line['c']
        shp['sw'] = line['w']
    flipH = xfrm.get('flipH') == '1'
    flipV = xfrm.get('flipV') == '1'
    if prst == 'roundRect':
        shp['t'] = 'rr'
        shp['r'] = round_radius(geom, w, h)
    elif prst == 'ellipse':
        shp['t'] = 'e'
    elif prst == 'line':
        shp['t'] = 'l'
        if not shp.get('s'):
            shp['s'] = '#16141F'
            shp.setdefault('sw', 1)
        if flipH or flipV:
            shp['fh'] = 1 if flipH else 0
            shp['fv'] = 1 if flipV else 0
    elif cust is not None:
        svgd = custgeom_svg(cust, ext)
        if svgd:
            d, vbw, vbh = svgd
            shp['t'] = 'svg'
            shp['d'] = d
            shp['vb'] = f'{vbw} {vbh}'
    txt = text_body(txBody, theme, fill)
    if txt:
        shp['tx'] = txt
    return shp


def flat_sp(sp, ox, oy, sx, sy, theme, out):
    spPr = sp.find(NS_P + 'spPr')
    if spPr is None:
        return
    xfrm = direct(spPr, 'xfrm')
    if xfrm is None:
        return
    off, ext = direct(xfrm, 'off'), direct(xfrm, 'ext')
    if off is None or ext is None:
        return
    x = ox + px(off.get('x')) * sx
    y = oy + px(off.get('y')) * sy
    w = px(ext.get('cx')) * sx
    h = px(ext.get('cy')) * sy
    nv = sp.find(f'.//{NS_P}cNvPr')
    shp = make_shape(spPr, xfrm, off, ext, x, y, w, h,
                     nv.get('name') if nv is not None else '', sp.find(NS_P + 'txBody'), theme)
    if shp:
        out.append(shp)


def walk_group(grp, ox, oy, sx, sy, theme, out, groups, depth=0):
    nv = grp.find(f'.//{NS_P}cNvPr')
    gname = nv.get('name') if nv is not None else ''
    xfrm = grp.find(f'{NS_P}grpSpPr/{NS_A}xfrm')
    off, ext = direct(xfrm, 'off'), direct(xfrm, 'ext')
    choff, chext = direct(xfrm, 'chOff'), direct(xfrm, 'chExt')
    gx = ox + px(off.get('x')) * sx
    gy = oy + px(off.get('y')) * sy
    gsx = sx * (px(ext.get('cx')) / px(chext.get('cx')))
    gsy = sy * (px(ext.get('cy')) / px(chext.get('cy')))
    start = len(out)
    for child in grp:
        tag = child.tag.replace(NS_P, '')
        if tag in ('sp', 'cxnSp'):
            spPr = child.find(NS_P + 'spPr')
            if spPr is None:
                continue
            xfrm2 = direct(spPr, 'xfrm')
            if xfrm2 is None:
                continue
            off2, ext2 = direct(xfrm2, 'off'), direct(xfrm2, 'ext')
            if off2 is None or ext2 is None:
                continue
            x = gx + (px(off2.get('x')) - px(choff.get('x'))) * gsx
            y = gy + (px(off2.get('y')) - px(choff.get('y'))) * gsy
            w = px(ext2.get('cx')) * gsx
            h = px(ext2.get('cy')) * gsy
            nvv = child.find(f'.//{NS_P}cNvPr')
            shp = make_shape(spPr, xfrm2, off2, ext2, x, y, w, h,
                             nvv.get('name') if nvv is not None else '',
                             child.find(NS_P + 'txBody'), theme)
            if shp:
                out.append(shp)
        elif tag == 'grpSp':
            walk_group(child, gx, gy, gsx, gsy, theme, out, groups, depth + 1)
    if gname.startswith('iPhone') and depth == 0:
        groups.append({'label': gname.split(':', 1)[1].strip() if ':' in gname else gname,
                       'x': round(gx, 1), 'y': round(gy, 1),
                       'w': round(px(ext.get('cx')) * sx, 1), 'h': round(px(ext.get('cy')) * sy, 1),
                       'i0': start, 'i1': len(out)})


def extract_slide(z, name, theme):
    root = ET.fromstring(z.read(name))
    spTree = root.find(f'{NS_P}cSld/{NS_P}spTree')
    shapes, groups = [], []
    for child in spTree:
        tag = child.tag.replace(NS_P, '')
        if tag in ('sp', 'cxnSp'):
            flat_sp(child, 0, 0, 1, 1, theme, shapes)
        elif tag == 'grpSp':
            walk_group(child, 0, 0, 1, 1, theme, shapes, groups)
    title, page = '', ''
    best = 0
    for s in shapes:
        if not s.get('tx'):
            continue
        joined = ' '.join(r['t'] for p in s['tx']['p'] for r in p['r'] if not r.get('br')).strip()
        mx = max((r.get('sz') or 0) for p in s['tx']['p'] for r in p['r'] if not r.get('br'))
        if joined and re.fullmatch(r'\d{1,2}', joined) and s['y'] > 640:
            page = joined
            continue
        if mx and mx > best and not re.fullmatch(r'\d{1,2}', joined):
            best = mx
            title = joined
    bg = '#FFFFFF'
    for s in shapes:
        if s.get('f') and s['w'] >= 1270 and s['h'] >= 710:
            bg = s['f']
            break
    return {'title': title, 'page': page, 'bg': bg, 'shapes': shapes, 'phones': groups}


ALIGN = {'l': 'flex-start', 'ctr': 'center', 'r': 'flex-end'}
ANCHOR = {'t': 'flex-start', 'ctr': 'center', 'b': 'flex-end'}


def shape_html(s):
    if s['t'] == 'svg':
        return (f'<svg class="s" style="left:{s["x"]}px;top:{s["y"]}px;width:{s["w"]}px;height:{s["h"]}px" '
                f'viewBox="0 0 {s["vb"]}" preserveAspectRatio="none">'
                f'<path d="{s["d"]}" fill="{s["f"] if s.get("f") else "none"}" '
                f'stroke="{s["s"] if s.get("s") else "none"}" stroke-width="{s.get("sw", 1)}" '
                f'stroke-linecap="round" stroke-linejoin="round"/></svg>')
    a = [f'left:{s["x"]}px', f'top:{s["y"]}px', f'width:{s["w"]}px', f'height:{s["h"]}px']
    if s.get('fa') is not None:
        a.append(f'opacity:{s["fa"]}')
    if s.get('f'):
        a.append(f'background:{s["f"]}')
    if s['t'] == 'rr':
        a.append(f'border-radius:{s.get("r", 4)}px')
    elif s['t'] == 'e':
        a.append('border-radius:50%')
    if s.get('s') and s['t'] != 'l':
        a.append(f'border:{s["sw"]}px solid {s["s"]}', )
        a.append('box-sizing:border-box')
    if s['t'] == 'l':
        a.append(f'background:{s["s"]}')
        a.append('border:none')
        if s.get('fh') or s.get('fv'):
            tr = []
            if s.get('fh'):
                tr.append('scaleX(-1)')
            if s.get('fv'):
                tr.append('scaleY(-1)')
            a.append('transform:' + ' '.join(tr))
    inner = ''
    if s.get('tx'):
        tx = s['tx']
        ins = tx.get('in', {})
        pad = f'{ins.get("tIns", 0)}px {ins.get("rIns", 0)}px {ins.get("bIns", 0)}px {ins.get("lIns", 0)}px'
        st = [f'display:flex;flex-direction:column;justify-content:{ANCHOR.get(tx["an"], "flex-start")}',
              f'padding:{pad}', 'width:100%', 'height:100%', 'box-sizing:border-box',
              'white-space:nowrap' if tx.get('nw') else 'overflow-wrap:break-word']
        if tx.get('fs', 1) != 1:
            st.append(f'zoom:{tx["fs"]}')
        paras = []
        for p in tx['p']:
            runs = []
            for r in p['r']:
                if r.get('br'):
                    runs.append('<br>')
                    continue
                rs = []
                if r.get('sz'):
                    rs.append(f'font-size:{round(r["sz"] * 1.3333, 1)}px')
                if r.get('b'):
                    rs.append('font-weight:700')
                if r.get('i'):
                    rs.append('font-style:italic')
                if r.get('u'):
                    rs.append('text-decoration:underline')
                if r.get('c'):
                    rs.append(f'color:{r["c"]}')
                runs.append(f'<span style="{";".join(rs)}">{escape(r["t"])}</span>')
            lst = [f'text-align:{ {"l":"left","ctr":"center","r":"right"}.get(p["al"], "left") }']
            if p.get('ln'):
                lst.append(f'line-height:{p["ln"]}')
            paras.append(f'<span style="{";".join(lst)}">{"".join(runs)}</span>')
        inner = f'<div class="tx" style="{";".join(st)}">{"".join(paras)}</div>'
    return f'<div class="s" style="{";".join(a)}">{inner}</div>'


def main():
    deck = sys.argv[1]
    out_path = sys.argv[2] if len(sys.argv) > 2 else 'wireframes.html'
    z = zipfile.ZipFile(deck)
    theme = load_theme(z)
    pres = ET.fromstring(z.read('ppt/presentation.xml'))
    rels = {}
    for r in ET.fromstring(z.read('ppt/_rels/presentation.xml.rels')):
        rels[r.get('Id')] = r.get('Target')
    order = [rels[s.get(NS_R + 'id')] for s in pres.iter(NS_P + 'sldId')]
    slides = []
    for i, target in enumerate(order, 1):
        s = extract_slide(z, 'ppt/' + target, theme)
        s['n'] = i
        slides.append(s)
    data = {'w': 1280, 'h': 720, 'slides': slides}
    js = json.dumps(data, ensure_ascii=False, separators=(',', ':'))
    html = build_html(js)
    with open(out_path, 'w', encoding='utf-8') as f:
        f.write(html)
    print(f'{out_path}: {len(slides)} slides, {sum(len(s["shapes"]) for s in slides)} shapes, {len(html)/1024:.0f} KB')


def build_html(js):
    return TEMPLATE.replace('__DATA__', js).replace('__SHAPERS__', '')


TEMPLATE = r'''<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Nudge for iPhone — UI Wireframes v2.0</title>
<style>
:root{--ink:#16141F;--sub:#5F5B70;--acc:#5B3DF5;--line:#E4E2EE;--panel:#F4F3F9}
*{box-sizing:border-box;margin:0}
html{scroll-behavior:smooth}
body{font-family:Arial,Helvetica,sans-serif;background:#ECEBF2;color:var(--ink)}
header.top{position:sticky;top:0;z-index:50;background:rgba(255,255,255,.94);backdrop-filter:blur(10px);border-bottom:1px solid var(--line);padding:10px 18px;display:flex;gap:12px;align-items:baseline;flex-wrap:wrap}
header.top h1{font-size:15px}
header.top .meta{font-size:11px;color:var(--sub)}
header.top .jump{margin-left:auto;display:flex;gap:6px;align-items:center;font-size:11px;color:var(--sub)}
header.top select{font-size:11px;padding:3px 6px;border:1px solid var(--line);border-radius:6px;background:#fff;max-width:260px}
nav{position:fixed;top:46px;left:0;bottom:0;width:224px;overflow:auto;border-right:1px solid var(--line);background:#fff;padding:10px 0 24px;font-size:11.5px}
nav a{display:block;padding:4px 14px;color:var(--sub);text-decoration:none;border-left:2px solid transparent;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
nav a:hover{color:var(--ink);background:var(--panel)}
nav a.cur{border-left-color:var(--acc);color:var(--acc);font-weight:700}
main{margin:14px 18px 60px 248px}
.slide{margin:0 auto 26px;max-width:1330px;background:#fff;border:1px solid var(--line);border-radius:14px;padding:12px 12px 10px;box-shadow:0 1px 2px rgba(22,20,31,.05)}
.slide .cap{display:flex;gap:10px;align-items:baseline;padding:2px 4px 10px}
.slide .cap .no{font-size:11px;font-weight:700;color:var(--acc);white-space:nowrap}
.slide .cap h2{font-size:13.5px}
.slide .cap .pg{margin-left:auto;font-size:10.5px;color:var(--sub)}
.stagebox{position:relative;width:100%;aspect-ratio:1280/720;border-radius:8px;overflow:hidden}
.stage{position:absolute;top:0;left:0;width:1280px;height:720px;transform-origin:top left}
.s{position:absolute}
.s .tx{pointer-events:none}
svg.s{display:block;overflow:visible}
#modal{position:fixed;inset:0;background:rgba(22,20,31,.74);display:none;z-index:100;align-items:center;justify-content:center;flex-direction:column;gap:12px}
#modal.open{display:flex}
#modal .frame{background:#fff;border-radius:20px;padding:14px;box-shadow:0 20px 60px rgba(0,0,0,.45);position:relative;overflow:hidden}
#modal .lbl{color:#fff;font-size:12px;max-width:70vw;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
#modal .frame .stage{transform:scale(1.7)}
#close{background:#fff;border:none;border-radius:20px;padding:7px 18px;font-size:12px;cursor:pointer;font-weight:700}
@media (max-width:1000px){nav{display:none}main{margin-left:18px}}
</style>
</head>
<body>
<header class="top">
  <h1>Nudge for iPhone</h1>
  <span class="meta">UI wireframes for Release 1 · light and dark twins · every Must, Should and Could Have item (GR-05) · v2.0, 5 December 2026</span>
  <span class="jump">Slide <select id="jump"></select></span>
</header>
<nav id="nav"></nav>
<main id="main"></main>
<div id="modal"><div class="lbl" id="mlbl"></div><div class="frame" id="mframe"></div><button id="close">Close</button></div>
<script>
const DATA=__DATA__;
const main=document.getElementById('main'),nav=document.getElementById('nav'),jump=document.getElementById('jump');
const esc=s=>String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/"/g,'&quot;');
const ALIGN={l:'flex-start',ctr:'center',r:'flex-end'},ANCHOR={t:'flex-start',ctr:'center',b:'flex-end'};
function shapeHTML(s){
  if(s.t==='svg'){
    return '<svg class="s" style="left:'+s.x+'px;top:'+s.y+'px;width:'+s.w+'px;height:'+s.h+'px" viewBox="0 0 '+s.vb+'" preserveAspectRatio="none"><path d="'+s.d+'" fill="'+(s.f||'none')+'" stroke="'+(s.s||'none')+'" stroke-width="'+(s.sw||1)+'" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  }
  const a=['left:'+s.x+'px','top:'+s.y+'px','width:'+s.w+'px','height:'+s.h+'px'];
  if(s.fa!=null)a.push('opacity:'+s.fa);
  if(s.f)a.push('background:'+s.f);
  if(s.t==='rr')a.push('border-radius:'+(s.r||4)+'px');
  if(s.t==='e')a.push('border-radius:50%');
  if(s.s&&s.t!=='l')a.push('border:'+s.sw+'px solid '+s.s,'box-sizing:border-box');
  if(s.t==='l'){a.push('background:'+s.s,'border:none');if(s.fh||s.fv)a.push('transform:'+(s.fh?'scaleX(-1) ':'')+(s.fv?'scaleY(-1)':''));}
  let inner='';
  if(s.tx){
    const tx=s.tx,ins=tx.in||{};
    const pad=(ins.tIns||0)+'px '+(ins.rIns||0)+'px '+(ins.bIns||0)+'px '+(ins.lIns||0)+'px';
    const st=['display:flex','flex-direction:column','justify-content:'+(ANCHOR[tx.an]||'flex-start'),'padding:'+pad,'width:100%','height:100%','box-sizing:border-box',tx.nw?'white-space:nowrap':'overflow-wrap:break-word'];
    if(tx.fs&&tx.fs!==1)st.push('zoom:'+tx.fs);
    const paras=tx.p.map(p=>{
      const runs=p.r.map(r=>{
        if(r.br)return '<br>';
        const rs=[];
        if(r.sz)rs.push('font-size:'+Math.round(r.sz*13.333)/10+'px');
        if(r.b)rs.push('font-weight:700');
        if(r.i)rs.push('font-style:italic');
        if(r.u)rs.push('text-decoration:underline');
        if(r.c)rs.push('color:'+r.c);
        return '<span style="'+rs.join(';')+'">'+esc(r.t)+'</span>';
      }).join('');
      const ps=['text-align:'+({l:'left',ctr:'center',r:'right'}[p.al]||'left')];
      if(p.ln)ps.push('line-height:'+p.ln);
      return '<span style="'+ps.join(';')+'">'+runs+'</span>';
    }).join('');
    inner='<div class="tx" style="'+st.join(';')+'">'+paras+'</div>';
  }
  return '<div class="s" style="'+a.join(';')+'">'+inner+'</div>';
}
function phoneDiv(g,shapes){
  const div=document.createElement('div');
  div.className='s grp';div.dataset.lbl=g.label;div.style.cursor='zoom-in';
  div.style.cssText='position:absolute;left:'+g.x+'px;top:'+g.y+'px;width:'+g.w+'px;height:'+g.h+'px;cursor:zoom-in';
  for(let i=g.i0;i<g.i1;i++){
    const sh=shapes[i];if(!sh)continue;
    const t=document.createElement('div');t.innerHTML=shapeHTML(sh);
    const node=t.firstChild;
    node.style.left=(sh.x-g.x)+'px';node.style.top=(sh.y-g.y)+'px';
    div.appendChild(node);
  }
  return div;
}
function buildSlide(s){
  const sec=document.createElement('section');sec.className='slide';sec.id='slide-'+s.n;
  sec.innerHTML='<div class="cap"><span class="no">Slide '+s.n+'</span><h2>'+esc(s.title||'')+'</h2><span class="pg">'+(s.page?('p. '+s.page):'')+'</span></div>';
  const box=document.createElement('div');box.className='stagebox';
  const st=document.createElement('div');st.className='stage';st.style.background=s.bg;
  const phoneOf=new Map();
  s.phones.forEach(g=>{for(let i=g.i0;i<g.i1;i++)phoneOf.set(i,g);});
  let i=0;
  while(i<s.shapes.length){
    const g=phoneOf.get(i);
    if(g){st.appendChild(phoneDiv(g,s.shapes));i=g.i1;continue;}
    const t=document.createElement('div');t.innerHTML=shapeHTML(s.shapes[i]);
    st.appendChild(t.firstChild);i++;
  }
  st.addEventListener('click',e=>{const gp=e.target.closest('.grp');if(gp)openModal(gp,s);});
  box.appendChild(st);sec.appendChild(box);
  return sec;
}
function openModal(gp,s){
  const m=document.getElementById('modal'),fr=document.getElementById('mframe');
  document.getElementById('mlbl').textContent=s.title+' — '+gp.dataset.lbl;
  fr.style.width=(gp.style.width.replace('px','')*1.7+28)+'px';
  fr.style.height=(gp.style.height.replace('px','')*1.7+28)+'px';
  fr.innerHTML='';
  const wrap=document.createElement('div');wrap.className='stage';
  const clone=gp.cloneNode(true);
  clone.style.left=(14/1.7)+'px';clone.style.top=(14/1.7)+'px';
  wrap.appendChild(clone);fr.appendChild(wrap);
  m.classList.add('open');
}
document.getElementById('close').onclick=()=>document.getElementById('modal').classList.remove('open');
document.getElementById('modal').addEventListener('click',e=>{if(e.target.id==='modal')e.target.classList.remove('open');});
document.addEventListener('keydown',e=>{if(e.key==='Escape')document.getElementById('modal').classList.remove('open');});
DATA.slides.forEach(s=>{
  const a=document.createElement('a');a.href='#slide-'+s.n;a.textContent=s.n+'. '+(s.title||'(untitled)');
  a.id='nav-'+s.n;nav.appendChild(a);
  const o=document.createElement('option');o.value=s.n;o.textContent=s.n+' — '+(s.title||'').slice(0,44);jump.appendChild(o);
});
jump.onchange=()=>{document.getElementById('slide-'+jump.value)?.scrollIntoView();};
const io=new IntersectionObserver(es=>{
  es.forEach(en=>{
    const s=DATA.slides[en.target.dataset.i];
    if(en.isIntersecting&&!en.target.hasChildNodes()){
      en.target.appendChild(buildSlide(s));
      fit(en.target);
    }
    if(en.isIntersecting){
      nav.querySelectorAll('a').forEach(a=>a.classList.remove('cur'));
      document.getElementById('nav-'+s.n)?.classList.add('cur');
      jump.value=s.n;
    }
  });
},{rootMargin:'900px'});
function fit(box){
  const st=box.querySelector('.stage');if(!st)return;
  st.style.transform='scale('+(box.clientWidth/1280)+')';
}
function fitAll(){document.querySelectorAll('.slide').forEach(fit);}
DATA.slides.forEach((s,i)=>{
  const b=document.createElement('div');b.dataset.i=i;
  b.style.minHeight='calc((min(100vw, 1330px) - 60px) * 0.5625 + 56px)';
  main.appendChild(b);io.observe(b);
});
window.addEventListener('resize',fitAll);
</script>
</body>
</html>
'''

if __name__ == '__main__':
    main()
