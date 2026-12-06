# Nudge Notes for iPhone: agent rules

Adapted from BAMA's new-app CLAUDE.md for iOS. Read `docs/BRIEF.md`,
`docs/SCREENS.md`, and `docs/STORIES.md` before changing anything.

## Build, check, look

```bash
./build.sh build   # compile
./build.sh test    # Swift Testing suite must pass before any commit
./build.sh snap    # every page in light and dark into build/snapshots
```

Commit only when the tests pass and the snapshots for the pages you touched
look right in both schemes.

## Rules

- One story per commit. Name the story in the message (`S-003 ...`).
- The project file is generated: edit `project.yml`, never the `.xcodeproj`.
- Keep data local. Nothing uploads. No accounts, no network calls in M1.
- Consent comes before capture, always. Never add a path that starts the
  recorder without the consent dialog confirming first.
- Missing information is written as "Not established", never guessed.
- New user-visible features need a story in `docs/STORIES.md` with at least
  one checkable acceptance line (`[snap]`, `[unit]`, `[self]`, or `[manual]`)
  before the code.
- Keep the wording aligned with the web app (`lib/brand.ts`, recorder
  dialogs): "Confirm consent to record", "Private thoughts", "Action Center".
- Design: system components, iOS 18 APIs, the accent in `UI/Theme.swift`.
  No custom fonts, no third-party dependencies in M1.

Done when `./build.sh test` passes, every snapshot page renders in light and
dark, and the story's acceptance lines are checked in `docs/STORIES.md`.

## Design rules

`docs/DESIGN-SYSTEM.md`. Use its tokens; never raw colors, radii, or
durations (`Theme`, `Grid`, `Radius`, `Motion` in `NudgeNotes/UI/Theme.swift`
mirror the prototype's CSS tokens).
