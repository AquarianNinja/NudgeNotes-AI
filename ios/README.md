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

## Design system

`docs/DESIGN-SYSTEM.md` defines the tokens (accent, surfaces, color, radius,
spacing, type, motion, component and wording rules) following BAMA's
design-system skill. The browser prototype mirrors them in its `:root` block;
SwiftUI mirrors them in `Theme.swift` (`Theme`, `Grid`, `Radius`, `Motion`).

## Browser prototype

`ios/prototype/index.html` is a self-contained, no-dependency preview of the
same screens (4 tabs — Home, Meetings, Studio, Settings — plus a left vertical
bar with Action Center, Team Chat and Diary that expands into a swipe-out More
panel, and pushed Processing, Recovery, Search, Import, MindNote (UF-01),
Chat Activity (UF-02), Reports (APP12-F001), Infographics (APP13-F002),
Migration Studio (APP07-F051), Scheduler (APP10-F003), Coming up & Bot Center
(APP07-F017.2/.4), Redaction Studio (APP05-F003) and Audio Enhancement
(APP09-F001) pages. The default
look is an award-pass **liquid glass dark gradient** theme — aurora glows,
translucent blurred surfaces, specular card edges and an iOS-blue gradient
accent; a light theme stays one toggle away) that runs in any browser —
useful for reviewing flows without a Mac. It renders inside an iPhone shell
(Dynamic Island, status bar, home indicator) using the design tokens above.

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

## Wave 2: recorded R1 UI decisions

The UI recorded in `MASTER_PRODUCT_DECISIONS v-4.0.md` is implemented as
screens and sheets with traceability IDs in code and docs: model catalogue
and per-meeting choice (APP01-F001/F002), live transcript as a version
(APP01-F006/F008), input check and silence alert (APP01-F061.1),
forgot-to-stop (APP01-F062), photo moments (APP13-F001), short-recording
Keep/Discard (APP07-F060.1), Processing Center (APP01-F007.1/.2/.5), Recovery
and Continuity (APP01-F007.4/.6), library search with source filters
(APP07-F047, APP02-F020), speaker rename with scope (APP01-F017.1/.2),
transcript editing (APP01-F021), title priority (APP07-F045), unified Action
Center (APP01-F052), Office Diary (APP07-F024), export and Copy All
(APP01-F023), per-part sharing (APP07-F031/F032/F033), and the full settings
set (APP01-F004/F005/F011/F028/F035/F061/F007.3, APP07-F016, APP02-F035/037).
`docs/SCREENS.md` maps every page; `docs/STORIES.md` wave 2 lists the stories.

## Wave 3: Team Chat and NanoBots (UF-02 R1 core)

Email-based connections and invitations (X-05 invitation states), direct
messages, group chats and Meeting Rooms linked to meetings; the nine NanoBots
(KnowledgeBot through PrivacyBot) reusing existing engines, responding only in
DMs or on @mention, read-only by default with approval cards whose accepted
proposals flow into APP01-F052, budget labels (Pro / BYOK / workspace), custom
bot names up to 50 characters (APP02-F005), audience-filtered bot replies that
never include personal note sections, summary-only meeting sharing into chat
(APP07-F032/F033), offline drafts and a chat Activity section. No workspaces
or channels — team release.

## Out of scope for version one

Cloud transcription and AI notes, team workspaces and channels, sharing and
public links, accounts, phone-as-second-mic, calendar and meeting bots. The
web app covers them; the phone app stays local-first. See `docs/BRIEF.md`.
