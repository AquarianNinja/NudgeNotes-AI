# NudgeNotes Mobile

A native iPhone app that records a meeting, keeps its transcript and notes on the device, and shows every action with the exact moment behind it. It is the mobile clone of the Nudge Notes web app (this repository), built with the BAMA methodology adapted from macOS to iOS.

## Replaces
Opening the Nudge Notes web app in a phone browser to record and review meetings.

## Main jobs
1. Record a meeting on the phone: consent first, timer, level meter, pause, bookmarks, private thoughts.
2. Review a meeting: notes, transcript, and evidence chips that jump to the cited moment.
3. Work the Action Center: actions and deadlines with their evidence.

## Data
- Meeting: title, date, duration, state (recording, processing, ready), audio file name
- TranscriptSegment: speaker label, text, start/end milliseconds
- NoteSection: heading, markdown text, optional evidence anchors
- ActionItem: text, owner, due date, done flag, evidence anchor
- Bookmark: milliseconds, label
- Thought: private text, timestamp

## Shape
Tab bar with five tabs (Home, Meetings, Record, Action Center, Settings), iOS 18 or later.
Local SwiftData. Works offline. No accounts. Audio stays on the device.

## System hooks
Microphone permission, local notifications for due actions (later), Share sheet (later).

## Reference
The Nudge Notes web app in this repository (`app/(app)` pages), especially `/record`, `/home`, `/meetings/[id]`, `/actions`.

## Look
Native iOS with the Nudge Notes accent (teal family from `lib/brand.ts` and the web UI). System font, system components, honest-note wording kept from the web build ("Not established" is never guessed).

## Not in version one
- Cloud transcription engines and AI note generation (the web app covers them; the phone app stays local-first)
- Team Chat, sharing, public links, accounts and sign-in (multiuser surfaces, dropped per BAMA scope rules)
- Photo moments, phone-as-second-microphone, calendar and bots
- Migration Studio, Redaction Studio, exports beyond plain text and audio
