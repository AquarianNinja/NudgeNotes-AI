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

## Wave 2 — recorded R1 UI decisions (this PR)

Stories below implement the iPhone UI recorded in `MASTER_PRODUCT_DECISIONS
v-4.0.md`. IDs reference the master file for traceability (agent rule 7).

### S-014 Choose on-device or cloud per meeting (APP01-F001/F002)
Acceptance:
- [snap] Record page lists the catalogue with plain labels (Most accurate · Cloud).
- [unit] `ratingLabel` uses plain wording; English-only models are flagged.
Status: doing

### S-015 Live transcript as its own version (APP01-F006/F008)
Acceptance:
- [self] Starting a recording creates a "Live transcript" version with the chosen engine.
- [unit] Seed data has exactly one active version.
Status: doing

### S-016 Input check and silence alert (APP01-F061.1)
Acceptance:
- [snap] Input check card shows live/paused state during capture.
- [self] Silence shows an alert with switch mic / check permissions / continue; recording never stops.
Status: doing

### S-017 Forgot-to-stop prompt (APP01-F062)
Acceptance:
- [self] 90 s without interaction raises "Still recording?"; stopping always saves.
- [unit] `needsShortRecordingPrompt` is true only under 30 s (APP07-F060.1).
Status: doing

### S-018 Photo moments (APP13-F001)
Acceptance:
- [self] PhotosPicker adds a PhotoMoment stamped at the current time.
- [snap] Meeting detail lists photo moments when present.
Status: doing

### S-019 Processing Center with honest states (APP01-F007.1/F007.2/F007.5)
Acceptance:
- [snap] Processing Center shows Pending/Transcribing/Generating Notes/Failed with progress and honest ETA lines.
- [self] Pause/Resume/Retry mutate only the status, never delete audio.
Status: doing

### S-020 Recovery and Continuity (APP01-F007.4/F007.6)
Acceptance:
- [snap] Recovery Center lists recoverable meetings with "Recovery available".
- [self] Restore resumes processing; mic is never reactivated automatically.
Status: doing

### S-021 Library search and source filter (APP07-F047, APP02-F020)
Acceptance:
- [unit] Search hits titles, notes and transcripts; source filter narrows.
- [snap] Search page shows exact/approximate picker and filters.
Status: doing

### S-022 Rename speakers with scope (APP01-F017.1/.2)
Acceptance:
- [unit] thisMeeting renames only that meeting; everywhere renames across meetings; stable IDs unaffected.
- [snap] Rename sheet offers This line only / This meeting / Everywhere.
Status: doing

### S-023 Transcript editing (APP01-F021)
Acceptance:
- [self] Edit mode marks edited segments; display shows an "edited" badge.
Status: doing

### S-024 Titles with priority (APP07-F045)
Acceptance:
- [unit] AI title auto-applies only to fallback titles; user renames win.
Status: doing

### S-025 Unified Action Center (APP01-F052)
Acceptance:
- [snap] Categories grouped (Questions for me, Approvals, …) with statuses and evidence.
- [unit] `groupByKind` drops dismissed items; attention set is Needs Review + Pending Response.
Status: doing

### S-026 Office Diary > My Thoughts (APP07-F024)
Acceptance:
- [snap] Diary lists thoughts with categories and favourites; search field present.
- [self] Adding a standalone thought works; nothing is auto-shared.
Status: doing

### S-027 Export and Copy All (APP01-F023/.1)
Acceptance:
- [unit] Markdown copy excludes personal notes unless opted in; includes Key moments section from bookmarks.
- [snap] Export sheet shows audio/transcript/notes formats and My Thoughts opt-in with privacy reminder.
Status: doing

### S-028 Share with per-part visibility (APP07-F031/F032/F033)
Acceptance:
- [snap] Share sheet: per-part toggles, invited-only default, summary-only public link explanation.
Status: doing

### S-029 Settings for the recorded decisions (APP01-F004/F005/F011/F028/F035/F061/F007.3)
Acceptance:
- [snap] Settings shows Local Only Mode with expandable capabilities, API keys, dictionary, replacements, feedback profiles, upload preference.
- [unit] Replacement rules apply variants and regex patterns before the AI step.
Status: doing

### S-030 Discard with recovery (APP07-F060.2)
Acceptance:
- [self] Discard sets `discardedAt`; library hides discarded meetings; recovery text explains the 7-day window.
Status: doing

### S-031 Team Chat list (UF-02 R1 core)
Acceptance:
- [snap] Team Chat shows Meeting Rooms, Groups and Direct messages plus pending invitations and bot proposals in Activity.
- [unit] `ChatKind` covers dm/group/room only; no workspaces or channels (team release).
- [unit] Invitation statuses follow the X-05 invitation machine (Pending/Accepted/Declined).
Status: doing

### S-032 Chat thread with NanoBots (UF-02, APP02-F005)
Acceptance:
- [snap] Thread shows messages, offline-draft badges, system notices, meeting-share cards and bot proposal cards.
- [unit] `botShouldRespond` answers in DMs always, in groups only on @mention.
- [unit] `sanitiseBotName` trims whitespace and caps at 50 characters, no forced AI marker.
- [self] Approving a proposal adds an Action Center item (APP01-F052); declining never does.
Status: doing

### S-033 Meeting Rooms and sharing into chat (UF-02, APP07-F032/F033)
Acceptance:
- [snap] Meeting Room header links the meeting and shows summary-only sharing guidance.
- [unit] `audienceSafeSummary` excludes personal note sections and lists them as omitted.
- [unit] `chatShareCard` offers summary-only (suggested), notes, full meeting; My Thoughts never auto-shared.
Status: doing

