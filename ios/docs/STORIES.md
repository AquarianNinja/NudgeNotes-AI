# Stories

Story format follows BAMA's `user-stories` skill. Every acceptance line
starts with how it is checked: `[snap]` snapshot, `[unit]` unit test,
`[self]` self-test, `[manual]` a person must try it.

## M1 Core loop: record, review, act (code in this PR, verification pending)

### S-001 Confirm consent before any capture
As the user, I see a consent dialog before recording starts, and audio only
begins after I confirm.
Screens: 05-record
Acceptance:
- [self] Pressing Record shows the dialog; the engine starts only after Confirm.
- [manual] Cancel never creates a Meeting row and never touches the mic.
- [unit] A denied consent marks the meeting state `.recording` never.
Status: doing (code ships in this PR; close after ./build.sh test and snap pass on a Mac)

### S-002 Record with timer, level meter and pause
As the user, I record a meeting with a running timer, a live level meter,
and a pause button that stops capture without ending the meeting.
Screens: 05-record
Depends: S-001
Acceptance:
- [snap] The record page shows timer, level meter, bookmark and thought buttons.
- [self] Pause stops the meter; resume continues the same meeting.
- [unit] Elapsed time excludes paused intervals.
Status: doing (code ships in this PR; close after ./build.sh test and snap pass on a Mac)

### S-003 Bookmark a moment while recording
As the user, I tap Bookmark while recording and the moment is saved with
its timestamp.
Screens: 05-record
Depends: S-002
Acceptance:
- [self] A bookmark appears in the list immediately with a rounded timestamp.
- [unit] The bookmark's milliseconds match the elapsed timer.
Status: doing (code ships in this PR; close after ./build.sh test and snap pass on a Mac)

### S-004 Save a finished meeting to the library
As the user, I stop the recording, the audio file is written, and the
meeting shows in Home and Meetings as ready.
Screens: 01-home, 02-meetings
Depends: S-002
Acceptance:
- [self] Stopping writes an .m4a next to the store and shows a saved banner.
- [unit] A stopped meeting moves state to `.ready` with a duration set.
- [unit] Data survives a relaunch (SwiftData store reload).
Status: doing (code ships in this PR; close after ./build.sh test and snap pass on a Mac)

### S-005 Review notes and transcript with evidence chips
As the user, I open a meeting, read its notes, and jump from an evidence
chip to the cited transcript moment.
Screens: 03-meeting-detail, 04-transcript
Depends: S-004
Acceptance:
- [snap] Meeting detail shows note sections above the transcript with chips.
- [self] Tapping a chip scrolls the transcript to that segment.
- [unit] Chip time renders as m:ss from milliseconds.
Status: doing (code ships in this PR; close after ./build.sh test and snap pass on a Mac)

### S-006 Work the Action Center
As the user, I see actions and deadlines with their evidence and can mark
an action done and undone.
Screens: 06-action-center
Acceptance:
- [snap] Action Center groups open actions and deadlines, done items fade.
- [unit] Toggling an action flips `isDone` and moves it to the done group.
- [self] Empty state tells me what will appear here.
Status: doing (code ships in this PR; close after ./build.sh test and snap pass on a Mac)

### S-007 Capture a private thought during a meeting
As the user, I jot a private thought while recording; it attaches to the
meeting but stays out of notes.
Screens: 05-record, 03-meeting-detail
Depends: S-002
Acceptance:
- [self] The thought field saves with Return and clears.
- [unit] Thoughts belong to their meeting and never appear in note sections.
Status: doing (code ships in this PR; close after ./build.sh test and snap pass on a Mac)

## M2 Organize (todo)
- S-010 Rename a meeting inline from its detail page.
- S-011 Rename a speaker once for the meeting or everywhere.
- S-012 Search titles, notes and transcripts.
- S-013 Delete a meeting with a 7-day "Recently discarded" grace period.

## M3 Time (todo)
- S-020 Local notification for an action due today.
- S-021 Follow-up briefing on Home.

## M4 Speed (todo)
- S-030 Record from the Home page in one tap.
- S-031 Dictation into the thought field.

## Dropped
- Accounts, sign-in, sharing, public links: the phone app is single-user, local-first.
- Cloud transcription, AI notes: covered by the web app; version one stays offline.
- Team Chat, calendar, bots, Migration and Redaction Studio: multiuser or integration surfaces.

Done when every main job in `docs/BRIEF.md` maps to a story above or a
`Dropped` line, and every M1 story with UI has a snapshot page.
