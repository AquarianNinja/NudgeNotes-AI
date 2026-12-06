# Screen index

The web app and the recorded R1 decisions (`MASTER_PRODUCT_DECISIONS v-4.0.md`)
mapped to iPhone pages. Each page gets a snapshot in light and dark mode
through `./build.sh snap`. Feature IDs are from the master decisions file.

| #  | iPhone page            | Recorded decisions                                                              | Notes                                                    |
|----|------------------------|----------------------------------------------------------------------------------|----------------------------------------------------------|
| 01 | Home                   | APP01-F052, F007.1, F007.2, F007.6, F055, APP07-F017.2                            | Quick start, attention, processing activity, recovery    |
| 02 | Meetings (library)     | APP07-F047, APP02-F020, APP07-F045, APP07-F060.2                                  | Search, source filter, discard with recovery             |
| 03 | Meeting detail         | APP01-F021, F017.1/.2, F008, F022, F039, APP07-F042, F023, F031/F032, F060        | Notes, transcript edit, versions, share/export, discard  |
| 04 | Transcript             | APP01-F006, F021                                                                  | Segments with speakers, chips, tracked edits             |
| 05 | Record                 | APP07-F016, APP01-F002/F001, F006, F061.1, F062, APP13-F001, APP07-F060.1         | Consent, model choice, live transcript, meter, photos    |
| 06 | Action Center          | APP01-F052                                                                        | Categories, statuses, attention, evidence, filters       |
| 07 | Settings               | APP01-F004, F005, F011, F028/F030, F035, F061, F007.3, APP07-F016, APP02-F035/037 | Local Only, keys, dictionary, replacements, uploads      |
| 08 | Search                 | APP07-F047, APP02-F020                                                            | Exact/approximate, source filter, jump to moment         |
| 09 | Office Diary           | APP07-F024                                                                        | My Thoughts: linked or standalone, favourites, private   |
| 10 | Processing Center      | APP01-F007.1, F007.2, F007.5                                                      | Central activity, pause/resume/retry, honest ETAs        |
| 11 | Recovery Center        | APP01-F007.4, F007.6                                                              | Recovery offered, mic never auto-reactivated             |
| 12 | Import                 | APP01-F014, F015                                                                  | Audio/video files, batch queue                           |
| 13 | Team Chat (list)       | UF-02 R1 core, X-05 invitations, APP07-F033                                       | DMs, groups, Meeting Rooms, Activity, invitations        |
| 14 | Chat thread            | UF-02, APP07-F032/F033, APP02-F005, APP02-F002                                     | Messages, drafts, share meeting, NanoBots, approvals     |

## Navigation
- Bottom tab bar keeps four destinations: **Home · Meetings · Studio (Record) · Settings**.
- A **left vertical bar** (glass rail, always visible) holds **Action Center, Team Chat and
  Diary** as icon buttons with an active-state highlight; tapping an icon opens the screen
  directly.
- **Swiping left** anywhere (or tapping the rail's ⋮⋮ grip) expands the bar into the full
  **More panel**: entries show live badge counts (attention items, pending invitations,
  thought count). The panel closes by swiping right, tapping the backdrop, or Escape.
- Processing, Recovery, Search and Import remain pushed pages from Home; Scheduler
  & booking (APP10-F003) joins Home via the Book quick action; Coming up & Bot
  Center (APP07-F017.2) joins Home as its own section.
- Infographics (APP13-F002) is pushed from a meeting; Migration Studio (APP07-F051)
  is pushed from Settings → Data; Redaction Studio (APP05-F003) and Audio
  Enhancement (APP09-F001) are pushed from a meeting's toolbar.

## Sheets
- Rename speaker (scope choice: line / meeting / everywhere) — APP01-F017.1
- Note template picker — APP01-F039 (with APP06-F002 scorecard)
- Export sheet (formats, Copy All, key moments, My Thoughts opt-in) — APP01-F023
- Share sheet (per-part, invited-only default, summary-only public link) — APP07-F031/F032/F033
- Discard confirmation with 7-day recovery — APP07-F060.2
- New chat / invite by email — UF-02 email-based connections
- Share meeting into chat (summary-only suggested) — APP07-F032/F033
- NanoBot picker and NanoBot hub (custom name ≤ 50 chars, budget label) — UF-02, APP02-F005
- Bot delegation (link, instructions, recording notice) — APP07-F017.2, APP02-F002
- Share sheet "Require password" row — APP08-F002 (5 wrong attempts lock the link)

## Dropped from the web app (per master decisions, "Later" or platform)
Team Chat R1 core (UF-02) ships as pages 13–14, MindNote (UF-01) as page 15,
Chat Activity as page 16, Multi-meeting Reports (APP12-F001) as page 17,
Infographics (APP13-F002) as page 18, Migration Studio (APP07-F051) as page 19
and Scheduler & booking (APP10-F003) as page 20. Bot Center & delegation
(APP07-F017.2/.4) arrive as page 21 with the R1 bot scope, Redaction Studio
(APP05-F003) as page 22 and Audio Enhancement (APP09-F001) as page 23. Still
out: bots beyond the R1 set (APP02-F002+), team workspaces and channels
(UF-02 later parts).
| 15 | MindNote (wave 4)      | UF-01, UF-01.1, UF-01.2                                                          | Branches from notes, pins, discussion evolution           |
| 16 | Chat Activity (wave 5) | UF-02, X-05, APP01-F052                                                          | Proposals, invitations, unread, latest; jump to thread    |
| 17 | Multi-meeting Reports (wave 6) | APP12-F001                                                              | Multi-select finished meetings, combined report, actions grouped by owner |
| 18 | Infographics (wave 7)  | APP13-F002, APP01-F023                                                           | At-a-glance tiles, talk-time split, timeline, owners; one-pager export    |
| 19 | Migration Studio (wave 8) | APP07-F051                                                                    | Otter/Granola sources, data selection, privacy, preview, resumable import |
| 20 | Scheduler & booking (wave 9) | APP10-F003, APP07-F052, APP02-F002                                         | Booking link, free/busy slots, advanced rules, holds with notice/bot      |
| 21 | Coming up & Bot Center (wave 10) | APP07-F017.2, APP07-F017.4                                              | Upcoming list with clash banner, bot delegation, Bot Center statuses, failure alerts, absence briefing |
| 22 | Redaction Studio (wave 11) | APP05-F003, APP05-F003.1                                                       | 5-stage flow: select, audio range, impact, Face ID authorise, status + privacy-safe audit |
| 23 | Audio Enhancement (wave 12) | APP09-F001, APP08-F002                                                         | Health assessment, 6 modes, before/after kept+labelled, quality report, recap password |
