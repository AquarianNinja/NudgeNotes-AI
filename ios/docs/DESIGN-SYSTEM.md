# Design system

Tokens live in the prototype (`ios/prototype/index.html`, `:root`) and in
SwiftUI (`ios/NudgeNotes/UI/Theme.swift`). Screens use tokens, never raw
values. A change in one place changes the whole app. Following the BAMA
`design-system` skill.

**Liquid glass, dark gradient — dark is the default.** The app sits on an
aurora gradient field (layered radial glows in iOS blue, indigo and teal over
near-black `#04070a–#060b12`) and every surface is translucent liquid glass:
cards, tab bar, rail, panel, sheet and toast use `backdrop-filter` blur +
saturate, a 1px white hairline, an inset top highlight and a specular top
edge on cards. The accent is a Spokenly-style iOS blue gradient
(`#0a84ff → #64d2ff`) used sparingly: the record affordance, one primary
button per view, selection, and one hero element; the hero title renders as
gradient text. A light preview theme exists via the `body:not(.dark)` token
block — same tokens, solid tuned surfaces. `scripts/ui_checks.py --strict`
gates the theme: dark default, backdrop-filter on card/tabbar/lrail/hero, and
the aurora gradient field.

## Accent (`--acc`, `--accd`, `--accsoft`, `Theme.accent`)

The iOS blue accent is the only brand color; dark theme renders it as a
diagonal gradient `#0a84ff → #2f9bff → #64d2ff`, light theme stays solid
`#0a6cd6`. Use it for: the record affordance, primary buttons (one per
view), selection, active tab, links, and one hero element. Keep it off body
text and most surfaces.

## Surfaces

| Token | Use when |
| --- | --- |
| `--bg` | page background behind cards |
| `--card` | cards, rows, sheets |
| `--soft` | subtle fills inside a card (inputs, secondary buttons) |
| `--chip` / `--accsoft` | accent-tinted fills (active filter, selection) |
| `--hairline` | 1px separators and card borders |
| `--shadow-card` | resting cards; `--shadow` for the phone body only |

Surfaces adapt to light and dark through the `body.dark` token block.

## Color (semantic, never redefined)

`--ink` primary text, `--ink2` secondary text, `--mut` tertiary/captions,
`--danger` destructive, `--warn` caution, `--ok` success, `--info` neutral
informational. Meaning never rests on color alone — badges always carry words.

## Radius

`--r-xs 6` chips and key caps · `--r-sm 8` small controls · `--r-row 10` row
fills · `--r-md 12` buttons and inputs · `--r-lg 18` cards · `--r-xl 26`
sheets, the Dynamic Island, floating glass. Inner corners are concentric:
inner radius = outer radius − inset.

## Spacing

`--s1 4` icon gaps · `--s2 8` related pairs · `--s3 12` inside cards ·
`--s4 16` card padding, screen gutters · `--s5 20` between sections ·
`--s6 28` page-level separation. Hierarchy comes from order, space and
contrast — not more borders.

## Type

System font only. Titles 22/800 with −2% tracking (large-title pattern);
card titles 15/700; body 13–14; captions 12.5; tab labels 10. Everything
11 px or larger.

## Motion (`--dur-quick`, `--dur-ui`, `--dur-appear`, `--ease`)

Quick (120 ms) presses and hovers; UI (220 ms) sheets and page enters;
appear (320 ms) first-run. One curve everywhere. All motion stops under
`prefers-reduced-motion`. Search results and lists never animate.

## Components

- One primary button per view or card (`.btn`); `.sec` for the rest;
  `.dan` destructive; `.ghost` for tertiary.
- Buttons are verb-first ("Export…", "Share…", "Copy Meeting"); ellipsis
  when more input follows; confirmations repeat the action and never say
  Yes/No.
- Destructive, non-undoable actions get a confirmation dialog that names
  the object ("Delete “X”?").
- Every view covers empty (icon + first action), loading (honest states),
  error (inline, with a fix) and done (toast) states.
- Icon-only buttons carry `aria-label`/`title` (Back, tabs).
- Focus-visible ring in the accent; minimum touch target 36 px.

## Glossary (one name per idea)

| Term | Means | Not |
| --- | --- | --- |
| Meeting | A recording or import with notes | note, session |
| Discard | Move a meeting to Recovery (recoverable) | delete |
| Delete forever | Remove from Recovery; cannot be undone | remove |
| Action Center | Extracted tasks, questions, approvals | to-do list |
| My Thoughts | Private thoughts; never auto-shared | notes |
| NanoBot | A read-only assistant in chat (UF-02) | bot, AI |
| Meeting Room | Chat linked to a meeting | channel |