### S-034 MindNote with Pins and Discussion Evolution (UF-01, UF-01.1, UF-01.2)
Acceptance:
- [snap] MindNote renders the meeting as a central node with branches from note sections; personal sections are never included.
- [unit] Pinned branches sort to the top and persist on the meeting (UF-01.1).
- [snap] Discussion Evolution shows the ordered speaker timeline with timestamps (UF-01.2).
Status: doing

### S-035 Chat Activity Center (UF-02)
Acceptance:
- [snap] Aggregated feed: bot proposals awaiting approval, pending invitations (X-05), unread conversations, latest messages; every row jumps to its thread.
- [self] Approving from a thread clears the proposal from the activity feed.
- [unit] Feed is audience-filtered: personal note content never appears in activity rows.
Status: doing

Swift parity note: ChatActivity UI exists in TeamChat flows via the prototype;
Swift feeds live in ChatDetailView/TeamChatView until a dedicated activity
page lands. Status: doing

### S-036 Multi-meeting Reports (APP12-F001)
Acceptance:
- [snap] Meetings topbar opens Reports; finished meetings are multi-selectable, not-ready meetings are shown but locked.
- [snap] Generating with two or more meetings produces a combined report: per-meeting summaries plus action items grouped by owner with their source meeting.
- [unit] `multiMeetingReport` excludes personal note sections (My Thoughts) and includes the honesty footer (APP12-F001).
- [unit] Changing the selection clears any stale generated report.
Status: doing

### S-037 Infographics from meetings (APP13-F002)
Acceptance:
- [snap] Meeting detail opens a one-page visual: at-a-glance tiles, talk-time split per speaker, timeline and owner cards.
- [snap] Meetings without a transcript show graceful empty states, never guessed numbers.
- [unit] `talkTimeShares` derives shares from the transcript and orders them; `actionOwners` excludes personal sections.
- [self] Export path is APP01-F023; personal thoughts never appear on the one-pager.
Status: doing

### S-038 Migration Studio (APP07-F051)
Acceptance:
- [snap] Otter and Granola are the first sources; data-type selection and privacy options are explicit.
- [snap] Preview states the plan: private by default, duplicate-safe, resumable, source labels kept.
- [unit] `migrationPreview` names the safeguards; Local Only wording appears only when enabled.
Status: doing

### S-039 Scheduler and booking links (APP10-F003)
Acceptance:
- [snap] Booking link card shows free/busy only, daily limit and spam protection; personal video link is the default with Zoom/Meet/Teams auto-create.
- [snap] Slot grid honours busy marks; advanced rules shown (working hours, buffer, minimum notice).
- [unit] `isBookable` enforces minimum notice + working hours; `bookingSlots` returns sorted slots for N days.
- [self] A hold can carry the recording notice (APP07-F052) and bot marking with consent (APP02-F002).
Status: doing

### S-040 Bot Center and delegation (APP07-F017.2, APP07-F017.4)
Acceptance:
- [snap] Home opens Coming up: upcoming meetings with a clash banner, Send bot and Record here actions.
- [snap] Delegation sheet takes the meeting link and focus instructions and shows the recording notice (APP02-F002); scheduling a bot adds a Bot Center run.
- [snap] Bot Center shows 8 live statuses; failed runs raise exactly one alert per meeting per cause with a specific cause (APP07-F017.4).
- [self] Instructions guide focus and never authorise the bot; a clash never authorises it; a bot never votes, approves, commits or speaks.
- [unit] `delegationAuthorises` is always false; `upcomingDays` spans today plus the next days; `botFailureCauses` holds only the specific causes.
Status: doing

### S-041 Sensitive Content Redaction Studio (APP05-F003, APP05-F003.1)
Acceptance:
- [snap] Five stages: select passages, audio range, impact, Face ID authorise, status with privacy-safe audit.
- [snap] Impact lists every surface the redaction covers immediately (transcript versions, audio, notes, AI chats, search index, NanoBots, exports...).
- [self] Redaction is applied only at Authorise with biometric confirmation; closing or swiping never applies it. AI suggestions are unconfirmed and never delete anything.
- [unit] `aiSensitiveSuggestions` flags credentials and card numbers without altering text; `redactionImpactSurfaces` covers 10 surfaces; `RedactionRecord` persists with a status.
Status: doing

### S-042 Audio Enhancement and recap passwords (APP09-F001, APP08-F002)
Acceptance:
- [snap] Health assessment shows a score plus named issues; 6 enhancement modes with Automatic default.
- [snap] Before/After keeps the original and labels the enhanced version; quality report summarises noise, reverb and loudness.
- [snap] Share sheet gains a "Require password" row; five wrong attempts lock the link.
- [unit] `audioHealthAssessment` bounds the score and names issues; `recapLinkAllows` accepts a correct password before 5 wrong attempts and locks after.
Status: doing

Swift parity note (waves 4-12): `MindNoteView`, `ReportsView`,
`InfographicsView`, `MigrationStudioView`, `SchedulerView`, `UpcomingView`,
`RedactionStudioView`, `AudioEnhancementView`, `Meeting.pins`, `BotRun`,
`RedactionRecord`, `AppModel.mindNoteBranches`, `multiMeetingReport`,
`talkTimeShares`, `actionOwners`, `migrationPreview`, `isBookable`,
`bookingSlots`, `upcomingDays`, `delegationAuthorises`, `botFailureCauses`,
`redactionImpactSurfaces`, `aiSensitiveSuggestions`, `audioHealthAssessment`
and `recapLinkAllows` are implemented with Swift Testing coverage; S-034–S-042
stay "doing" until a Mac
`./build.sh build && ./build.sh test && ./build.sh snap` pass.
