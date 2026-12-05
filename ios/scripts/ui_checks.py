#!/usr/bin/env python3
"""Verifiable UI checks for the prototype (Karpathy agentic loop).

Report-only by default; `--strict` exits non-zero if any check fails.
Run from the ios/ directory:  python3 scripts/ui_checks.py [--strict]
"""
import re
import sys
from pathlib import Path

PROTO = Path(__file__).resolve().parent.parent / "prototype" / "index.html"


def lum(hexc):
    hexc = hexc.lstrip("#")
    r, g, b = (int(hexc[i:i + 2], 16) / 255 for i in (0, 2, 4))
    f = lambda c: c / 12.92 if c <= 0.03928 else ((c + 0.055) / 1.055) ** 2.4
    r, g, b = f(r), f(g), f(b)
    return 0.2126 * r + 0.7152 * g + 0.0722 * b


def cr(a, b):
    l1, l2 = sorted([lum(a), lum(b)], reverse=True)
    return (l1 + 0.05) / (l2 + 0.05)


def token(css, name, theme="dark"):
    scope = css
    if theme == "light":
        blocks = re.findall(r"body:not\(\.dark\)\{(.+?)\}", css, re.S)
        scope = next(b for b in blocks if "--ink" in b)
    m = re.search(r"%s:(#[0-9a-fA-F]{6})" % name, scope)
    if not m:
        raise SystemExit("token not found: " + name)
    return m.group(1)


def main():
    strict = "--strict" in sys.argv
    src = PROTO.read_text()
    css = re.search(r"<style>(.*?)</style>", src, re.S).group(1)
    failures = []

    print("== WCAG contrast (dark theme) ==")
    dark_pairs = [
        ("--ink", "--bg", 4.5), ("--ink", "--card", 4.5),
        ("--ink2", "--card", 4.5), ("--mut", "--card", 4.5),
        ("--faint", "--card", 4.5), ("--faint", "--bg", 4.5),
        ("--acc", "--card", 4.5), ("--danger", "--card", 4.5),
        ("--warn", "--card", 4.5), ("--ok", "--card", 4.5),
        ("--info", "--card", 4.5),
    ]
    for fg, bg, need in dark_pairs:
        f, b = token(css, fg), token(css, bg)
        r = cr(f, b)
        ok = r >= need
        print(f"{'PASS' if ok else 'FAIL'} {r:5.2f}:1  {fg} on {bg}  ({f} / {b})")
        if not ok:
            failures.append(f"contrast {fg} on {bg} = {r:.2f}")

    print("\n== WCAG contrast (light preview theme) ==")
    light_pairs = [("--ink", "--card", 4.5), ("--mut", "--card", 4.5),
                   ("--faint", "--card", 4.5), ("--acc", "--card", 4.5)]
    for fg, bg, need in light_pairs:
        f = token(css, fg, "light")
        r = cr(f, "#ffffff")
        ok = r >= need
        print(f"{'PASS' if ok else 'FAIL'} {r:5.2f}:1  {fg} on --card  ({f} / #ffffff)")
        if not ok:
            failures.append(f"light contrast {fg} = {r:.2f}")

    print("\n== Liquid glass dark gradient theme ==")
    body = re.search(r"<body([^>]*)>", src).group(1)
    ok = 'class="dark"' in body
    print(f"{'PASS' if ok else 'FAIL'} dark theme is the default (body class)")
    if not ok:
        failures.append("body does not default to dark theme")
    for sel, name in [(r"\.card\{", "card"), (r"\.tabbar\{", "tabbar"),
                      (r"\.lrail\{", "lrail"), (r"\.hero\{", "hero")]:
        ok = any("backdrop-filter" in m.group(1)
                 for m in re.finditer(sel + r"(.{0,1400}?)\}", css, re.S))
        print(f"{'PASS' if ok else 'FAIL'} backdrop-filter glass on {name}")
        if not ok:
            failures.append(f"no backdrop-filter on {name}")
    ok = "radial-gradient" in re.search(r"body\{(.+?)\}", css, re.S).group(1)
    print(f"{'PASS' if ok else 'FAIL'} aurora gradient field on body")
    if not ok:
        failures.append("no gradient field on body")

    print("\n== Typography token discipline ==")
    magic = len(re.findall(r'style="[^"]*font-size:13\.5px', src))
    print(f"{'PASS' if magic == 0 else 'FAIL'} inline 'font-size:13.5px' occurrences: {magic}")
    if magic:
        failures.append(f"{magic} inline font-size:13.5px magic numbers")

    print("\n== Record button geometry (rbtn base class) ==")
    rec_btns = [m for m in re.findall(r'<button class="(r-stop|r-pause|r-mini)"([^>]*)>', src)
                if 'width:' not in m[1]]
    print(f"{'PASS' if not rec_btns else 'FAIL'} record buttons missing rbtn class: {len(rec_btns)}")
    if rec_btns:
        failures.append(f"{len(rec_btns)} record buttons missing rbtn base class")

    print("\n== Tap-target minimums declared ==")
    for sel in [r"\.btn\{", r"\.lr-btn\{", r"\.tabbar button\{"]:
        block = re.search(sel + r"\n?(.+?)\}", css, re.S)
        body = block.group(1) if block else ""
        mh = re.search(r"(?:min-)?height:\s*(\d+)px", body)
        has = mh and int(mh.group(1)) >= 36
        print(f"{'PASS' if has else 'WARN'} tap-target height >= 36px declared for {sel.rstrip('{')}")
        if not has and strict:
            failures.append(f"no tap-target height for {sel}")


    print("\n== Motion & type hygiene (ECC make-interfaces-feel-better) ==")
    tall = len(re.findall(r"transition:all", src))
    print(f"{'PASS' if tall == 0 else 'FAIL'} 'transition:all' occurrences: {tall}")
    if tall:
        failures.append(f"{tall} 'transition:all' usages")
    bal = "text-wrap:balance" in src
    print(f"{'PASS' if bal else 'WARN'} text-wrap:balance on headings")
    if not bal and strict:
        failures.append("no text-wrap:balance")

    undo = 'function toast(t,act,fn)' in src and '.toast .tact' in src
    print(f"{'PASS' if undo else 'FAIL'} destructive-action Undo affordance present")
    if not undo:
        failures.append("toast Undo affordance missing")

    print("\n== Result ==")
    if failures:
        print("FAILURES:", len(failures))
        for f in failures:
            print("  -", f)
        if strict:
            sys.exit(1)
    else:
        print("ALL UI CHECKS PASS")


if __name__ == "__main__":
    main()
