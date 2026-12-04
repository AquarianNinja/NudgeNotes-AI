# Nudge Notes for iPhone

Native iOS clone of the Nudge Notes web app (the Next.js app one level up),
built with the [BAMA](https://github.com/daveebbelaar/bama) methodology
adapted from macOS to iOS: brief first, screen index, stories with checkable
acceptance criteria, one native app with local data and no accounts.

SwiftUI + SwiftData. iOS 18+. iPhone only. Audio and data stay on the device.

## Layout

```
ios/
  project.yml            XcodeGen project definition (the .xcodeproj is generated, not committed)
  build.sh               build | test | snap | open
  docs/BRIEF.md          one-page brief
  docs/SCREENS.md        web screen -> iPhone page index
  docs/STORIES.md        milestones and stories with acceptance criteria
  NudgeNotes/            app sources (App, Views, Components, Recording, UI)
  Tests/NudgeNotesTests/ Swift Testing suite
  build/snapshots/       light and dark PNGs per page (from ./build.sh snap)
```

## Requirements

- macOS with Xcode 16 or later
- `brew install xcodegen`

## Build and verify

```bash
cd ios
./build.sh build   # generate project, compile for the iPhone simulator
./build.sh test    # Swift Testing suite
./build.sh snap    # render every page in light and dark into build/snapshots
```

## What version one does

- Record with consent confirmed before capture (never assumed), timer, live
  level meter, pause/resume, bookmarks with timestamps, private thoughts.
- Stop writes an .m4a next to the SwiftData store; the meeting lands in Home
  and Meetings as ready.
- Meeting detail shows notes, transcript, bookmarks and thoughts, with
  evidence chips that jump to the cited transcript moment. Missing
  transcripts say "Not established", never guessed.
- Action Center groups open actions and deadlines with evidence; tap to mark
  done and back.
- Settings: recording defaults and a sample meeting for demos.

## Out of scope for version one

Cloud transcription and AI notes, Team Chat, sharing and public links,
accounts, photo moments, phone-as-second-mic, calendar and bots. The web app
covers them; the phone app stays local-first. See `docs/BRIEF.md`.
