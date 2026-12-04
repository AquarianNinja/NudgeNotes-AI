# UI rebuild plan — Karpathy agentic loop

Method: [andrej-karpathy-skills](https://github.com/LearnPrompt/andrej-karpathy-skills)
(`agentic-engineering` 7-step inner loop, `vibe-to-agentic` audit → criteria →
cleanup loop, `minimalism` — minimum diff, no drive-by refactors).

Rules for every phase: one incremental change, verification evidence before
commit, WHAT/WHY/RISK recorded, no unrelated code touched.

## Phase 1 — Audit (evidence, not vibes)

Prototype audited via `python3 scripts/ui_checks.py` and targeted greps.

| # | Finding | Evidence | Severity |
|---|---------|----------|----------|
| A1 | 45 inline `style="font-size:13.5px"` magic numbers — token system bypassed | grep count = 45 | medium |
| A2 | Record buttons (`r-stop`/`r-pause`/`r-mini`) missing the `rbtn` base class → 80px circle geometry dead CSS, buttons render unstyled | `class="rbtn` count = 0; `.rbtn{width:80px…}` unused | **high (visual bug)** |
| A3 | `--faint` #54686f fails WCAG on card (3.07:1) and is used for section headers, field labels, fine print | contrast script | high (a11y) |
| A4 | Light preview `--faint` #8ba0a6 on white ≈ 2.3:1 — same failure in light theme | contrast script | medium (a11y) |
| A5 | Tap-target minimums not declared for primary controls (`.btn`, `.lr-btn`) | no `min-height` declarations | low |
| A6 | `.b-ok/.b-warn/.b-bad/.b-info` flagged unused — **false positive**: `badge()` builds `'b-'+tone` dynamically; all six `.b-*` classes exist | `function badge(t,tone){…'b-'+tone…}` | none — do not touch |

## Phase 2 — Success criteria (GIVEN/WHEN/THEN)

1. GIVEN the prototype renders, WHEN any text token is measured, THEN every
   dark-theme token pair passes WCAG AA (≥ 4.5:1) — verified by
   `python3 scripts/ui_checks.py` (fails otherwise).
2. GIVEN the light preview theme, WHEN measured against white cards, THEN
   `--ink/--mut/--faint` each pass 4.5:1.
3. GIVEN generated markup, WHEN scanned, THEN zero occurrences of the inline
   `font-size:13.5px` magic number (replaced by the `.tt.sm` class).
4. GIVEN the Record screen, WHEN its circular controls render, THEN every
   `r-stop/r-pause/r-mini` button carries the `rbtn` base class.
5. GIVEN primary tap controls, WHEN their CSS is inspected, THEN `.btn`,
   `.lr-btn` and `.tabbar button` declare `min-height ≥ 40px`.
6. GIVEN all of the above, WHEN the headless flow harness runs, THEN every
   navigation/chat/discard flow still passes (`ALL NAV FLOWS OK`).

## Phase 3 — Incremental fixes (one diff each)

| Phase | WHAT | WHY | RISK |
|-------|------|-----|------|
| F1 | Add `.tt.sm` class; replace 45 inline magic numbers | token discipline; single source of truth | low — visual output identical |
| F2 | Add `rbtn` base class to the 5 Record-screen buttons | restores intended 80px circle geometry (bug) | low — matches original CSS intent; diary fav button deliberately untouched (has own inline sizing) |
| F3 | `--faint`: dark #54686f → #6d8792; light #8ba0a6 → #64787f | WCAG AA on both themes (4.73:1 / ~4.6:1 on card) | low — slightly brighter fine print |
| F4 | `min-height:44px` on `.btn` and `.lr-btn` (`36px` on `.btn.sm`), `48px` tab bar buttons | HIG tap-target minimum for primary controls; chips/seg stay compact by design (dense secondary controls, desktop-first prototype) — recorded trade-off | low — button padding absorbs the change |

## Phase 4 — Verification & close-out

Executed evidence (all committed as single-purpose commits):

| Fix | Commit | Verification |
|-----|--------|--------------|
| Plan + checks script | `3cf7569` | baseline reproduced all 5 failures |
| F1 typography tokens | `4559d82` | inline `font-size:13.5px` count 45 → 0 |
| F2 rbtn geometry bug | `96f5e5e` | record buttons missing `rbtn`: 6 → 0 |
| F3 contrast AA | `7acd4ec` | `--faint` 3.07 → 4.73:1 (dark), 2.74 → 4.63:1 (light) |
| F4 tap targets | `d949d9f` | `.btn` 44px, `.btn.sm` 36px, `.lr-btn` 44px, tab bar 48px |

Final: `python3 scripts/ui_checks.py --strict` → `ALL UI CHECKS PASS`;
`node --check` clean; headless flow harness → `ALL NAV FLOWS OK`.

Out of scope (recorded, not done): SwiftUI screens (needs Mac `./build.sh snap`
pass), `.r-mini` inline override on the diary favourite button.

## Research pass — /ecc + /bama skills (round 2)

Sources studied before touching the UI: **ECC** ([affaan-m/ECC](https://github.com/affaan-m/ECC),
328 skills) — `frontend-design-direction`, `make-interfaces-feel-better`,
`frontend-a11y`, `motion-foundations`, `liquid-glass-design`,
`swiftui-patterns`, `design-system` (slop-audit mode); **BAMA** (21 skills) —
`design/ux-design`, `design/design-kit`, `design/layout-grid`, `design/mac-design`.

Already compliant (verified, no change needed): `-webkit-font-smoothing`,
`tabular-numeric` status bar + timer, press-scale feedback on every control,
motion tokens only (`--dur-*`), transform/opacity-only animation, reduced-motion
kill switch, empty states with action buttons, glass chrome.

Applied from the research:

| Change | Source rule | Commit |
|--------|-------------|--------|
| `transition:all` ×3 → explicit property lists | make-interfaces-feel-better "never transition: all" | `f04bc86` |
| `text-wrap: balance` on headings, `pretty` on supporting text | make-interfaces-feel-better text wrapping | `f04bc86` |
| Destructive discard toast gains **Undo** (restores via Recovery) | BAMA ux-design "Done: feedback + Undo"; ECC design-direction success state | (this commit) |
| `ui_checks.py` extended: transition:all = 0, text-wrap, Undo affordance | agentic loop: criteria must be re-runnable | (this commit) |

Considered and not applied (recorded per minimalism): concentric-radius
re-math (padding large → treat as separate surfaces), image outlines (no
bitmap images), ECC motion-library tokens (prototype already tokenised).
