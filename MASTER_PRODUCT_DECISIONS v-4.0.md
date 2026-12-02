# MASTER PRODUCT DECISIONS - AI Meeting Notes and Transcription App

**Version:** CKPT-008 · **Updated:** 2026-11-29 · **Supersedes:** CKPT-001 to CKPT-007 (all earlier checkpoint files and versions)
**Single source of truth.** This one file is updated in place after every decision session. File name never changes.

## 0. Instructions for AI coding agents (read first)

1. **Precedence:** this file overrides all earlier checkpoints and any recommendation text. If two statements conflict, the more specific sub-requirement wins; if still unclear, STOP and ask.
2. **Build scope:** implement everything marked **R1** (first release). Items marked *Later* or *Later (optional)* must NOT be built for R1, but R1 data models must not block them (GR-01).
3. **Never build:** items marked EXCLUDED. Items marked COVERED, MERGED, DEFERRED or PRICING RESEARCH INPUT are not separate features - their requirements live in the referenced target.
4. **Not approved:** Section 11 'AI recommendations awaiting approval' are NOT requirements. Do not implement them.
5. **Open questions (Section 12):** do not invent answers. When a feature depends on an open question, implement configurable placeholders and raise the question.
6. **Release gates (Section 2):** RG-01 and RG-02 must pass before production release.
7. **IDs are immutable.** Reference feature and sub-requirement IDs in code comments, tests and commits for traceability (e.g., `APP01-F007.6`).
9. **Build order:** follow PART B (Sections 17-20): canonical services, the cross-verification register, then the task cards in Section 20 in execution-wave order. Items marked BLOCK must be resolved before the dependent tasks start.
8. **Fidelity note:** requirement bullets are condensed from the product owner's full specifications. Where a feature is listed in Section 14, the verbatim specification text is authoritative once appended.

## 1. Decision totals

| Source | Features | Must Have (R1) | Should | Could | Excluded | Merged | Covered | Deferred | Research | Pricing input |
|---|---|---|---|---|---|---|---|---|---|---|
| APP01 Spokenly | 79 | 49 | 18 | 1 | 0 | 10 | 0 | 0 | 1 | 0 |
| APP07 Wispr Flow Notetaker | 52 | 27 | 5 | 0 | 1 | 18 | 0 | 0 | 1 | 0 |
| APP02 Genspark AI Meeting Notes | 49 | 17 | 1 | 0 | 1 | 13 | 12 | 2 | 0 | 3 |
| APP03 Otter.ai (novelty scan) | 3 | 0 | 1 | 0 | 2 | 0 | 0 | 0 | 0 | 0 |
| APP04 Fireflies.ai (novelty scan) | 5 | 0 | 2 | 0 | 2 | 0 | 1 | 0 | 0 | 0 |
| APP05 Granola (novelty scan) | 5 | 1 | 1 | 2 | 1 | 0 | 0 | 0 | 0 | 0 |
| APP06 Fathom (novelty scan) | 3 | 1 | 0 | 0 | 1 | 1 | 0 | 0 | 0 | 0 |
| APP08 Fellow (novelty scan) | 2 | 1 | 0 | 0 | 1 | 0 | 0 | 0 | 0 | 0 |
| APP09 Krisp (novelty scan) | 2 | 1 | 0 | 0 | 1 | 0 | 0 | 0 | 0 | 0 |
| APP10 Notta (novelty scan) | 3 | 1 | 0 | 0 | 0 | 1 | 1 | 0 | 0 | 0 |
| APP11 Read AI (novelty scan) | 3 | 0 | 2 | 1 | 0 | 0 | 0 | 0 | 0 | 0 |
| APP12 tl;dv (novelty scan) | 1 | 1 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| APP13 Plaud (novelty scan) | 4 | 2 | 1 | 0 | 1 | 0 | 0 | 0 | 0 | 0 |
| APP14 Omi (novelty scan) | 1 | 0 | 1 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| APP15 HappyScribe (novelty scan) | 2 | 0 | 1 | 0 | 0 | 1 | 0 | 0 | 0 | 0 |
| APP16 meetergo Log (novelty scan) | 3 | 1 | 0 | 2 | 0 | 0 | 0 | 0 | 0 | 0 |
| User-defined feature | 2 | 2 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |

**Total:** 219 decisions (217 researched features + 2 user-defined features). Split features count as Must Have.

## 2. Governance rules and release gates

- **GR-01 · Additive enhancement and non-regression:** Every feature from APP07 onward is an additive enhancement to the approved baseline. Assess compatibility and overlap, reuse existing services, keep the original feature ID for traceability, and flag any conflict for the user's clarification before changing established behaviour.
- **GR-02 · Sub-ID prefix convention:** Every sub-requirement ID carries its app prefix (e.g., APP01-F017.1 vs APP07-F017.1) to avoid collisions.
- **GR-03 · User-defined feature IDs:** Features originated by the product owner use the UF-nn series (e.g., UF-01 MindNote).
- **GR-04 · Decision presentation:** Every ID mentioned to the product owner is explained in plain terms; replies separate 'Decision recorded' and 'New question'.
- **RG-01 · Prompt-injection resistance (APP01-F048):** Release-blocking: the app cannot ship until F048 passes its security acceptance criteria.
- **RG-02 · Biometric legal sign-off (APP07-F012):** Persistent voice profiles, returning-speaker recognition and continuous speaker learning cannot reach production until formal legal and privacy approval (regional biometric laws, consent, retention, data protection, permitted scope). Non-biometric features ship independently. Releasing without approved biometric recognition requires an explicit product-scope decision by the user.

## 3. Confirmed product context (current values)

| ID | Topic | Current decision | Change history |
|---|---|---|---|
| C-01 | App type | Meeting notes and transcription app | - |
| C-02 | Reference app | Spokenly (iOS), by Vadim Akhmerov | - |
| C-03 | Platforms | iPhone, iPad (first-class optimised), Android, full Mac/Windows desktop app, owner web app (import, manage, browser recording), Apple Watch (remote control and bookmarks), plus the read-only recipient web viewer | Original: Cross-platform iOS + Android<br>Amended (APP01-F024): + Mac/Windows companion for call capture<br>Amended (APP01-F059): + watchOS<br>Amended (first-release desktop decision): companion becomes full desktop app (transcribe, notes, library)<br>Amended (APP07-F035): + read-only web viewer for recipients of shared meetings<br>Amended (APP02-F033): owner web app at launch for import and management; browser recording added (APP02-F039)<br>Amended (APP05-F003): iPad becomes a first-class optimised platform across the app |
| C-04 | Meeting settings | In-person and online calls equally | - |
| C-05 | Users | Small teams that share notes | - |
| C-06 | Core output | Most accurate transcript with speaker names; AI summary with decisions, actions and owners, open questions (extended by APP01-F039 item 8: deadlines, risks, dependencies, assumptions) | - |
| C-07 | Processing | User chooses on-device or cloud processing per meeting | - |
| C-08 | Research focus | Complete product experience | - |
| C-09 | Language | English first; architecture multilingual-ready for later | Original: English only<br>Amended (APP01-F032 follow-up): English first, multilingual-ready |
| C-10 | Sharing | Private by default. First release: share individual meetings with specific people (internal or external) by invitation; external invitations governed by personal settings until APP07-F030 organisation policy ships; 'internal' = same email domain. Team workspace sharing (three modes: Private by Default / Auto-share with authorised members / Ask After Each Meeting) ships with APP01-F067 | Original: Shared team workspace; everyone on the team sees meeting notes; edit if permitted<br>Amended (APP01-F067 conflict resolution): private by default; team sharing ships with F067<br>Amended (APP07 Batch 3 scope decision): per-meeting sharing with specific people moved into the first release<br>Extended (APP02-F013): 'Ask After Each Meeting' prompt with 'Add all participants', summary-only preselected, one-tap confirm |
| C-11 | Integrations | First release: Calendar (Google, Outlook) and document export (Notion, Google Docs, Word). Later: OneDrive, SharePoint, Google Drive, Confluence via F042; Jira and task creation via F052 (Could Have) | Added (wave 2): meeting-link creation for Zoom, Google Meet, Teams and a payment provider for paid bookings (APP10-F003, R1); email assistant mailbox/address (APP11-F001, Should); read-only email and cloud-document sources (APP11-F002, Could) | Original: Calendar + docs export; task tools excluded<br>Amended (APP01-F042/F052): later destinations and task tools added for later releases<br>Amended (APP10-F003, APP11-F001, APP11-F002): scheduler integrations, email assistant, read-only sources |
| C-12 | Research delivery | Feature batches in chat (10-15 at a time), one decision at a time | - |

## 4. First release (R1) build scope, by module

Everything below is **R1**. Each line links to its full requirements in Section 9.

### M01 · Recording and Capture (phone, desktop, web, watch, quick start, recovery)

- **APP01-F007** Never losing a recording
  - **APP01-F007.1** Background processing for back-to-back meetings (from APP07-F021) *(sub-requirement of APP01-F007)*
  - **APP01-F007.2** Processing progress and notes-ready alerts (from APP07-F025) *(sub-requirement of APP01-F007)*
  - **APP01-F007.3** Offline recording and intelligent automatic upload (from APP07-F026) *(sub-requirement of APP01-F007)*
  - **APP01-F007.4** Smart crash recovery and session restoration (from APP07-F027) *(sub-requirement of APP01-F007)*
  - **APP01-F007.5** Actionable failure diagnostics (from APP07-F046) *(sub-requirement of APP01-F007)*
  - **APP01-F007.6** Recovery and Continuity Center (from APP02-F041, F042) *(sub-requirement of APP01-F007)*
- **APP01-F024** Online call capture
- **APP01-F055** Start recording without opening the app
  - **APP01-F055.1** Context-preserving recording retry (from APP07-F019) *(sub-requirement of APP01-F055)*
- **APP01-F058** Phone as the computer's microphone
- **APP01-F059** Apple Watch remote control with bookmarks
- **APP01-F061** Sounds and haptics
  - **APP01-F061.1** Audio input check and live sound meter (from APP02-F040) *(sub-requirement of APP01-F061)*
- **APP01-F062** Forgot-to-stop safeguards
- **APP07-F018** Recording on multiple devices
- **APP07-F023** Resume a saved meeting
- **APP02-F039** Recording in the browser
- **APP09-F001** Audio Enhancement and Speech Fidelity (split: R1 core only)
- **APP13-F001** Photo moments during recording
- **APP16-F001** Automatic meeting detection on desktop

### M02 · Transcription Engine and Models

- **APP01-F001** Model catalogue with accuracy and speed ratings
- **APP01-F002** Choosing the model for each session
- **APP01-F006** Live transcription
- **APP01-F008** Re-transcribing with other models (as versions)
- **APP01-F010** English-only model options
- **APP01-F012** Models pre-loaded for a faster start
- **APP01-F020** Multichannel transcription
- **APP01-F021** Edit the transcript

### M03 · Speaker Identification and Recognition

- **APP01-F016** Speaker identification
- **APP01-F017** Rename speakers
  - **APP01-F017.1** Rename scope and propagation (from APP07-F005) *(sub-requirement of APP01-F017)*
  - **APP01-F017.2** Stable speaker IDs; display-label-only renames *(sub-requirement of APP01-F017)*
- **APP01-F018** Local or online speaker engine
- **APP07-F002** Live names from the meeting window (desktop)
- **APP07-F003** Matching speakers to invitees and contacts (split: R1 core only)
  - **APP07-F003.1** Contact matching *(sub-requirement of APP07-F003)*
- **APP07-F004** Never guess speaker names
- **APP07-F006** Split and merge speakers
- **APP07-F008** Speaker names from conversation clues
- **APP07-F009** Assign speakers from the summary
- **APP07-F010** Private contacts stay private
- **APP07-F011** Speaker identity warning
- **APP07-F012** Cross-meeting speaker recognition and continuous learning
- **APP07-F014** Situation-based live vs post-meeting naming

### M04 · Dictionary, Replacements and Text Clean-up

- **APP01-F011** Specialised vocabulary
- **APP01-F026** Custom dictionary (cloud models)
- **APP01-F027** Dictionary limit handling
- **APP01-F028** Word replacements
- **APP01-F029** Several variants per rule
- **APP01-F030** Pattern-based replacements
- **APP01-F031** Replacement timing around the AI step
- **APP01-F033** Ready-made vocabulary templates
- **APP01-F034** On-device text clean-up
- **APP01-F035** Clean-up tone
- **APP01-F036** Smart paragraphs
- **APP01-F038** Smart spacing

### M05 · AI Meeting Notes, Templates and Ask AI

- **APP01-F022** AI meeting notes
- **APP01-F039** Meeting note templates
  - **APP01-F039.1** Template change safety (from APP02-F021) *(sub-requirement of APP01-F039)*
  - **APP01-F039.2** Meeting checklist scorecards (from APP06-F002) *(sub-requirement of APP01-F039)*
- **APP07-F042** Official vs private personal summary
- **APP07-F043** Non-destructive AI notes editing and regeneration
- **APP07-F048** Clickable links with safe-link rule
- **APP02-F015** Notes update automatically when changed elsewhere
- **APP06-F002** AI Scorecards
- **APP12-F001** Multi-meeting and recurring AI reports
- **APP13-F002** Infographics from meetings

### M06 · MindNote (visual meeting intelligence)

- **UF-01** MindNote - visual, audio-linked meeting mind map
  - **UF-01.1** Pins *(sub-requirement of UF-01)*
  - **UF-01.2** Discussion Evolution *(sub-requirement of UF-01)*

### M07 · Meeting Bot, Delegation and Action Center

- **APP01-F052** Unified AI Action and Follow-Up Center (split: R1 core only)
- **APP07-F017** Calendar-linked start (split: R1 core only)
  - **APP07-F017.1** Link recording to its calendar event at start *(sub-requirement of APP07-F017)*
  - **APP07-F017.2** Upcoming meetings list + Bot Meeting Management and AI Delegation *(sub-requirement of APP07-F017)*
  - **APP07-F017.4** Bot failure alerts (from APP02-F010) *(sub-requirement of APP07-F017)*
- **APP02-F002** Auto-join with scope rules and consent
- **APP02-F004** Smart meeting-link detection
- **APP02-F005** Custom bot name
- **APP02-F007** Supported meeting platforms
- **APP02-F008** Bot leaving rules
- **APP02-F009** Credit hold before the bot joins
- **APP02-F012** One bot per meeting, several at once

### M08 · Meeting Library, Titles and Search

- **APP07-F045** Intelligent automatic meeting titles
- **APP07-F047** Intelligent meeting knowledge search
- **APP02-F020** Filter meetings by source

### M09 · Sharing and Recipient Experience

- **APP07-F031** Default link visibility
- **APP07-F032** Privacy-first content visibility and granular sharing
  - **APP07-F032.1** Identity detail by access level (from APP07-F036) *(sub-requirement of APP07-F032)*
- **APP07-F033** Intelligent meeting invitations and recipient management
  - **APP07-F033.1** Access review, revocation and secure link management (from APP07-F034) *(sub-requirement of APP07-F033)*
  - **APP07-F033.2** Mobile meeting share sheet (from APP07-F039) *(sub-requirement of APP07-F033)*
- **APP07-F035** Secure read-only web viewer and in-app access
  - **APP07-F035.1** Recipient notes and revocation behaviour (from APP07-F049) *(sub-requirement of APP07-F035)*
- **APP02-F022** Recipients and the owner's AI chat
- **APP08-F002** Password-protected recaps

### M10 · Import, Export and Data Lifecycle

- **APP01-F014** Import audio and video files
- **APP01-F015** Batch transcription
- **APP01-F023** Unified Meeting Export, Multi-Format Downloads and Copy All
  - **APP01-F023.1** Copy complete meeting as Markdown (from APP07-F037) *(sub-requirement of APP01-F023)*
  - **APP01-F023.2** Copy shortcuts and rich formatting (from APP07-F038) *(sub-requirement of APP01-F023)*
  - **APP01-F023.3** Full account data archive *(sub-requirement of APP01-F023)*
  - **APP01-F023.4** Bookmark digest (from APP10-F002) *(sub-requirement of APP01-F023)*
- **APP01-F025** Meeting recordings always kept
  - **APP01-F025.1** Protected content (from APP01-F065) *(sub-requirement of APP01-F025)*
- **APP01-F060** Discard recording with confirmation and recovery
  - **APP01-F060.1** Short-recording Keep/Discard (from APP07-F020) *(sub-requirement of APP01-F060)*
  - **APP01-F060.2** Intelligent meeting deletion, recovery and data lifecycle (from APP02-F017) *(sub-requirement of APP01-F060)*
- **APP07-F051** Meeting history import and Migration Studio
- **APP02-F024** Export and plan gating
- **APP02-F033** Intelligent large media import

### M11 · Accounts, Plans, Billing, Sync and Admin

- **APP01-F005** Bring your own API keys
- **APP01-F067** Two-layer sync (split: R1 core only)
  - **APP01-F067.1** Personal cloud meeting library *(sub-requirement of APP01-F067)*
- **APP01-F070** Accounts
- **APP01-F071** Plans and pricing
  - **APP01-F071.1** Cross-platform entitlement (from APP01-F073) *(sub-requirement of APP01-F071)*
- **APP07-F022** Recording limits, AI usage estimator, budget-aware generation
- **APP02-F036** Account closure and data deletion

### M12 · Privacy, Security, Consent and Compliance

- **APP01-F004** Local Only Mode
- **APP01-F048** Prompt-injection resistance
- **APP01-F068** API key storage and sync (split: R1 core only)
- **APP07-F016** Consent before recording vs quick-start
- **APP07-F052** Recording notice in calendar invites
- **APP02-F035** AI-training policy
- **APP02-F037** AI provider data retention
- **APP05-F003** Sensitive Content Redaction Studio
  - **APP05-F003.1** AI sensitive-content suggestions *(sub-requirement of APP05-F003)*

### M13 · Integrations and Developer Tools (calendar, destinations, CLI, MCP, deeplinks)

- **APP01-F076** Command-line tool (desktop)
- **APP01-F077** AI agent connection (MCP)
  - **APP01-F077.1** MCP additions and guided connection (from APP07-F050) *(sub-requirement of APP01-F077)*
- **APP01-F078** Deeplinks (split: R1 core only)
- **APP02-F011** Expired calendar detection
- **APP10-F003** Meeting scheduler and booking links

### M14 · Office Diary and Personal Notes

- **APP07-F024** My Thoughts (in new Office Diary module)

### M15 · System Keyboard and Personal Dictation

- **APP01-F053** System-wide keyboard (iPhone)

### M17 · Team Chat and NanoBots

- **UF-02** Team Chat and NanoBot Collaboration Hub (split: R1 core only)

## 5. Later releases (do not build in R1)

| ID | Feature / sub-requirement | Priority | Module |
|---|---|---|---|
| APP01-F003 | Downloadable on-device models | SHOULD HAVE | M02 |
| APP01-F009 | Backup AI model for text processing | SHOULD HAVE | M05 |
| APP01-F013 | Cloud relay without storage | SHOULD HAVE | M12 |
| APP01-F021.1 | Low-confidence word review (from APP15-F002) | SHOULD HAVE | M02 |
| APP01-F037 | Spoken punctuation commands | SHOULD HAVE | M04 |
| APP01-F042 | Automatic output destinations per template | SHOULD HAVE | M13 |
| APP01-F042.1 | Slack and Microsoft Teams destinations (from APP04-F005) | SHOULD HAVE | M13 |
| APP01-F043 | Meeting context for the AI | SHOULD HAVE | M05 |
| APP01-F044 | Advanced template settings | SHOULD HAVE | M05 |
| APP01-F045 | Automatic template selection | SHOULD HAVE | M05 |
| APP01-F051 | AI on a selected section or pasted text | SHOULD HAVE | M05 |
| APP01-F054 | Android dictation button | SHOULD HAVE | M15 |
| APP01-F057 | Start recording with a chosen template | SHOULD HAVE | M01 |
| APP01-F059.1 | Apple Watch recording (from APP02-F044) | SHOULD HAVE | M01 |
| APP01-F063 | Copy to clipboard fallback | SHOULD HAVE | M15 |
| APP01-F064 | History retention for personal dictations | SHOULD HAVE | M15 |
| APP01-F066 | Private usage statistics | COULD HAVE | M11 |
| APP01-F069 | Sync timing | SHOULD HAVE | M11 |
| APP01-F072 | Team seat and membership management | SHOULD HAVE | M11 |
| APP01-F074 | In-app support with safe logs | SHOULD HAVE | M11 |
| APP01-F075 | AI help assistant | SHOULD HAVE | M11 |
| APP01-F079 | Import and export of rules and dictionaries | SHOULD HAVE | M04 |
| APP07-F003.2 | Invitee matching | SHOULD HAVE | M03 |
| APP07-F007 | Manual names survive reprocessing | SHOULD HAVE | M03 |
| APP07-F013 | Editors with permission rename speakers in shared meetings | SHOULD HAVE | M03 |
| APP07-F015 | Admin-controlled feature access | SHOULD HAVE | M11 |
| APP07-F017.3 | Lock Screen widget | SHOULD HAVE | M07 |
| APP07-F024.1 | Smart desktop floating notepad (from APP07-F041) | SHOULD HAVE | M14 |
| APP07-F030 | Organisation sharing policy tiers | SHOULD HAVE | M09 |
| APP07-F044 | Ask AI: meeting assistant and note editing | SHOULD HAVE | M05 |
| APP02-F023 | 'Send email to...' from chat | SHOULD HAVE | M05 |
| APP03-F002 | Live Meeting Copilot | SHOULD HAVE | M05 |
| APP03-F002.1 | Live Summary and Instant Catch-Up (from APP06-F001) | SHOULD HAVE | M05 |
| APP04-F002 | Conversation analytics and topic trackers | SHOULD HAVE | M08 |
| APP04-F002.1 | Discussion Sentiment and Conversation Climate Insights | COULD HAVE | M08 |
| APP04-F004.1 | Skills library | COULD HAVE | M05 |
| APP04-F005 | Slack and Microsoft Teams | SHOULD HAVE | M13 |
| APP05-F001 | Recipes (saved prompt library) | COULD HAVE | M05 |
| APP05-F002 | People and Companies pages | COULD HAVE | M08 |
| APP05-F005 | Recipients can ask AI about shared notes | SHOULD HAVE | M09 |
| APP10-F001.1 | Pair and auto-sync with supported recorders | COULD HAVE | M10 |
| APP11-F001 | Email-based AI assistant | SHOULD HAVE | M13 |
| APP11-F002 | Unified search beyond meetings | COULD HAVE | M08 |
| APP11-F003 | Native in-call add-ons (bot-free capture) | SHOULD HAVE | M01 |
| APP13-F003 | Personal AI memory | SHOULD HAVE | M05 |
| APP14-F001 | Always-on ambient capture | SHOULD HAVE | M01 |
| APP15-F001 | Human-verified transcripts (paid) | SHOULD HAVE | M02 |
| APP16-F002 | Verifiable Local Only (privacy proof) | COULD HAVE | M12 |
| APP16-F003 | Data residency choice | COULD HAVE | M12 |

Also later: the non-R1 parts of SPLIT features (see each feature's details) and UF-01's Should/Could tiers.

## 6. Not built as separate features

| ID | Feature | Status | Where its requirements live |
|---|---|---|---|
| APP01-F019 | Speaker labels from the provider | MERGED | APP01-F018 |
| APP01-F032 | Vocabulary hints for on-device models | RESEARCH FURTHER | - |
| APP01-F040 | AI Instructions | MERGED | APP01-F039 |
| APP01-F041 | Text model per mode | MERGED | APP01-F039 |
| APP01-F046 | Mode picker | MERGED | APP01-F039 |
| APP01-F047 | Ready-made recipes | MERGED | APP01-F039 |
| APP01-F049 | Reprocess with a different mode | MERGED | APP01-F039 |
| APP01-F050 | Original and AI versions side by side | MERGED | APP01-F039 / APP01-F034 |
| APP01-F056 | Live Activity status | MERGED | APP01-F055 |
| APP01-F065 | Recordings kept with history off | MERGED | APP01-F025 (as APP01-F025.1) |
| APP01-F073 | One subscription across platforms | MERGED | APP01-F071 (as APP01-F071.1) |
| APP07-F001 | You / Them labels by audio source | EXCLUDED | - |
| APP07-F005 | Rename scope and propagation | MERGED | APP01-F017 (as APP01-F017.1) |
| APP07-F019 | Context-preserving retry | MERGED | APP01-F055 (as APP01-F055.1) |
| APP07-F020 | Short-recording Keep/Discard | MERGED | APP01-F060 (as APP01-F060.1) |
| APP07-F021 | Background processing for back-to-back meetings | MERGED | APP01-F007 (as APP01-F007.1) |
| APP07-F025 | Processing status and notes-ready alerts | MERGED | APP01-F007 (as APP01-F007.2) |
| APP07-F026 | Offline recording and automatic upload | MERGED | APP01-F007 (as APP01-F007.3) |
| APP07-F027 | Crash-recovery rules | MERGED | APP01-F007 (as APP01-F007.4) |
| APP07-F028 | 'Shared with me' view | MERGED | C-10 Team Sharing System |
| APP07-F029 | Copy All transcript and unified export | MERGED | APP01-F023 (expanded) |
| APP07-F034 | Reviewing and revoking access | MERGED | APP07-F033 (as APP07-F033.1) |
| APP07-F036 | Name privacy for recipients | MERGED | APP07-F032 (as APP07-F032.1) |
| APP07-F037 | Copy whole meeting as Markdown | MERGED | APP01-F023 (as APP01-F023.1) |
| APP07-F038 | Copy shortcuts and rich formatting | MERGED | APP01-F023 (as APP01-F023.2) |
| APP07-F039 | Mobile share sheet | MERGED | APP07-F033 (as APP07-F033.2) |
| APP07-F040 | Compliance-agreement (BAA) restrictions | RESEARCH FURTHER | - |
| APP07-F041 | Floating notepad during calls | MERGED | APP07-F024 (as APP07-F024.1, Should Have) |
| APP07-F046 | Clear upload-failure reasons | MERGED | APP01-F007 (as APP01-F007.5) |
| APP07-F049 | Recipient notes and revocation | MERGED | APP07-F035 (as APP07-F035.1) |
| APP07-F050 | Read-only AI tool access (MCP) | MERGED | APP01-F077 (as APP01-F077.1); F077 upgraded to Must Have |
| APP02-F001 | 'Coming up' list as the bot's control point | MERGED | APP07-F017.2 (list upgraded to Must Have) |
| APP02-F003 | Send the bot to one meeting | MERGED | APP07-F017.2 (Bot Meeting Management and AI Delegation; Paste Meeting Link) |
| APP02-F006 | Record meeting video | EXCLUDED | - |
| APP02-F010 | Bot failure alerts | MERGED | APP07-F017 (as APP07-F017.4) |
| APP02-F013 | Auto-share notes to all attendees | MERGED | C-10 'Ask After Each Meeting' + APP07-F033.2 'Add all participants' |
| APP02-F014 | Live typed notes feed the summary | COVERED (no separate build) | APP07-F042 (official summaries never use My Thoughts) |
| APP02-F016 | Transcript not editable | COVERED (no separate build) | APP01-F021 (transcript editing kept) |
| APP02-F017 | Deletion scope transparency | MERGED | APP01-F060 (as APP01-F060.2) |
| APP02-F018 | Chat answers never overwrite notes | COVERED (no separate build) | APP07-F044 |
| APP02-F019 | Search titles, summaries and transcript | COVERED (no separate build) | APP07-F047 |
| APP02-F021 | Template change safety | MERGED | APP01-F039 (as APP01-F039.1) |
| APP02-F025 | Notes language | DEFERRED (blueprint only) | - |
| APP02-F026 | Organisation admin controls | MERGED | APP07-F015 / APP07-F030 |
| APP02-F027 | Daily audio allowance | PRICING RESEARCH INPUT (not adopted) | APP01-F071 pricing research |
| APP02-F028 | Plan tiers (Free / Go / Plus-Pro-Team-Enterprise) | PRICING RESEARCH INPUT (not adopted) | APP01-F071 pricing research |
| APP02-F029 | Bill after processing, all-or-nothing | PRICING RESEARCH INPUT (not adopted) | APP01-F071 pricing research |
| APP02-F030 | Regeneration counts again | COVERED (no separate build) | APP07-F022 / APP01-F039.1 |
| APP02-F031 | Translation billed separately | DEFERRED (blueprint only) | CF-04 blueprint |
| APP02-F032 | Out of credits keeps audio | COVERED (no separate build) | APP01-F007 / F007.3 / APP07-F022 |
| APP02-F034 | No original audio download | COVERED (no separate build) | APP01-F023 (audio export kept) |
| APP02-F038 | Support contact | COVERED (no separate build) | APP01-F074 + launch support URL |
| APP02-F040 | Audio input check at start | MERGED | APP01-F061 (as APP01-F061.1) |
| APP02-F041 | Interruption, recovery and continuity | MERGED | APP01-F007 (as APP01-F007.6) |
| APP02-F042 | Closing the browser during upload | MERGED | APP01-F007.6 ('Leave page?' warning) |
| APP02-F043 | Retry when generation fails | COVERED (no separate build) | APP01-F007.5 / F007.3 |
| APP02-F044 | Apple Watch records audio itself | MERGED | APP01-F059 (as APP01-F059.1, Should Have) |
| APP02-F045 | Extra import formats | MERGED | APP02-F033 |
| APP02-F046 | Features differ by platform | COVERED (no separate build) | OQ-34 parity matrix |
| APP02-F047 | Typing notes while recording | COVERED (no separate build) | APP07-F024 / APP07-F042 |
| APP02-F048 | All major languages | COVERED (no separate build) | C-09 / CF-04 |
| APP02-F049 | Speakerphone advice | MERGED | APP02-F039 (online-call warning) |
| APP03-F001 | In-meeting voice assistant | EXCLUDED | - |
| APP03-F003 | Public developer API | EXCLUDED | - |
| APP04-F001 | Pre-meeting brief | EXCLUDED | - |
| APP04-F003 | Soundbites (shareable audio clips) | EXCLUDED | - |
| APP04-F004 | AI Skills (automatic mini-apps) | COVERED (no separate build) | APP01-F039 templates |
| APP05-F004 | Phone-call capture | EXCLUDED | - |
| APP06-F001 | Live running summary | MERGED | APP03-F002 (as APP03-F002.1) |
| APP06-F003 | CRM sync | EXCLUDED | - |
| APP08-F001 | Meeting cost calculator | EXCLUDED | - |
| APP09-F002 | Listener-side accent clarity | EXCLUDED | - |
| APP10-F001 | Dedicated hardware recorder support | COVERED (no separate build) | APP01-F014 / APP02-F033 (file import) |
| APP10-F002 | Bookmark digest in exports | MERGED | APP01-F023 (as APP01-F023.4) |
| APP13-F004 | Own branded hardware device | EXCLUDED | - |
| APP15-F002 | Low-confidence word review | MERGED | APP01-F021 (as APP01-F021.1, Should Have) |

## 7. Platforms

- **R1 clients:** iPhone app, iPad app (first-class optimised), Android app, Mac/Windows desktop app (full), owner web app, Apple Watch app (remote control and bookmarks), read-only recipient web viewer.
- **Later:** Apple Watch recording (APP01-F059.1); Wear OS equivalent (OQ-30).
- **Parity:** which R1 features exist on each client is open question OQ-34 - agents must not assume full parity.

## 8. New capabilities introduced during research

- Bookmarks - recording markers (APP01-F059)
- Office Diary module with My Thoughts (APP07-F024) and floating notepad (APP07-F024.1)
- Action-owner reassignment workflow (APP01-F039 / APP01-F017.2)
- Personal reminders (APP07-F024)
- Read-only web viewer for shared meetings (APP07-F035)
- Private Personal Summary (APP07-F042)
- Topic History Timeline and Saved passages (APP07-F047)
- Migration Studio (APP07-F051)
- Bot Meeting Management and AI Delegation: My Absence Briefing, Questions for Me (APP07-F017.2)
- Unified AI Action and Follow-Up Center (APP01-F052 core)
- Shared AI drafting service (launch)
- Regulated-account architecture hook (APP07-F040)
- MindNote with Pins and Discussion Evolution (UF-01)
- Owner web app with browser recording (C-03, APP02-F039)
- Personal cloud meeting library (APP01-F067.1)
- Encrypted server-side key vault for web BYOK (APP01-F068)
- Recovery and Continuity Center (APP01-F007.6)
- Intelligent large media import (APP02-F033)
- Full account data archive (APP01-F023.3)
- 'Where your data goes' provider transparency page (APP02-F037)
- AI-training opt-in policy (APP02-F035)
- Live Meeting Copilot with Live Summary and Catch-Up (APP03-F002, Should)
- Team Chat and NanoBot Collaboration Hub (UF-02)
- Sensitive Content Redaction Studio with AI suggestions (APP05-F003)
- Meeting checklist scorecards (APP01-F039.2)
- Password-protected links (APP08-F002)
- Audio Enhancement Studio (APP09-F001)
- Meeting scheduler with advanced booking (APP10-F003)
- Multi-meeting and recurring AI reports (APP12-F001)
- Email-based AI assistant (APP11-F001, Should)
- Native in-call add-ons as capture route (APP11-F003, Should)
- Photo moments (APP13-F001)
- Meeting infographics (APP13-F002)
- Automatic meeting detection on desktop (APP16-F001)

## 9. Full decision register (every decision, with finalised requirements)

### 9.1 APP01 Spokenly

#### APP01-F001 · Model catalogue with accuracy and speed ratings
- **Decision:** MUST HAVE
- **Release:** R1 - first release
- **Module:** M02 · Transcription Engine and Models
- **Source:** APP01 Spokenly
- *Note:* Pending AI recommendation: plain labels such as 'Most accurate - Cloud' based on own meeting-audio benchmarks

#### APP01-F002 · Choosing the model for each session
- **Decision:** MUST HAVE
- **Release:** R1 - first release
- **Module:** M02 · Transcription Engine and Models
- **Source:** APP01 Spokenly
- **Finalised requirements:**
  - Direct match for C-07: on-device or cloud choice per meeting

#### APP01-F003 · Downloadable on-device models
- **Decision:** SHOULD HAVE
- **Release:** Later release
- **Module:** M02 · Transcription Engine and Models
- **Source:** APP01 Spokenly
- **Finalised requirements:**
  - First release bundles ONE on-device speech model that runs on iOS and Android (Parakeet V2 leading candidate, see OQ-01)

#### APP01-F004 · Local Only Mode
- **Decision:** MUST HAVE (customised)
- **Release:** R1 - first release
- **Module:** M12 · Privacy, Security, Consent and Compliance
- **Source:** APP01 Spokenly
- **Finalised requirements:**
  - Lives in Settings with an expandable list of capabilities it covers (transcription, meeting notes, live transcription, slides generation, etc.)
  - Settings are defaults; users can override per meeting; no admin lock
  - Requires an on-device AI model for summaries when meeting notes are set to local (OQ-02)

#### APP01-F005 · Bring your own API keys
- **Decision:** MUST HAVE
- **Release:** R1 - first release
- **Module:** M11 · Accounts, Plans, Billing, Sync and Admin
- **Source:** APP01 Spokenly
- **Finalised requirements:**
  - Each user adds their own keys

#### APP01-F006 · Live transcription
- **Decision:** MUST HAVE
- **Release:** R1 - first release
- **Module:** M02 · Transcription Engine and Models
- **Source:** APP01 Spokenly
- **Finalised requirements:**
  - Live transcript with speaker identification
  - Live transcript kept as its own version; users can transcribe recorded audio with one or more cloud models (each a version)
  - Acceptance basis: APP07-F014 situation matrix

#### APP01-F007 · Never losing a recording
- **Decision:** MUST HAVE
- **Release:** R1 - first release
- **Module:** M01 · Recording and Capture (phone, desktop, web, watch, quick start, recovery)
- **Source:** APP01 Spokenly
- **Finalised requirements:**
  - Continuous save; survives processing failure and crashes; retry from history
- **Sub-requirement APP01-F007.1 · Background processing for back-to-back meetings (from APP07-F021)** - MUST HAVE (R1)
  - New recordings start while earlier meetings process; active recording has priority
  - Each meeting keeps its own audio, transcript, speakers, templates, dictionary preferences, destinations; never combined
  - Statuses: Pending, Transcribing, Generating Notes, Completed, Paused, Failed; central Processing Activity view
  - Prioritise, pause, resume, retry processing; resumes after reopen; respects consent, biometric, budget and sharing settings; never publishes without authorisation
- **Sub-requirement APP01-F007.2 · Processing progress and notes-ready alerts (from APP07-F025)** - MUST HAVE (R1)
  - Progress bar, completion %, estimated time remaining; per meeting and per stage where reliable
  - Honest states: Calculating Estimate, Waiting to Start, Estimate Unavailable; no countdown when paused, awaiting credit approval or interrupted
  - 100% only when genuinely complete; Transcript Ready vs AI Notes Ready distinguished
  - Adds states Saved locally and Waiting for connection; shares view with APP07-F022 estimator (no duplicate screens)
- **Sub-requirement APP01-F007.3 · Offline recording and intelligent automatic upload (from APP07-F026)** - MUST HAVE (R1)
  - Records offline; local audio kept until upload confirmed
  - Upload preferences: Wi-Fi Only (recommended), Wi-Fi and Mobile Data, Manual Upload Only; large-file, metered, roaming controls
  - Statuses: Saved Offline, Waiting for Connection, Queued, Uploading, Uploaded, Paused, Upload Failed
  - First release: F007.3 governs uploads for cloud PROCESSING; F067 sync permissions add on later
  - Uploading never shares with others; F022 budget checks apply
- **Sub-requirement APP01-F007.4 · Smart crash recovery and session restoration (from APP07-F027)** - MUST HAVE (R1)
  - Recoverable audio kept; recovery notice on reopen; restore/review/save/discard per F060
  - Microphone never silently reactivated without authorisation and consent
  - Completed processing not repeated; duplicate cloud charges avoided; budgets apply
  - Statuses: Recovery Available, Recovering, Recovered, Recovery Incomplete, Recovery Unavailable
  - No 5-minute auto-processing window (budget check governs)
- **Sub-requirement APP01-F007.5 · Actionable failure diagnostics (from APP07-F046)** - MUST HAVE (R1)
  - Specific reasons with guidance: offline, blocked network (VPN/proxy/firewall), slow connection, recoverable generation failure
  - Automatic retries at increasing intervals; Retry reuses the existing upload (no duplicates)
  - Final 'too short / no meaningful audio' states with no Retry button
- **Sub-requirement APP01-F007.6 · Recovery and Continuity Center (from APP02-F041, F042)** - MUST HAVE (R1)
  - Section inside the Meeting Processing Center; user's two workflow diagrams are the functional reference
  - Statuses: Automatically Recovering, Waiting for Connection, Needs Your Approval, Paused, Failed, Completed, Recovery Unavailable
  - Short interruptions: auto-resume only in the same authorised session with valid consent and available microphone; switchable; conservative user-adjustable threshold (OQ-51); gaps marked; manual Pause/Stop never overridden
  - Long interruptions: ask to continue, save or end; never shown as continuous
  - Crash/force-close/reboot/power loss: recovered audio offered; microphone NEVER reactivated automatically; battery/storage warnings
  - Microphone failure distinguished from silence; alternative microphone selection
  - Resumable uploads from verified progress; Uploaded vs Verified; network preferences respected; reselect lost source files
  - Web: 'Leave page?' warning during upload or browser recording (APP02-F042)
  - Processing: completed sections/notes/MindNote nodes kept; edited notes never replaced by recovered drafts; retries never promised free
  - No duplicate bots or sessions on reconnect; deleted content never restored from stale queues

#### APP01-F008 · Re-transcribing with other models (as versions)
- **Decision:** MUST HAVE
- **Release:** R1 - first release
- **Module:** M02 · Transcription Engine and Models
- **Source:** APP01 Spokenly

#### APP01-F009 · Backup AI model for text processing
- **Decision:** SHOULD HAVE
- **Release:** Later release
- **Module:** M05 · AI Meeting Notes, Templates and Ask AI
- **Source:** APP01 Spokenly
- *Note:* Pending AI recommendation: backup only at the same privacy level; ask before sending on-device meetings to cloud

#### APP01-F010 · English-only model options
- **Decision:** MUST HAVE
- **Release:** R1 - first release
- **Module:** M02 · Transcription Engine and Models
- **Source:** APP01 Spokenly
- *Note:* Store language on each meeting record so languages can be added later (C-09)

#### APP01-F011 · Specialised vocabulary
- **Decision:** MUST HAVE (customised)
- **Release:** R1 - first release
- **Module:** M04 · Dictionary, Replacements and Text Clean-up
- **Source:** APP01 Spokenly
- **Finalised requirements:**
  - Settings > Dictionary with vocabulary categories, each with a toggle
  - AI/ML learning from transcripts refines recorded and live transcription
  - First release: personal learning; becomes team-wide when team sharing ships with F067
  - Team phase: Local Only meetings share learned words only, never transcripts
- *History:* Original learning scope: whole team workspace learns together (now the eventual target)

#### APP01-F012 · Models pre-loaded for a faster start
- **Decision:** MUST HAVE
- **Release:** R1 - first release
- **Module:** M02 · Transcription Engine and Models
- **Source:** APP01 Spokenly

#### APP01-F013 · Cloud relay without storage
- **Decision:** SHOULD HAVE
- **Release:** Later release
- **Module:** M12 · Privacy, Security, Consent and Compliance
- **Source:** APP01 Spokenly
- **Finalised requirements:**
  - A temporary server-audio retention policy must be defined for launch (OQ-36)
- *Note:* Provider-side principle set by APP02-F037 (zero/minimal retention, no-training providers for Pro); own-server window remains OQ-36

#### APP01-F014 · Import audio and video files
- **Decision:** MUST HAVE
- **Release:** R1 - first release
- **Module:** M10 · Import, Export and Data Lifecycle
- **Source:** APP01 Spokenly
- **Finalised requirements:**
  - iOS and Android

#### APP01-F015 · Batch transcription
- **Decision:** MUST HAVE
- **Release:** R1 - first release
- **Module:** M10 · Import, Export and Data Lifecycle
- **Source:** APP01 Spokenly

#### APP01-F016 · Speaker identification
- **Decision:** MUST HAVE
- **Release:** R1 - first release
- **Module:** M03 · Speaker Identification and Recognition
- **Source:** APP01 Spokenly
- *Note:* Pending AI recommendation: speaker count from calendar attendee count

#### APP01-F017 · Rename speakers
- **Decision:** MUST HAVE
- **Release:** R1 - first release
- **Module:** M03 · Speaker Identification and Recognition
- **Source:** APP01 Spokenly
- **Sub-requirement APP01-F017.1 · Rename scope and propagation (from APP07-F005)** - MUST HAVE (R1)
  - Scope choice: this line only, or everywhere
  - Renames update transcript, notes and action-owner display instantly while respecting user edits
- **Sub-requirement APP01-F017.2 · Stable speaker IDs; display-label-only renames** - MUST HAVE (R1)
  - Each speaker and action owner has a stable internal ID; renaming changes display labels only
  - Renaming never reassigns actions or changes responsibilities, deadlines, decisions or facts
  - Real ownership changes only via a separate, user-authorised reassignment workflow (new requirement under APP01-F039)
  - Correction history and audit records
- *Note:* Pending AI recommendation: name picker from calendar attendees and team members

#### APP01-F018 · Local or online speaker engine
- **Decision:** MUST HAVE
- **Release:** R1 - first release
- **Module:** M03 · Speaker Identification and Recognition
- **Source:** APP01 Spokenly
- **Finalised requirements:**
  - Both on-device and online speaker engines in the first release
  - Online engine uses provider-native speaker labels where available (merged APP01-F019)

#### APP01-F019 · Speaker labels from the provider
- **Decision:** MERGED
- **Release:** Built as part of target
- **Module:** M03 · Speaker Identification and Recognition
- **Source:** APP01 Spokenly
- **Lives in / covered by:** APP01-F018

#### APP01-F020 · Multichannel transcription
- **Decision:** MUST HAVE (customised)
- **Release:** R1 - first release
- **Module:** M02 · Transcription Engine and Models
- **Source:** APP01 Spokenly
- **Finalised requirements:**
  - Transcribe each channel independently, preserving timestamps and channel identifiers
  - Merge results into one chronological transcript
  - Speaker identification within a channel when it holds several voices

#### APP01-F021 · Edit the transcript
- **Decision:** MUST HAVE
- **Release:** R1 - first release
- **Module:** M02 · Transcription Engine and Models
- **Source:** APP01 Spokenly
- **Sub-requirement APP01-F021.1 · Low-confidence word review (from APP15-F002)** - SHOULD HAVE (Later)
  - Uncertain words softly highlighted; guided 'Review uncertain words' pass with audio playback
  - Corrections tracked (APP01-F021) and fed to vocabulary learning (APP01-F011)
- *Note:* Pending AI recommendation: edit permission, edits saved as tracked copy, corrections feed learning

#### APP01-F022 · AI meeting notes
- **Decision:** MUST HAVE (customised)
- **Release:** R1 - first release
- **Module:** M05 · AI Meeting Notes, Templates and Ask AI
- **Source:** APP01 Spokenly
- **Finalised requirements:**
  - Global default with per-meeting override
  - Automatic generation after transcription, or manual
  - Regeneration; customisable templates; editable output; processing status; transcript kept separately
  - Budget-aware automatic generation (APP07-F022): auto within approved budget; pause for review above it

#### APP01-F023 · Unified Meeting Export, Multi-Format Downloads and Copy All
- **Decision:** MUST HAVE (customised)
- **Release:** R1 - first release
- **Module:** M10 · Import, Export and Data Lifecycle
- **Source:** APP01 Spokenly
- **Finalised requirements:**
  - Audio: MP3, WAV, M4A, FLAC, plus original without conversion
  - Transcript: PDF, DOCX, TXT, Markdown, CSV, JSON (speakers, timestamps, channels), SRT, VTT; original or corrected; options for names/timestamps; sections
  - Excel (XLSX) retained under non-regression: A timestamp, B speaker, C words, D actions taken, further columns open (OQ-15)
  - Summary and detailed notes: PDF, DOCX, TXT, Markdown, HTML; template structure preserved
  - Complete package as ZIP with customisable file naming; previews; saved preferences
  - Copy All quick action (from APP07-F029); no '(You)' labels by default
  - My Thoughts never included automatically; APP07-F010 contact-name prompt applies at export time
  - Export is FREE on every plan (APP02-F024); Google Docs export uses the narrow 'only files this app creates' permission
- **Sub-requirement APP01-F023.1 · Copy complete meeting as Markdown (from APP07-F037)** - MUST HAVE (R1)
  - Title, info, eligible user notes, summary, detailed notes, transcript in a consistent headed order; choose parts
  - 'Include My Thoughts' option for the owner only, OFF by default for every copy, with privacy reminder; never for recipients
  - No '(You)' labels by default; [live]/pause markers pending recommendation
- **Sub-requirement APP01-F023.2 · Copy shortcuts and rich formatting (from APP07-F038)** - MUST HAVE (R1)
  - Cmd/Ctrl+C copies the active tab when nothing is selected; rich formatting where supported, plain text elsewhere; touch-and-hold selection
- **Sub-requirement APP01-F023.3 · Full account data archive** - MUST HAVE (R1)
  - ZIP with START-HERE.html, Archive-Manifest.json, Export-Report.pdf and folders 01-13 (account, recordings, transcripts, notes, MindNotes, Office Diary, Action Center, AI chats, dictionary/templates, bot and calendar, sharing, usage/billing, consent/privacy)
  - Owner's own content only; Local Only meetings added only when built on that device
  - Folder 06 (My Thoughts, Personal Summaries) included BY DEFAULT - scoped exception for the owner's own archive
  - Voice profiles listed with consent records only; no voice fingerprints exported
  - Offered before account deletion (APP02-F036) and available any time
- **Sub-requirement APP01-F023.4 · Bookmark digest (from APP10-F002)** - MUST HAVE (R1)
  - Optional opening 'Key moments' section in Word, PDF and Markdown exports (and APP01-F023.1 copies) built only from Bookmarks
  - Timestamps, labels, short excerpts; off by default for exports shared with others

#### APP01-F024 · Online call capture
- **Decision:** MUST HAVE (customised)
- **Release:** R1 - first release
- **Module:** M01 · Recording and Capture (phone, desktop, web, watch, quick start, recovery)
- **Source:** APP01 Spokenly
- **Finalised requirements:**
  - All four methods in the first release: speaker capture, meeting bot, desktop app, import afterwards
- *Note:* Fifth capture route: official in-call add-ons (APP11-F003, Should Have) with fallback to bot/desktop

#### APP01-F025 · Meeting recordings always kept
- **Decision:** MUST HAVE
- **Release:** R1 - first release
- **Module:** M10 · Import, Export and Data Lifecycle
- **Source:** APP01 Spokenly
- **Sub-requirement APP01-F025.1 · Protected content (from APP01-F065)** - MUST HAVE (R1)
  - Meeting recordings from every capture method, imported files, and their transcripts and notes are exempt from personal history settings
  - Only personal dictations follow F064 retention

#### APP01-F026 · Custom dictionary (cloud models)
- **Decision:** MUST HAVE
- **Release:** R1 - first release
- **Module:** M04 · Dictionary, Replacements and Text Clean-up
- **Source:** APP01 Spokenly
- **Finalised requirements:**
  - Fed by F011 categories and learned words

#### APP01-F027 · Dictionary limit handling
- **Decision:** MUST HAVE (customised)
- **Release:** R1 - first release
- **Module:** M04 · Dictionary, Replacements and Text Clean-up
- **Source:** APP01 Spokenly
- **Finalised requirements:**
  - Never drop terms silently; rank terms for live mode (attendee names first, then most-used)
  - Indicator when terms didn't fit; full list for the post-meeting cloud pass

#### APP01-F028 · Word replacements
- **Decision:** MUST HAVE
- **Release:** R1 - first release
- **Module:** M04 · Dictionary, Replacements and Text Clean-up
- **Source:** APP01 Spokenly
- **Finalised requirements:**
  - Personal rules only

#### APP01-F029 · Several variants per rule
- **Decision:** MUST HAVE
- **Release:** R1 - first release
- **Module:** M04 · Dictionary, Replacements and Text Clean-up
- **Source:** APP01 Spokenly

#### APP01-F030 · Pattern-based replacements
- **Decision:** MUST HAVE (customised)
- **Release:** R1 - first release
- **Module:** M04 · Dictionary, Replacements and Text Clean-up
- **Source:** APP01 Spokenly
- **Finalised requirements:**
  - Advanced feature inside Custom Dictionary; Simple Mode and Advanced Regex Mode
  - Dynamic replacements, case sensitivity, whole-word matching, rule priorities, conflict detection
  - Live preview, undo, pattern validation, safe execution limits, per-rule on/off; originals preserved

#### APP01-F031 · Replacement timing around the AI step
- **Decision:** MUST HAVE (customised)
- **Release:** R1 - first release
- **Module:** M04 · Dictionary, Replacements and Text Clean-up
- **Source:** APP01 Spokenly
- **Finalised requirements:**
  - Default: after transcription, before AI processing
  - Optional after-AI stage with preview and undo; each stage on/off independently
  - Correction history; reprocessing and note regeneration when rules change
  - Replacements must not change factual meaning (testable definition: OQ-19)

#### APP01-F032 · Vocabulary hints for on-device models
- **Decision:** RESEARCH FURTHER
- **Release:** Not scheduled - research first
- **Module:** M04 · Dictionary, Replacements and Text Clean-up
- **Source:** APP01 Spokenly
- **Finalised requirements:**
  - Evaluate on-device models supporting hints, custom terms, prompts or boosting
  - Not a mandatory model criterion until validated; fallback: post-transcription corrections before AI
  - Comparative testing becomes an early build task; recommend best model with limitations

#### APP01-F033 · Ready-made vocabulary templates
- **Decision:** MUST HAVE (customised)
- **Release:** R1 - first release
- **Module:** M04 · Dictionary, Replacements and Text Clean-up
- **Source:** APP01 Spokenly
- **Finalised requirements:**
  - Built-in vocabulary categories with toggles; users can add their own
  - About 15 industry categories in the first release (Insurance, IT, Financial Services, Legal, Medical named; full list pending confirmation)

#### APP01-F034 · On-device text clean-up
- **Decision:** MUST HAVE (customised)
- **Release:** R1 - first release
- **Module:** M04 · Dictionary, Replacements and Text Clean-up
- **Source:** APP01 Spokenly
- **Finalised requirements:**
  - Modes: Verbatim, Standard, Professional; reuses the F004 on-device summary model
  - Filler removal, punctuation, capitals, grammar, restructuring, paragraphing, terminology
  - Global default with per-meeting override; originals, versions, before/after comparison, undo, editing, regeneration
  - Never fabricates or silently alters intent, terms, figures, dates, commitments, decisions
  - If on-device capability is insufficient, say so; never silently fall back to cloud
- *Note:* Pending AI recommendation: automatic meaning-preservation check (entities before/after)

#### APP01-F035 · Clean-up tone
- **Decision:** MUST HAVE
- **Release:** R1 - first release
- **Module:** M04 · Dictionary, Replacements and Text Clean-up
- **Source:** APP01 Spokenly
- **Finalised requirements:**
  - Separate setting alongside F034 modes (interaction: OQ-22)

#### APP01-F036 · Smart paragraphs
- **Decision:** MUST HAVE (customised)
- **Release:** R1 - first release
- **Module:** M04 · Dictionary, Replacements and Text Clean-up
- **Source:** APP01 Spokenly
- **Finalised requirements:**
  - New paragraph at each speaker change; within monologues about 45 words or 4 sentences; shared rule with F034

#### APP01-F037 · Spoken punctuation commands
- **Decision:** SHOULD HAVE
- **Release:** Later release
- **Module:** M04 · Dictionary, Replacements and Text Clean-up
- **Source:** APP01 Spokenly
- *Note:* Pending AI recommendation: off by default for meeting transcripts

#### APP01-F038 · Smart spacing
- **Decision:** MUST HAVE
- **Release:** R1 - first release
- **Module:** M04 · Dictionary, Replacements and Text Clean-up
- **Source:** APP01 Spokenly
- **Finalised requirements:**
  - Dependency CF-02 now fulfilled by APP07-F024 (dictation into My Thoughts)

#### APP01-F039 · Meeting note templates
- **Decision:** MUST HAVE (customised)
- **Release:** R1 - first release
- **Module:** M05 · AI Meeting Notes, Templates and Ask AI
- **Source:** APP01 Spokenly
- **Finalised requirements:**
  - Fully customisable template management, not fixed modes; each template bundles AI instructions, sections, models, clean-up mode, tone, Local Only defaults
  - Built-in templates: Executive Summary, Detailed Meeting Minutes, Action Items, Business Requirements, Technical Discussions, Client Meeting Notes, Decision Logs, Custom
  - Create, edit, duplicate, rename, organise, enable, disable, delete
  - Per template: sections, custom prompts, level of detail, writing style, output format, structured extraction
  - Global default with per-meeting override; preview before generation
  - Several note formats from one transcript without re-transcription
  - Regeneration, manual editing, template versioning, export
  - Extract decisions, actions, owners, deadlines, risks, dependencies, assumptions, unanswered questions; mark anything not established
  - Link notes to transcript segments via timestamps
  - Transcript preserved; no fabrication; user control
  - New: separate, user-authorised action-owner reassignment workflow (from APP01-F017.2)
- **Sub-requirement APP01-F039.1 · Template change safety (from APP02-F021)** - MUST HAVE (R1)
  - In-progress generation keeps the template version it started with; new default applies to new meetings only
  - Editing or deleting a template never affects past notes; switching template shows cost estimate and creates a new version
- **Sub-requirement APP01-F039.2 · Meeting checklist scorecards (from APP06-F002)** - MUST HAVE (R1)
  - Template section type grading meeting coverage (e.g., 6 of 8 workshop items covered), evidence-linked; gaps can feed the Action Center
  - NO person performance scoring (APP04-F002.1 and APP03-F002 rules remain in force)

#### APP01-F040 · AI Instructions
- **Decision:** MERGED
- **Release:** Built as part of target
- **Module:** M05 · AI Meeting Notes, Templates and Ask AI
- **Source:** APP01 Spokenly
- **Lives in / covered by:** APP01-F039

#### APP01-F041 · Text model per mode
- **Decision:** MERGED
- **Release:** Built as part of target
- **Module:** M05 · AI Meeting Notes, Templates and Ask AI
- **Source:** APP01 Spokenly
- **Lives in / covered by:** APP01-F039

#### APP01-F042 · Automatic output destinations per template
- **Decision:** SHOULD HAVE (customised)
- **Release:** Later release
- **Module:** M13 · Integrations and Developer Tools (calendar, destinations, CLI, MCP, deeplinks)
- **Source:** APP01 Spokenly
- **Finalised requirements:**
  - Notes always saved to the in-app library
  - One or more destinations per template: local folders, OneDrive, SharePoint, Google Drive, Notion, Confluence, more later
  - Template rules, global defaults, per-meeting overrides, folder structures, naming conventions, formats
  - Automatic save, manual export, scheduled delivery, approval-based publishing
  - Settings screen to configure, test, enable, disable; status, retries, duplicate prevention, logs
  - Never overwrite outside versioning rules; explicit authorisation for publishing, sharing or creating tasks unless deliberately pre-authorised
  - Failed integrations never block in-app notes; modular architecture
- **Sub-requirement APP01-F042.1 · Slack and Microsoft Teams destinations (from APP04-F005)** - SHOULD HAVE (Later)
  - Private DMs and approved summary delivery; exact content and destination reviewed first unless deliberately pre-authorised
  - Kept separate from native Team Chat (UF-02); no mirroring of native chats or private AI content

#### APP01-F043 · Meeting context for the AI
- **Decision:** SHOULD HAVE (customised)
- **Release:** Later release
- **Module:** M05 · AI Meeting Notes, Templates and Ask AI
- **Source:** APP01 Spokenly
- **Finalised requirements:**
  - Calendar title/agenda, attendee list, previous meetings in the series, team dictionary
  - Users can see and switch off each kind of context; context treated as data (F048); follows Local Only

#### APP01-F044 · Advanced template settings
- **Decision:** SHOULD HAVE (customised)
- **Release:** Later release
- **Module:** M05 · AI Meeting Notes, Templates and Ask AI
- **Source:** APP01 Spokenly
- **Finalised requirements:**
  - Collapsed Advanced section: system prompt, temperature, reasoning effort
  - Custom system prompt adds to built-in rules but never replaces them

#### APP01-F045 · Automatic template selection
- **Decision:** SHOULD HAVE (customised)
- **Release:** Later release
- **Module:** M05 · AI Meeting Notes, Templates and Ask AI
- **Source:** APP01 Spokenly
- **Finalised requirements:**
  - Hybrid selector from title, agenda, transcript, meeting type, keywords, preferences
  - User rules override AI; confidence scoring; offer options when unsure
  - Modes: Automatic, AI-suggested with confirmation (default), Manual
  - Learning only from explicitly approved preferences; explanations and history; never triggers publishing

#### APP01-F046 · Mode picker
- **Decision:** MERGED
- **Release:** Built as part of target
- **Module:** M05 · AI Meeting Notes, Templates and Ask AI
- **Source:** APP01 Spokenly
- **Lives in / covered by:** APP01-F039

#### APP01-F047 · Ready-made recipes
- **Decision:** MERGED
- **Release:** Built as part of target
- **Module:** M05 · AI Meeting Notes, Templates and Ask AI
- **Source:** APP01 Spokenly
- **Lives in / covered by:** APP01-F039

#### APP01-F048 · Prompt-injection resistance
- **Decision:** MUST HAVE
- **Release:** R1 - first release
- **Module:** M12 · Privacy, Security, Consent and Compliance
- **Source:** APP01 Spokenly
- **Finalised requirements:**
  - Release-blocking (RG-01); defence in depth against direct and indirect injection
  - All meeting/external content untrusted; enforcement outside the AI model
  - Input screening, suspicious-instruction detection, output validation, least privilege, server-side authorisation
  - Meeting content can never trigger emails, sharing, uploads, deletion, integrations, credential disclosure or security changes
  - Suspicious statements kept in transcript when relevant; never executed
  - Regression tests for spoken, document, impersonation, multilingual, hidden-content, tool-request and leakage attacks plus false-positive measurement
  - Never claims complete immunity

#### APP01-F049 · Reprocess with a different mode
- **Decision:** MERGED
- **Release:** Built as part of target
- **Module:** M05 · AI Meeting Notes, Templates and Ask AI
- **Source:** APP01 Spokenly
- **Lives in / covered by:** APP01-F039

#### APP01-F050 · Original and AI versions side by side
- **Decision:** MERGED
- **Release:** Built as part of target
- **Module:** M05 · AI Meeting Notes, Templates and Ask AI
- **Source:** APP01 Spokenly
- **Lives in / covered by:** APP01-F039 / APP01-F034

#### APP01-F051 · AI on a selected section or pasted text
- **Decision:** SHOULD HAVE (customised)
- **Release:** Later release
- **Module:** M05 · AI Meeting Notes, Templates and Ask AI
- **Source:** APP01 Spokenly
- **Finalised requirements:**
  - Run AI on a selected part of notes or transcript, or on pasted text (e.g., turn actions into a client email)
  - F048 protections apply
- *Note:* A shared AI drafting service ships at launch (used by APP01-F052); F051 screens reuse it when they ship

#### APP01-F052 · Unified AI Action and Follow-Up Center
- **Decision:** SPLIT (customised)
- **Release:** R1 core + later parts (see details)
- **Module:** M07 · Meeting Bot, Delegation and Action Center
- **Source:** APP01 Spokenly
- **Finalised requirements:**
  - Core action management: MUST HAVE (first release); advanced external execution (email sending, Jira, scheduling, other apps): COULD HAVE
  - One centre for personally attended, bot-attended and imported meetings; replaces any separate bot dashboard
  - My Attention Required: questions to me, clarifications, approvals, actions; mentions never become accepted commitments
  - Categories: Questions for Me, Clarifications Required, Pending Decisions, Approval Requests, Assigned Actions, Suggested Follow-Ups, Draft Responses
  - Statuses: Needs Review, Pending Response, Draft Prepared, Answered, Completed, Dismissed, Awaiting Clarification
  - Evidence links (meeting, excerpt, speaker, timestamp, audio); filters by meeting, client, project, source, priority, due date, status
  - AI drafting via the shared drafting service; always editable, never sent automatically; owners/decisions protected (APP01-F017.2)
  - Personal Follow-Up Briefing; AI prioritisation labelled separately from stated urgency
- *History:* Original: Could Have (agentic actions). Upgraded: core Must Have after APP02-F003 overlap resolution

#### APP01-F053 · System-wide keyboard (iPhone)
- **Decision:** MUST HAVE
- **Release:** R1 - first release
- **Module:** M15 · System Keyboard and Personal Dictation
- **Source:** APP01 Spokenly

#### APP01-F054 · Android dictation button
- **Decision:** SHOULD HAVE
- **Release:** Later release
- **Module:** M15 · System Keyboard and Personal Dictation
- **Source:** APP01 Spokenly

#### APP01-F055 · Start recording without opening the app
- **Decision:** MUST HAVE (customised)
- **Release:** R1 - first release
- **Module:** M01 · Recording and Capture (phone, desktop, web, watch, quick start, recovery)
- **Source:** APP01 Spokenly
- **Finalised requirements:**
  - Action Button, Back Tap, AssistiveTouch, Shortcuts via supported App Intents; guided onboarding
  - Explicit start, visible indicator, elapsed time, pause/resume/stop
  - Live Activity status on Lock Screen and Dynamic Island (merged APP01-F056)
  - Handles calls, mic conflicts, storage, permission changes, termination; never assumes call-audio capture
  - Consent rule per APP07-F016; Android equivalent optional (priority: OQ-29)
- **Sub-requirement APP01-F055.1 · Context-preserving recording retry (from APP07-F019)** - MUST HAVE (R1)
  - Keeps template, mode, workspace, preferences and configuration after a failed start
  - Covers permission, consent, temporary unavailability; all quick-start triggers
  - Never bypasses APP07-F016 consent; no duplicate sessions; cancel never affects existing recordings
  - Clear reason shown when retry is unavailable

#### APP01-F056 · Live Activity status
- **Decision:** MERGED
- **Release:** Built as part of target
- **Module:** M01 · Recording and Capture (phone, desktop, web, watch, quick start, recovery)
- **Source:** APP01 Spokenly
- **Lives in / covered by:** APP01-F055

#### APP01-F057 · Start recording with a chosen template
- **Decision:** SHOULD HAVE (customised)
- **Release:** Later release
- **Module:** M01 · Recording and Capture (phone, desktop, web, watch, quick start, recovery)
- **Source:** APP01 Spokenly
- **Finalised requirements:**
  - Instant Recording (default template) and Template-Based Recording
  - Template choice optional and never delays recording; stored as session metadata
  - Never triggers generation or publishing by itself; templates versioned so edits never break recordings

#### APP01-F058 · Phone as the computer's microphone
- **Decision:** MUST HAVE (customised)
- **Release:** R1 - first release
- **Module:** M01 · Recording and Capture (phone, desktop, web, watch, quick start, recovery)
- **Source:** APP01 Spokenly
- **Finalised requirements:**
  - Local-network route for Local Only meetings
  - Several phones in one room, each a separate channel feeding F020

#### APP01-F059 · Apple Watch remote control with bookmarks
- **Decision:** MUST HAVE (customised)
- **Release:** R1 - first release
- **Module:** M01 · Recording and Capture (phone, desktop, web, watch, quick start, recovery)
- **Source:** APP01 Spokenly
- **Finalised requirements:**
  - Start, pause, stop; tap-to-bookmark timestamped markers that link into notes
- **Sub-requirement APP01-F059.1 · Apple Watch recording (from APP02-F044)** - SHOULD HAVE (Later)
  - Watch records audio when the phone isn't available; background with screen off
  - Consent confirmed on the watch; transfer via APP01-F007.6; optionally joins a running meeting as a channel (APP07-F018)

#### APP01-F060 · Discard recording with confirmation and recovery
- **Decision:** MUST HAVE (customised)
- **Release:** R1 - first release
- **Module:** M10 · Import, Export and Data Lifecycle
- **Source:** APP01 Spokenly
- **Finalised requirements:**
  - Mandatory confirmation; Recently Discarded with 7-day default (configurable)
  - Permanent deletion with second confirmation
  - Statuses: Recording, Paused, Saved, Recently Discarded, Recovery Available, Recovered, Permanently Deleted
  - Never silently discarded by errors or navigation; encrypted; sync of states where authorised
- **Sub-requirement APP01-F060.1 · Short-recording Keep/Discard (from APP07-F020)** - MUST HAVE (R1)
  - Very short recordings prompt Keep (default) or Discard
  - Discarded segments go to Recently Discarded; typed My Thoughts preserved; segment-level discard active with APP07-F023
- **Sub-requirement APP01-F060.2 · Intelligent meeting deletion, recovery and data lifecycle (from APP02-F017)** - MUST HAVE (R1)
  - Content inventory before deletion: only artifacts that exist; 'Not Created' shown; counts and sizes
  - My Thoughts kept and unlinked by default; optional owner-selected inclusion
  - Meeting-owned MindNotes (UF-01) deleted/recovered with the meeting; independent MindNote copies kept and unlinked
  - Removed from search, Action Center and AI retrieval; shared links revoked on entering Recently Discarded
  - Meeting-derived voice examples removed; earlier learning effects disclosed
  - Restored meetings return private without reinstating revoked access
  - Statuses: Recently Discarded, Recovery Available, Restored, Permanent Removal Pending, Permanently Deleted, Removal Restricted
  - Bulk deletion with combined impact review; legal holds respected

#### APP01-F061 · Sounds and haptics
- **Decision:** MUST HAVE (customised)
- **Release:** R1 - first release
- **Module:** M01 · Recording and Capture (phone, desktop, web, watch, quick start, recovery)
- **Source:** APP01 Spokenly
- **Finalised requirements:**
  - Event-specific feedback; profiles Silent, Haptics Only, Sounds Only, Sounds + Haptics; subtle default
  - Feedback only after confirmed state change; never suppresses OS recording indicators
- **Sub-requirement APP01-F061.1 · Audio input check and live sound meter (from APP02-F040)** - MUST HAVE (R1)
  - Live sound meter on every platform; silence alert in the first seconds with switch microphone / check permissions / continue
  - Never stops recording automatically

#### APP01-F062 · Forgot-to-stop safeguards
- **Decision:** MUST HAVE (customised)
- **Release:** R1 - first release
- **Module:** M01 · Recording and Capture (phone, desktop, web, watch, quick start, recovery)
- **Source:** APP01 Spokenly
- **Finalised requirements:**
  - 'Still recording?' prompt after long silence or after calendar end time
  - Automatic stop only without response; always saves; same idle rules for F058 link

#### APP01-F063 · Copy to clipboard fallback
- **Decision:** SHOULD HAVE
- **Release:** Later release
- **Module:** M15 · System Keyboard and Personal Dictation
- **Source:** APP01 Spokenly
- *Note:* Pending AI recommendation: never auto-copy meeting content

#### APP01-F064 · History retention for personal dictations
- **Decision:** SHOULD HAVE
- **Release:** Later release
- **Module:** M15 · System Keyboard and Personal Dictation
- **Source:** APP01 Spokenly
- **Finalised requirements:**
  - First-release default is open (OQ-32)

#### APP01-F065 · Recordings kept with history off
- **Decision:** MERGED
- **Release:** Built as part of target
- **Module:** M10 · Import, Export and Data Lifecycle
- **Source:** APP01 Spokenly
- **Lives in / covered by:** APP01-F025 (as APP01-F025.1)

#### APP01-F066 · Private usage statistics
- **Decision:** COULD HAVE (customised)
- **Release:** Later release (optional)
- **Module:** M11 · Accounts, Plans, Billing, Sync and Admin
- **Source:** APP01 Spokenly
- **Finalised requirements:**
  - Local-first dashboard; counts-only analytics mandatory; no third-party tracking by default
  - Estimates (e.g., time saved) labelled as estimates; switching stats off never affects core features

#### APP01-F067 · Two-layer sync
- **Decision:** SPLIT (customised)
- **Release:** R1 core + later parts (see details)
- **Module:** M11 · Accounts, Plans, Billing, Sync and Admin
- **Source:** APP01 Spokenly
- **Finalised requirements:**
  - Workspace sync: shared settings, approved templates, dictionary configuration, workflow preferences
  - Personal sync: per-category opt-in for audio, transcripts, notes, dictionaries, stats; off by default
  - Offline-first, encrypted, conflict resolution, no silent overwrites; foundations (IDs, versioning) built from start
  - Personal sync never grants team access
- **Sub-requirement APP01-F067.1 · Personal cloud meeting library** - MUST HAVE (R1)
  - Opted-in meetings (never Local Only) stored in the account and shown on web, desktop and mobile
  - Uses mandatory sync reliability safeguards at launch (offline queues, conflict detection, no silent overwrites); advanced schedules stay Should Have
- *History:* Split (owner web app dependency): library part upgraded to Must Have; rest of F067 stays Should Have

#### APP01-F068 · API key storage and sync
- **Decision:** SPLIT (customised)
- **Release:** R1 core + later parts (see details)
- **Module:** M12 · Privacy, Security, Consent and Compliance
- **Source:** APP01 Spokenly
- **Finalised requirements:**
  - Part 1 Must Have: secure storage (Keychain, Keystore, OS credential protection); never in plaintext, logs or analytics
  - App-owned provider keys never in distributed apps; backend secrets management
  - Part 2 Should Have: optional end-to-end encrypted key sync, off by default; server can never read keys
  - OAuth and short-lived tokens preferred; rotation, expiry, revocation, audit without secrets
  - Web exception: BYOK keys used on the web live in an encrypted server-side vault, usable only by the user's signed-in sessions, never exposed to the browser (risk R-12)
- *History:* Amended for the owner web app (APP02-F033 follow-up)

#### APP01-F069 · Sync timing
- **Decision:** SHOULD HAVE (customised)
- **Release:** Later release
- **Module:** M11 · Accounts, Plans, Billing, Sync and Admin
- **Source:** APP01 Spokenly
- **Finalised requirements:**
  - Modes: Real-Time, Smart Automatic (default), Wi-Fi Only, Scheduled, Manual
  - Statuses: Last Synced, Syncing, Pending, Paused, Offline, Conflict, Failed
  - First release: desktop recordings stay on the computer until sync ships

#### APP01-F070 · Accounts
- **Decision:** MUST HAVE (customised)
- **Release:** R1 - first release
- **Module:** M11 · Accounts, Plans, Billing, Sync and Admin
- **Source:** APP01 Spokenly
- **Finalised requirements:**
  - Account always required; no guest mode
  - Offline use through retained sessions (validity: OQ-35); account never turns on uploads or sharing
- *History:* Replaced AI recommendation 'accounts optional for local use'

#### APP01-F071 · Plans and pricing
- **Decision:** MUST HAVE (customised)
- **Release:** R1 - first release
- **Module:** M11 · Accounts, Plans, Billing, Sync and Admin
- **Source:** APP01 Spokenly
- **Finalised requirements:**
  - Freemium: Free (on-device features), Pro (app-provided cloud AI), plus BYOK - all in the first release
  - Core notes free via on-device and BYOK; Pro adds app cloud, advanced notes, allowances
  - Central entitlement engine; transparent metering; no overage without prior agreement
  - Downgrades never delete data; no hard-coded prices until market and cost research
- **Sub-requirement APP01-F071.1 · Cross-platform entitlement (from APP01-F073)** - MUST HAVE (R1)
  - Buy once, unlocked on all platforms with the same account; seat removal ends access everywhere
- *Note:* Bot concurrency default of 3 per account is controlled by the plan engine (APP02-F012); OQ-49 open on BYOK users and bot costs
- *Note:* Pricing research inputs recorded from Genspark (APP02-F027..F029): daily allowance, plan tiers, bill-after-processing all-or-nothing

#### APP01-F072 · Team seat and membership management
- **Decision:** SHOULD HAVE (customised)
- **Release:** Later release
- **Module:** M11 · Accounts, Plans, Billing, Sync and Admin
- **Source:** APP01 Spokenly
- **Finalised requirements:**
  - Invite by email, roles (Admin, Editor, Viewer), seat reassignment, immediate revocation; ships with team sharing

#### APP01-F073 · One subscription across platforms
- **Decision:** MERGED
- **Release:** Built as part of target
- **Module:** M11 · Accounts, Plans, Billing, Sync and Admin
- **Source:** APP01 Spokenly
- **Lives in / covered by:** APP01-F071 (as APP01-F071.1)

#### APP01-F074 · In-app support with safe logs
- **Decision:** SHOULD HAVE (customised)
- **Release:** Later release
- **Module:** M11 · Accounts, Plans, Billing, Sync and Admin
- **Source:** APP01 Spokenly
- **Finalised requirements:**
  - Logs never contain audio, transcripts, notes, names or keys; preview before sending
  - First release still needs a basic support contact URL

#### APP01-F075 · AI help assistant
- **Decision:** SHOULD HAVE
- **Release:** Later release
- **Module:** M11 · Accounts, Plans, Billing, Sync and Admin
- **Source:** APP01 Spokenly
- *Note:* Pending AI recommendation: answers only from help docs; no user-data access; mistakes notice; hand-off to support

#### APP01-F076 · Command-line tool (desktop)
- **Decision:** MUST HAVE (customised)
- **Release:** R1 - first release
- **Module:** M13 · Integrations and Developer Tools (calendar, destinations, CLI, MCP, deeplinks)
- **Source:** APP01 Spokenly
- **Finalised requirements:**
  - Settings > Advanced Settings > Developer Tools > Command-Line Interface; OFF by default
  - When off, no CLI operations possible; shares services with desktop UI
  - Secrets never in arguments, history or logs; approvals for consequential actions; Windows and macOS

#### APP01-F077 · AI agent connection (MCP)
- **Decision:** MUST HAVE (customised)
- **Release:** R1 - first release
- **Module:** M13 · Integrations and Developer Tools (calendar, destinations, CLI, MCP, deeplinks)
- **Source:** APP01 Spokenly
- **Finalised requirements:**
  - Read-only MCP server; OFF by default; granular permissions; no raw audio by default
  - OAuth for remote; per-request identity and permission checks; access history; Local Only never exposed remotely
- **Sub-requirement APP01-F077.1 · MCP additions and guided connection (from APP07-F050)** - MUST HAVE (R1)
  - Optional upcoming-calendar-events resource, OFF by default
  - Guided connection experience: in-app step-by-step setup, 'Test connection', connected AI tools list with one-tap disconnect
  - Setup guide for Claude, ChatGPT, Gemini, Cursor
  - Organisation-admin 'disable MCP' switch arrives with the team release (APP07-F015/F030)
- *History:* Original: Should Have. Upgraded to Must Have (APP07-F050 decision)

#### APP01-F078 · Deeplinks
- **Decision:** SPLIT (customised)
- **Release:** R1 core + later parts (see details)
- **Module:** M13 · Integrations and Developer Tools (calendar, destinations, CLI, MCP, deeplinks)
- **Source:** APP01 Spokenly
- **Finalised requirements:**
  - APP01-F078.1 Navigation links: Must Have
  - APP01-F078.2 Action links: Should Have, always confirmed; F057 uses them as a trigger

#### APP01-F079 · Import and export of rules and dictionaries
- **Decision:** SHOULD HAVE (customised)
- **Release:** Later release
- **Module:** M04 · Dictionary, Replacements and Text Clean-up
- **Source:** APP01 Spokenly
- **Finalised requirements:**
  - Preview before import with merge/replace/skip; imported files untrusted and validated

### 9.2 APP07 Wispr Flow Notetaker

#### APP07-F001 · You / Them labels by audio source
- **Decision:** EXCLUDED
- **Release:** Never build
- **Module:** M03 · Speaker Identification and Recognition
- **Source:** APP07 Wispr Flow Notetaker
- *Note:* APP01-F020 channel identifiers unaffected

#### APP07-F002 · Live names from the meeting window (desktop)
- **Decision:** MUST HAVE
- **Release:** R1 - first release
- **Module:** M03 · Speaker Identification and Recognition
- **Source:** APP07 Wispr Flow Notetaker
- **Finalised requirements:**
  - Reads participant tiles during online calls; requires Accessibility permission on macOS; Windows equivalent unverified (OQ-37)
  - Risk R-07: dependent on meeting-app layouts; fallback to Speaker N

#### APP07-F003 · Matching speakers to invitees and contacts
- **Decision:** SPLIT (customised)
- **Release:** R1 core + later parts (see details)
- **Module:** M03 · Speaker Identification and Recognition
- **Source:** APP07 Wispr Flow Notetaker
- **Sub-requirement APP07-F003.1 · Contact matching** - MUST HAVE (R1)
  - First release; on-device; governed by APP07-F010
- **Sub-requirement APP07-F003.2 · Invitee matching** - SHOULD HAVE (Later)
  - Until it ships, live names appear exactly as shown in the meeting window
- *History:* Original decision: whole feature Should Have; split after APP07-F010 clarification

#### APP07-F004 · Never guess speaker names
- **Decision:** MUST HAVE
- **Release:** R1 - first release
- **Module:** M03 · Speaker Identification and Recognition
- **Source:** APP07 Wispr Flow Notetaker
- **Finalised requirements:**
  - Unresolved speakers always stay 'Speaker N'

#### APP07-F005 · Rename scope and propagation
- **Decision:** MERGED
- **Release:** Built as part of target
- **Module:** M03 · Speaker Identification and Recognition
- **Source:** APP07 Wispr Flow Notetaker
- **Lives in / covered by:** APP01-F017 (as APP01-F017.1)

#### APP07-F006 · Split and merge speakers
- **Decision:** MUST HAVE (customised)
- **Release:** R1 - first release
- **Module:** M03 · Speaker Identification and Recognition
- **Source:** APP07 Wispr Flow Notetaker
- **Finalised requirements:**
  - Split merged voices and merge duplicate speakers; re-analysis follows Local Only; saved as tracked edits

#### APP07-F007 · Manual names survive reprocessing
- **Decision:** SHOULD HAVE
- **Release:** Later release
- **Module:** M03 · Speaker Identification and Recognition
- **Source:** APP07 Wispr Flow Notetaker
- **Finalised requirements:**
  - First release: a renamed version keeps its names; new cloud versions start with automatic labels

#### APP07-F008 · Speaker names from conversation clues
- **Decision:** MUST HAVE (customised)
- **Release:** R1 - first release
- **Module:** M03 · Speaker Identification and Recognition
- **Source:** APP07 Wispr Flow Notetaker
- **Finalised requirements:**
  - Uses self-introductions, direct references and reliable context; confidence assessed; never invented
  - People mentioned distinguished from people speaking
  - High-confidence names applied automatically; lower confidence shown as suggestions (threshold: OQ-38)
  - Optional review screen with confidence and supporting excerpts; suggestions can be switched off
  - Corrections propagate without changing substance; originals and evidence preserved
  - Tests: missing intros, ambiguous/identical names, wrong references, overlap, speaker changes

#### APP07-F009 · Assign speakers from the summary
- **Decision:** MUST HAVE
- **Release:** R1 - first release
- **Module:** M03 · Speaker Identification and Recognition
- **Source:** APP07 Wispr Flow Notetaker
- **Finalised requirements:**
  - iPhone and Android

#### APP07-F010 · Private contacts stay private
- **Decision:** MUST HAVE (customised)
- **Release:** R1 - first release
- **Module:** M03 · Speaker Identification and Recognition
- **Source:** APP07 Wispr Flow Notetaker
- **Finalised requirements:**
  - Contacts accessed only with explicit permission; revocable; mappings deletable
  - Contact match is evidence, never proof; strict separation of private contact identity, recognition profiles and shared display names
  - Contact-only names never shown, stored, synced or exported as shared labels; no leaks via summaries, exports, search, notifications, integrations or MCP
  - Contacts never sent to cloud AI without separate authorisation (matching runs on-device by default)
  - Export prompt for contact-only names at export time (default: OQ-39)
  - Automated privacy tests
- *History:* Amended: original 'no voiceprints/biometric' line superseded by APP07-F012; contact protections retained

#### APP07-F011 · Speaker identity warning
- **Decision:** MUST HAVE
- **Release:** R1 - first release
- **Module:** M03 · Speaker Identification and Recognition
- **Source:** APP07 Wispr Flow Notetaker
- **Finalised requirements:**
  - Notice in transcript view and reminder before export or share

#### APP07-F012 · Cross-meeting speaker recognition and continuous learning
- **Decision:** MUST HAVE (customised)
- **Release:** R1 - first release
- **Module:** M03 · Speaker Identification and Recognition
- **Source:** APP07 Wispr Flow Notetaker
- **Finalised requirements:**
  - Consent-based biometric recognition of enrolled returning speakers via speaker embeddings; stable IDs
  - Incremental learning from verified examples only; versions and rollback; no training of shared models
  - Speaker Profile Management; enrolment requires notice and consent or other legal basis
  - Calibrated thresholds; uncertain speakers stay unknown; review/confirm/reject/merge/correct
  - Biometric data encrypted, local-first, separate from shared records; deletion and withdrawal
  - Speaker Recognition and Learning settings section; off for unauthorised participants
  - Release gate RG-02 (biometric legal sign-off)
- *History:* Wispr reference behaviour: no voiceprints (BIPA). User superseded this with consent-based recognition.

#### APP07-F013 · Editors with permission rename speakers in shared meetings
- **Decision:** SHOULD HAVE (customised)
- **Release:** Later release
- **Module:** M03 · Speaker Identification and Recognition
- **Source:** APP07 Wispr Flow Notetaker
- **Finalised requirements:**
  - Ships with team sharing; resolves OQ-12; teammate renames never refine others' biometric profiles without authorisation (OQ-41)

#### APP07-F014 · Situation-based live vs post-meeting naming
- **Decision:** MUST HAVE
- **Release:** R1 - first release
- **Module:** M03 · Speaker Identification and Recognition
- **Source:** APP07 Wispr Flow Notetaker
- **Finalised requirements:**
  - Acceptance basis for APP01-F006
  - Online call on desktop: live names from meeting window; refined after
  - In-person on phone: Speaker N live plus enrolled consented speakers if F012 matches (pending RG-02); names after via F008, F003.1, F012
  - Uncertain: Speaker N live; suggestion after

#### APP07-F015 · Admin-controlled feature access
- **Decision:** SHOULD HAVE (customised)
- **Release:** Later release
- **Module:** M11 · Accounts, Plans, Billing, Sync and Admin
- **Source:** APP07 Wispr Flow Notetaker
- **Finalised requirements:**
  - Applies only to meetings belonging to or shared into a team workspace; ships with APP01-F072

#### APP07-F016 · Consent before recording vs quick-start
- **Decision:** MUST HAVE (customised)
- **Release:** R1 - first release
- **Module:** M12 · Privacy, Security, Consent and Compliance
- **Source:** APP07 Wispr Flow Notetaker
- **Finalised requirements:**
  - Rule A by default: quick-start triggers kept; consent confirmed before any audio capture where required
  - Rule C (standing consent per recurring meeting or template) only after formal legal and privacy approval
  - Consent never assumed from templates, past meetings or client relationships; post-recording confirmation never substitutes
  - Recording consent kept distinct from biometric consent (APP07-F012)
- *Note:* Scoped exception (APP14-F001): ambient keep-or-discard buffer may hold audio briefly before the user keeps a conversation; legal approval required

#### APP07-F017 · Calendar-linked start
- **Decision:** SPLIT (customised)
- **Release:** R1 core + later parts (see details)
- **Module:** M07 · Meeting Bot, Delegation and Action Center
- **Source:** APP07 Wispr Flow Notetaker
- **Sub-requirement APP07-F017.1 · Link recording to its calendar event at start** - MUST HAVE (R1)
  - Pick from meetings starting within 5 minutes or in progress, or New meeting
- **Sub-requirement APP07-F017.2 · Upcoming meetings list + Bot Meeting Management and AI Delegation** - MUST HAVE (R1)
  - Upcoming list (today + 4 days) with per-meeting actions (Send bot, Record here) - upgraded from Should (APP02-F001)
  - Bot Center: statuses scheduled, joining, waiting, recording, processing, completed, failed, cancelled
  - Conflict awareness suggests bot coverage; a clash never authorises the bot by itself
  - Manual delegation and Paste Meeting Link for meetings not on the calendar (APP02-F003)
  - Pre-meeting delegation instructions guide focus without authorising action
  - My Absence Briefing and Questions for Me (feed the APP01-F052 Action Center)
  - Bot never votes, approves, commits or speaks for the user; chat recording notice (APP02-F002) kept
  - Naming transparency rule superseded by APP02-F005 (free-text bot name)
- **Sub-requirement APP07-F017.3 · Lock Screen widget** - SHOULD HAVE (Later)
  - Widget starts follow APP07-F016 consent rule
- **Sub-requirement APP07-F017.4 · Bot failure alerts (from APP02-F010)** - MUST HAVE (R1)
  - Specific causes: not admitted, organisation blocks bots, invalid link, insufficient credits, expired calendar, unsupported platform
  - Push plus optional email; one alert per meeting per cause within 30 minutes
- *History:* APP07-F017.2 split: list upgraded to Must Have; widget moved to APP07-F017.3 (Should Have)

#### APP07-F018 · Recording on multiple devices
- **Decision:** MUST HAVE (customised)
- **Release:** R1 - first release
- **Module:** M01 · Recording and Capture (phone, desktop, web, watch, quick start, recovery)
- **Source:** APP07 Wispr Flow Notetaker
- **Finalised requirements:**
  - One meeting per account; other devices can join the running meeting as microphone channels
  - Prompt: 'Join this meeting as a microphone, or start a separate meeting?'

#### APP07-F019 · Context-preserving retry
- **Decision:** MERGED
- **Release:** Built as part of target
- **Module:** M01 · Recording and Capture (phone, desktop, web, watch, quick start, recovery)
- **Source:** APP07 Wispr Flow Notetaker
- **Lives in / covered by:** APP01-F055 (as APP01-F055.1)

#### APP07-F020 · Short-recording Keep/Discard
- **Decision:** MERGED
- **Release:** Built as part of target
- **Module:** M01 · Recording and Capture (phone, desktop, web, watch, quick start, recovery)
- **Source:** APP07 Wispr Flow Notetaker
- **Lives in / covered by:** APP01-F060 (as APP01-F060.1)

#### APP07-F021 · Background processing for back-to-back meetings
- **Decision:** MERGED
- **Release:** Built as part of target
- **Module:** M01 · Recording and Capture (phone, desktop, web, watch, quick start, recovery)
- **Source:** APP07 Wispr Flow Notetaker
- **Lives in / covered by:** APP01-F007 (as APP01-F007.1)

#### APP07-F022 · Recording limits, AI usage estimator, budget-aware generation
- **Decision:** MUST HAVE (customised)
- **Release:** R1 - first release
- **Module:** M11 · Accounts, Plans, Billing, Sync and Admin
- **Source:** APP07 Wispr Flow Notetaker
- **Finalised requirements:**
  - Configurable duration limits per template with per-meeting override; warnings; Extend without interruption
  - AI Usage and Credit Estimator before cloud processing; breakdown by approved activity; local vs cloud marked
  - BYOK provider estimates separate from app credits; tokens, minutes, credits and money never interchangeable
  - Budgets (global, per meeting, per template; separate for Pro and BYOK); auto-generation runs within budget, pauses above it
  - Active recordings never interrupted for cost; no automatic purchases or overages
  - F071 remains the single source of truth for credits and metering; no duplicate dashboards
  - Translation excluded (candidate CF-04)

#### APP07-F023 · Resume a saved meeting
- **Decision:** MUST HAVE (customised)
- **Release:** R1 - first release
- **Module:** M01 · Recording and Capture (phone, desktop, web, watch, quick start, recovery)
- **Source:** APP07 Wispr Flow Notetaker
- **Finalised requirements:**
  - Resumed meeting counts as the active recording (APP07-F018); segment discard active (APP01-F060.1)
  - Duration limit per session; regeneration goes through budget check; earlier versions preserved
  - Consent re-checked on resume; speaker names carry forward under never-guess rule
  - Configurable resume window (default: OQ-43; Wispr uses 14 days)

#### APP07-F024 · My Thoughts (in new Office Diary module)
- **Decision:** MUST HAVE (customised)
- **Release:** R1 - first release
- **Module:** M14 · Office Diary and Personal Notes
- **Source:** APP07 Wispr Flow Notetaker
- **Finalised requirements:**
  - Office Diary is a NEW module and the home for My Thoughts (scope: OQ-44)
  - Typing and voice dictation (fulfils CF-02); standalone or linked to meetings with timestamps
  - Edit, organise, categorise, search, favourite, delete
  - Optional AI organising/summarising/rewriting; convert to personal reminders, follow-ups, individual actions
  - Private by default; never auto-included in shared notes, summaries, team actions or exports
  - Dictated notes kept separate from meeting audio
- **Sub-requirement APP07-F024.1 · Smart desktop floating notepad (from APP07-F041)** - SHOULD HAVE (Later)
  - Compact, movable, resizable, optional Always on Top; shortcuts; saves into Office Diary > My Thoughts; Windows and macOS

#### APP07-F025 · Processing status and notes-ready alerts
- **Decision:** MERGED
- **Release:** Built as part of target
- **Module:** M01 · Recording and Capture (phone, desktop, web, watch, quick start, recovery)
- **Source:** APP07 Wispr Flow Notetaker
- **Lives in / covered by:** APP01-F007 (as APP01-F007.2)

#### APP07-F026 · Offline recording and automatic upload
- **Decision:** MERGED
- **Release:** Built as part of target
- **Module:** M01 · Recording and Capture (phone, desktop, web, watch, quick start, recovery)
- **Source:** APP07 Wispr Flow Notetaker
- **Lives in / covered by:** APP01-F007 (as APP01-F007.3)

#### APP07-F027 · Crash-recovery rules
- **Decision:** MERGED
- **Release:** Built as part of target
- **Module:** M01 · Recording and Capture (phone, desktop, web, watch, quick start, recovery)
- **Source:** APP07 Wispr Flow Notetaker
- **Lives in / covered by:** APP01-F007 (as APP01-F007.4)

#### APP07-F028 · 'Shared with me' view
- **Decision:** MERGED
- **Release:** Built as part of target
- **Module:** M09 · Sharing and Recipient Experience
- **Source:** APP07 Wispr Flow Notetaker
- **Lives in / covered by:** C-10 Team Sharing System

#### APP07-F029 · Copy All transcript and unified export
- **Decision:** MERGED
- **Release:** Built as part of target
- **Module:** M10 · Import, Export and Data Lifecycle
- **Source:** APP07 Wispr Flow Notetaker
- **Lives in / covered by:** APP01-F023 (expanded)

#### APP07-F030 · Organisation sharing policy tiers
- **Decision:** SHOULD HAVE
- **Release:** Later release
- **Module:** M09 · Sharing and Recipient Experience
- **Source:** APP07 Wispr Flow Notetaker
- **Finalised requirements:**
  - Ships with APP01-F072; until then personal settings govern sharing

#### APP07-F031 · Default link visibility
- **Decision:** MUST HAVE (customised)
- **Release:** R1 - first release
- **Module:** M09 · Sharing and Recipient Experience
- **Source:** APP07 Wispr Flow Notetaker
- **Finalised requirements:**
  - Default: Only people invited; public link is opt-in, summary only, can be disabled in personal settings
  - Public links allow ANONYMOUS summary-only viewing (explicit exception; resolves OQ-45b)
  - 'Shared with team' arrives with F067; visibility never widened automatically

#### APP07-F032 · Privacy-first content visibility and granular sharing
- **Decision:** MUST HAVE (customised)
- **Release:** R1 - first release
- **Module:** M09 · Sharing and Recipient Experience
- **Source:** APP07 Wispr Flow Notetaker
- **Finalised requirements:**
  - Per-part control (audio, transcript, summary, notes, actions); sharing one part never exposes another
  - Per-recipient selection; view/download/copy/edit rights where meaningfully enforceable
  - Public links: summary only; never transcript, audio, detailed notes or private speaker info
- **Sub-requirement APP07-F032.1 · Identity detail by access level (from APP07-F036)** - MUST HAVE (R1)
  - Emails and photos only for transcript-level readers; shareable names only for others; private contact names never shared
  - Recipient lists visible only to owners and named invitees

#### APP07-F033 · Intelligent meeting invitations and recipient management
- **Decision:** MUST HAVE (customised)
- **Release:** R1 - first release
- **Module:** M09 · Sharing and Recipient Experience
- **Source:** APP07 Wispr Flow Notetaker
- **Finalised requirements:**
  - Internal and external recipients with External Recipient indicator; people without accounts can be invited but must register and sign in (resolves OQ-45)
  - Per-recipient parts; review before sending; sent only on explicit confirmation
  - First release: external invitations governed by personal settings; 'internal' = same email domain; APP07-F030 takes over later
- **Sub-requirement APP07-F033.1 · Access review, revocation and secure link management (from APP07-F034)** - MUST HAVE (R1)
  - Central access view; modify permissions without re-inviting; revoke individuals or groups
  - Optional expiry/time-limited access; link rotation never expands audience
  - Acceptance rules: stricter visibility keeps invitees; re-share creates new link; deleting meeting stops links; sent emails can't be recalled
- **Sub-requirement APP07-F033.2 · Mobile meeting share sheet (from APP07-F039)** - MUST HAVE (R1)
  - Swipe-to-share, participant chips, Add All Participants (reviewable), pasted lists; iOS and Android
  - Nothing sent until Share is confirmed; preferences can be prepared while processing; unfinished outputs never shared as complete

#### APP07-F034 · Reviewing and revoking access
- **Decision:** MERGED
- **Release:** Built as part of target
- **Module:** M09 · Sharing and Recipient Experience
- **Source:** APP07 Wispr Flow Notetaker
- **Lives in / covered by:** APP07-F033 (as APP07-F033.1)

#### APP07-F035 · Secure read-only web viewer and in-app access
- **Decision:** MUST HAVE (customised)
- **Release:** R1 - first release
- **Module:** M09 · Sharing and Recipient Experience
- **Source:** APP07 Wispr Flow Notetaker
- **Finalised requirements:**
  - Read-only web viewer plus in-app viewing with identical permissions; invited recipients sign in
  - Recipients see the latest PUBLISHED version; new private parts never auto-visible
  - Amends C-03 (web viewer)
- **Sub-requirement APP07-F035.1 · Recipient notes and revocation behaviour (from APP07-F049)** - MUST HAVE (R1)
  - Recipients write private notes in their own My Thoughts linked to the shared meeting; edit rights per APP07-F032
  - Removed after online-confirmed revocation; optional 'view online only, no offline copy'

#### APP07-F036 · Name privacy for recipients
- **Decision:** MERGED
- **Release:** Built as part of target
- **Module:** M09 · Sharing and Recipient Experience
- **Source:** APP07 Wispr Flow Notetaker
- **Lives in / covered by:** APP07-F032 (as APP07-F032.1)

#### APP07-F037 · Copy whole meeting as Markdown
- **Decision:** MERGED
- **Release:** Built as part of target
- **Module:** M10 · Import, Export and Data Lifecycle
- **Source:** APP07 Wispr Flow Notetaker
- **Lives in / covered by:** APP01-F023 (as APP01-F023.1)

#### APP07-F038 · Copy shortcuts and rich formatting
- **Decision:** MERGED
- **Release:** Built as part of target
- **Module:** M10 · Import, Export and Data Lifecycle
- **Source:** APP07 Wispr Flow Notetaker
- **Lives in / covered by:** APP01-F023 (as APP01-F023.2)

#### APP07-F039 · Mobile share sheet
- **Decision:** MERGED
- **Release:** Built as part of target
- **Module:** M09 · Sharing and Recipient Experience
- **Source:** APP07 Wispr Flow Notetaker
- **Lives in / covered by:** APP07-F033 (as APP07-F033.2)

#### APP07-F040 · Compliance-agreement (BAA) restrictions
- **Decision:** RESEARCH FURTHER
- **Release:** Not scheduled - research first
- **Module:** M12 · Privacy, Security, Consent and Compliance
- **Source:** APP07 Wispr Flow Notetaker
- **Finalised requirements:**
  - Handled with legal review (CF-03, RG-02); architecture hook: 'regulated account' switch disabling automatic sharing, actions and email previews

#### APP07-F041 · Floating notepad during calls
- **Decision:** MERGED
- **Release:** Built as part of target
- **Module:** M14 · Office Diary and Personal Notes
- **Source:** APP07 Wispr Flow Notetaker
- **Lives in / covered by:** APP07-F024 (as APP07-F024.1, Should Have)

#### APP07-F042 · Official vs private personal summary
- **Decision:** MUST HAVE (customised)
- **Release:** R1 - first release
- **Module:** M05 · AI Meeting Notes, Templates and Ask AI
- **Source:** APP07 Wispr Flow Notetaker
- **Finalised requirements:**
  - Official summaries NEVER use My Thoughts; optional owner-only Private Personal Summary from selected My Thoughts, kept in Office Diary
  - Personal interpretations marked separately from facts; sharing personal content never changes the official summary

#### APP07-F043 · Non-destructive AI notes editing and regeneration
- **Decision:** MUST HAVE (customised)
- **Release:** R1 - first release
- **Module:** M05 · AI Meeting Notes, Templates and Ask AI
- **Source:** APP07 Wispr Flow Notetaker
- **Finalised requirements:**
  - Edits never silently overwritten; full or section regeneration; versions, comparison, selective merge, restore
  - Drafts kept separate from published notes; recipients see published only
  - Resolves OQ-13

#### APP07-F044 · Ask AI: meeting assistant and note editing
- **Decision:** SHOULD HAVE (customised)
- **Release:** Later release
- **Module:** M05 · AI Meeting Notes, Templates and Ask AI
- **Source:** APP07 Wispr Flow Notetaker
- **Finalised requirements:**
  - Per-meeting Ask: SHOULD HAVE (questions, edit requests limited to the open note, review/undo, confirmation for decisions/owners)
  - Cross-meeting Ask: COULD HAVE (cited sources, informational only)
  - Chat answers private; 'Share this answer' and chat email commands ship here (APP02-F022, F023)

#### APP07-F045 · Intelligent automatic meeting titles
- **Decision:** MUST HAVE (customised)
- **Release:** R1 - first release
- **Module:** M08 · Meeting Library, Titles and Search
- **Source:** APP07 Wispr Flow Notetaker
- **Finalised requirements:**
  - Priority: user > calendar > AI > date/time fallback; AI title auto-applied ONLY when blank, otherwise suggestions
  - Styles, preferences, Custom Dictionary terms; on-device for Local Only; never sent to cloud just for a title

#### APP07-F046 · Clear upload-failure reasons
- **Decision:** MERGED
- **Release:** Built as part of target
- **Module:** M01 · Recording and Capture (phone, desktop, web, watch, quick start, recovery)
- **Source:** APP07 Wispr Flow Notetaker
- **Lives in / covered by:** APP01-F007 (as APP01-F007.5)

#### APP07-F047 · Intelligent meeting knowledge search
- **Decision:** MUST HAVE (customised)
- **Release:** R1 - first release
- **Module:** M08 · Meeting Library, Titles and Search
- **Source:** APP07 Wispr Flow Notetaker
- **Finalised requirements:**
  - In-meeting and library-wide keyword search (free, no AI credits); jump to audio; exact vs approximate matching
  - Filters incl. Source filter (APP02-F020): Phone, Desktop, Bot, Watch, Imported file, Migrated, Shared with me
  - Topic History Timeline across meetings; 'Saved passages' (resolves OQ-47 naming)
  - Separate owner-only My Thoughts search; Local Only searched on-device only; AI semantic search later

#### APP07-F048 · Clickable links with safe-link rule
- **Decision:** MUST HAVE (customised)
- **Release:** R1 - first release
- **Module:** M05 · AI Meeting Notes, Templates and Ask AI
- **Source:** APP07 Wispr Flow Notetaker
- **Finalised requirements:**
  - Full real address shown before opening; confirmation in shared/web-viewer notes; nothing opens automatically

#### APP07-F049 · Recipient notes and revocation
- **Decision:** MERGED
- **Release:** Built as part of target
- **Module:** M09 · Sharing and Recipient Experience
- **Source:** APP07 Wispr Flow Notetaker
- **Lives in / covered by:** APP07-F035 (as APP07-F035.1)

#### APP07-F050 · Read-only AI tool access (MCP)
- **Decision:** MERGED
- **Release:** Built as part of target
- **Module:** M13 · Integrations and Developer Tools (calendar, destinations, CLI, MCP, deeplinks)
- **Source:** APP07 Wispr Flow Notetaker
- **Lives in / covered by:** APP01-F077 (as APP01-F077.1); F077 upgraded to Must Have

#### APP07-F051 · Meeting history import and Migration Studio
- **Decision:** MUST HAVE (customised)
- **Release:** R1 - first release
- **Module:** M10 · Import, Export and Data Lifecycle
- **Source:** APP07 Wispr Flow Notetaker
- **Finalised requirements:**
  - Otter and Granola export files first; preview; bulk progress; resumable; duplicate-safe; source labels
  - Optional project/client/series grouping suggestions (Project/Client entities: OQ-48)
  - Private by default; Local Only option; regeneration through budget checks

#### APP07-F052 · Recording notice in calendar invites
- **Decision:** MUST HAVE (customised)
- **Release:** R1 - first release
- **Module:** M12 · Privacy, Security, Consent and Compliance
- **Source:** APP07 Wispr Flow Notetaker
- **Finalised requirements:**
  - Explicit action per meeting or user-enabled default; organiser-owned meetings only; legal-approved default wording
  - Calendar write permission requested only when first enabled (partly answers OQ-27)

### 9.3 APP02 Genspark AI Meeting Notes

#### APP02-F001 · 'Coming up' list as the bot's control point
- **Decision:** MERGED
- **Release:** Built as part of target
- **Module:** M07 · Meeting Bot, Delegation and Action Center
- **Source:** APP02 Genspark AI Meeting Notes
- **Lives in / covered by:** APP07-F017.2 (list upgraded to Must Have)

#### APP02-F002 · Auto-join with scope rules and consent
- **Decision:** MUST HAVE (customised)
- **Release:** R1 - first release
- **Module:** M07 · Meeting Bot, Delegation and Action Center
- **Source:** APP02 Genspark AI Meeting Notes
- **Finalised requirements:**
  - OFF by default; scopes: all, only meetings I organise, only internal, keyword matches; per-meeting override
  - Skips declined/skipped occurrences, no link, expired calendar, insufficient credits or budget
  - Where consent is required and no legally approved standing consent exists, the bot does not join without confirmation
  - Bot posts a recording notice in the meeting chat on joining

#### APP02-F003 · Send the bot to one meeting
- **Decision:** MERGED
- **Release:** Built as part of target
- **Module:** M07 · Meeting Bot, Delegation and Action Center
- **Source:** APP02 Genspark AI Meeting Notes
- **Lives in / covered by:** APP07-F017.2 (Bot Meeting Management and AI Delegation; Paste Meeting Link)

#### APP02-F004 · Smart meeting-link detection
- **Decision:** MUST HAVE (customised)
- **Release:** R1 - first release
- **Module:** M07 · Meeting Bot, Delegation and Action Center
- **Source:** APP02 Genspark AI Meeting Notes
- **Finalised requirements:**
  - Real meeting links prioritised over default calendar links; passcodes read from invite text
  - Only links from supported services followed (allow-list); non-meeting links rejected with reason; user can override chosen link

#### APP02-F005 · Custom bot name
- **Decision:** MUST HAVE
- **Release:** R1 - first release
- **Module:** M07 · Meeting Bot, Delegation and Action Center
- **Source:** APP02 Genspark AI Meeting Notes
- **Finalised requirements:**
  - Free-text name up to 50 characters, no forced AI marker
  - Supersedes APP07-F017.2 naming-transparency rule only; behaviour limits and APP02-F002 chat notice remain (risk R-11)

#### APP02-F006 · Record meeting video
- **Decision:** EXCLUDED
- **Release:** Never build
- **Module:** M07 · Meeting Bot, Delegation and Action Center
- **Source:** APP02 Genspark AI Meeting Notes
- *Note:* Bots record audio only; slide-snapshot idea dropped

#### APP02-F007 · Supported meeting platforms
- **Decision:** MUST HAVE
- **Release:** R1 - first release
- **Module:** M07 · Meeting Bot, Delegation and Action Center
- **Source:** APP02 Genspark AI Meeting Notes
- **Finalised requirements:**
  - All five at launch: Zoom, Google Meet, Microsoft Teams, Webex, GoToMeeting (OQ-16 half resolved; approvals open)

#### APP02-F008 · Bot leaving rules
- **Decision:** MUST HAVE (customised)
- **Release:** R1 - first release
- **Module:** M07 · Meeting Bot, Delegation and Action Center
- **Source:** APP02 Genspark AI Meeting Notes
- **Finalised requirements:**
  - Adjustable defaults: 60 s after everyone leaves; 15 min if nobody joins; 18 min in waiting room; 10 min with only bots (after 20 min)
  - Every exit saves; reasons shown in Bot Center and notifications; 'Leave now' button

#### APP02-F009 · Credit hold before the bot joins
- **Decision:** MUST HAVE (customised)
- **Release:** R1 - first release
- **Module:** M07 · Meeting Bot, Delegation and Action Center
- **Source:** APP02 Genspark AI Meeting Notes
- **Finalised requirements:**
  - Reserve credits for scheduled length (60 min if unknown) via the APP01-F071 engine; bot doesn't join if short
  - Never interrupted mid-meeting; time beyond reservation becomes a pending charge the user approves, or is processed on-device

#### APP02-F010 · Bot failure alerts
- **Decision:** MERGED
- **Release:** Built as part of target
- **Module:** M07 · Meeting Bot, Delegation and Action Center
- **Source:** APP02 Genspark AI Meeting Notes
- **Lives in / covered by:** APP07-F017 (as APP07-F017.4)

#### APP02-F011 · Expired calendar detection
- **Decision:** MUST HAVE
- **Release:** R1 - first release
- **Module:** M13 · Integrations and Developer Tools (calendar, destinations, CLI, MCP, deeplinks)
- **Source:** APP02 Genspark AI Meeting Notes
- **Finalised requirements:**
  - Banner only (no proactive health check): 'Calendar disconnected' or 'Blocked by your organisation's policy', one-tap Reconnect

#### APP02-F012 · One bot per meeting, several at once
- **Decision:** MUST HAVE
- **Release:** R1 - first release
- **Module:** M07 · Meeting Bot, Delegation and Action Center
- **Source:** APP02 Genspark AI Meeting Notes
- **Finalised requirements:**
  - One bot per meeting per account; default maximum 3 concurrent bots, controlled by the APP01-F071 plan engine
  - If the user also records the same meeting on a device: prompt to add the device as a channel or stop the bot (APP07-F018)

#### APP02-F013 · Auto-share notes to all attendees
- **Decision:** MERGED
- **Release:** Built as part of target
- **Module:** M09 · Sharing and Recipient Experience
- **Source:** APP02 Genspark AI Meeting Notes
- **Lives in / covered by:** C-10 'Ask After Each Meeting' + APP07-F033.2 'Add all participants'

#### APP02-F014 · Live typed notes feed the summary
- **Decision:** COVERED (no separate build)
- **Release:** Built via existing decision
- **Module:** M05 · AI Meeting Notes, Templates and Ask AI
- **Source:** APP02 Genspark AI Meeting Notes
- **Lives in / covered by:** APP07-F042 (official summaries never use My Thoughts)

#### APP02-F015 · Notes update automatically when changed elsewhere
- **Decision:** MUST HAVE (customised)
- **Release:** R1 - first release
- **Module:** M05 · AI Meeting Notes, Templates and Ask AI
- **Source:** APP02 Genspark AI Meeting Notes
- **Finalised requirements:**
  - Silent refresh (no banner) for owners and recipients; waits while the user has unsaved edits (APP07-F043)

#### APP02-F016 · Transcript not editable
- **Decision:** COVERED (no separate build)
- **Release:** Built via existing decision
- **Module:** M02 · Transcription Engine and Models
- **Source:** APP02 Genspark AI Meeting Notes
- **Lives in / covered by:** APP01-F021 (transcript editing kept)

#### APP02-F017 · Deletion scope transparency
- **Decision:** MERGED
- **Release:** Built as part of target
- **Module:** M10 · Import, Export and Data Lifecycle
- **Source:** APP02 Genspark AI Meeting Notes
- **Lives in / covered by:** APP01-F060 (as APP01-F060.2)

#### APP02-F018 · Chat answers never overwrite notes
- **Decision:** COVERED (no separate build)
- **Release:** Built via existing decision
- **Module:** M05 · AI Meeting Notes, Templates and Ask AI
- **Source:** APP02 Genspark AI Meeting Notes
- **Lives in / covered by:** APP07-F044

#### APP02-F019 · Search titles, summaries and transcript
- **Decision:** COVERED (no separate build)
- **Release:** Built via existing decision
- **Module:** M08 · Meeting Library, Titles and Search
- **Source:** APP02 Genspark AI Meeting Notes
- **Lives in / covered by:** APP07-F047

#### APP02-F020 · Filter meetings by source
- **Decision:** MUST HAVE
- **Release:** R1 - first release
- **Module:** M08 · Meeting Library, Titles and Search
- **Source:** APP02 Genspark AI Meeting Notes
- **Finalised requirements:**
  - Source filter inside APP07-F047: Phone, Desktop, Bot, Watch, Imported file, Migrated, Shared with me

#### APP02-F021 · Template change safety
- **Decision:** MERGED
- **Release:** Built as part of target
- **Module:** M05 · AI Meeting Notes, Templates and Ask AI
- **Source:** APP02 Genspark AI Meeting Notes
- **Lives in / covered by:** APP01-F039 (as APP01-F039.1)

#### APP02-F022 · Recipients and the owner's AI chat
- **Decision:** MUST HAVE (customised)
- **Release:** R1 - first release
- **Module:** M09 · Sharing and Recipient Experience
- **Source:** APP02 Genspark AI Meeting Notes
- **Finalised requirements:**
  - Owner's AI chats are never shown to recipients; recipients' chats private too
  - 'Share this answer' shares one labelled AI answer; ships with APP07-F044

#### APP02-F023 · 'Send email to...' from chat
- **Decision:** SHOULD HAVE (customised)
- **Release:** Later release
- **Module:** M05 · AI Meeting Notes, Templates and Ask AI
- **Source:** APP02 Genspark AI Meeting Notes
- **Finalised requirements:**
  - 'Send to X' opens the pre-filled share screen (one-tap confirm); 'Draft an email to X' creates a draft for the user's own email app or Action Center
  - Nothing sent directly from chat; chat commands ship with APP07-F044

#### APP02-F024 · Export and plan gating
- **Decision:** MUST HAVE (customised)
- **Release:** R1 - first release
- **Module:** M10 · Import, Export and Data Lifecycle
- **Source:** APP02 Genspark AI Meeting Notes
- **Finalised requirements:**
  - Export free on every plan (consistent with APP01-F071); Google Docs export with 'only files this app creates' permission

#### APP02-F025 · Notes language
- **Decision:** DEFERRED (blueprint only)
- **Release:** Not scheduled
- **Module:** M05 · AI Meeting Notes, Templates and Ask AI
- **Source:** APP02 Genspark AI Meeting Notes
- **Finalised requirements:**
  - English first; Genspark's transcript-language / notes-language design recorded as the blueprint for CF-04 (translation)

#### APP02-F026 · Organisation admin controls
- **Decision:** MERGED
- **Release:** Built as part of target
- **Module:** M11 · Accounts, Plans, Billing, Sync and Admin
- **Source:** APP02 Genspark AI Meeting Notes
- **Lives in / covered by:** APP07-F015 / APP07-F030
- **Finalised requirements:**
  - Feature off and calendar blocking: organisation-managed accounts only; outside-sharing block: team workspace meetings; personal accounts never admin-controlled (OQ-50)

#### APP02-F027 · Daily audio allowance
- **Decision:** PRICING RESEARCH INPUT (not adopted)
- **Release:** Not built - informs pricing research
- **Module:** M11 · Accounts, Plans, Billing, Sync and Admin
- **Source:** APP02 Genspark AI Meeting Notes
- **Lives in / covered by:** APP01-F071 pricing research

#### APP02-F028 · Plan tiers (Free / Go / Plus-Pro-Team-Enterprise)
- **Decision:** PRICING RESEARCH INPUT (not adopted)
- **Release:** Not built - informs pricing research
- **Module:** M11 · Accounts, Plans, Billing, Sync and Admin
- **Source:** APP02 Genspark AI Meeting Notes
- **Lives in / covered by:** APP01-F071 pricing research

#### APP02-F029 · Bill after processing, all-or-nothing
- **Decision:** PRICING RESEARCH INPUT (not adopted)
- **Release:** Not built - informs pricing research
- **Module:** M11 · Accounts, Plans, Billing, Sync and Admin
- **Source:** APP02 Genspark AI Meeting Notes
- **Lives in / covered by:** APP01-F071 pricing research

#### APP02-F030 · Regeneration counts again
- **Decision:** COVERED (no separate build)
- **Release:** Built via existing decision
- **Module:** M11 · Accounts, Plans, Billing, Sync and Admin
- **Source:** APP02 Genspark AI Meeting Notes
- **Lives in / covered by:** APP07-F022 / APP01-F039.1

#### APP02-F031 · Translation billed separately
- **Decision:** DEFERRED (blueprint only)
- **Release:** Not scheduled
- **Module:** M11 · Accounts, Plans, Billing, Sync and Admin
- **Source:** APP02 Genspark AI Meeting Notes
- **Lives in / covered by:** CF-04 blueprint

#### APP02-F032 · Out of credits keeps audio
- **Decision:** COVERED (no separate build)
- **Release:** Built via existing decision
- **Module:** M11 · Accounts, Plans, Billing, Sync and Admin
- **Source:** APP02 Genspark AI Meeting Notes
- **Lives in / covered by:** APP01-F007 / F007.3 / APP07-F022

#### APP02-F033 · Intelligent large media import
- **Decision:** MUST HAVE (customised)
- **Release:** R1 - first release
- **Module:** M10 · Import, Export and Data Lifecycle
- **Source:** APP02 Genspark AI Meeting Notes
- **Finalised requirements:**
  - One recording in, one meeting out; user's workflow diagram is the functional reference
  - Configurable targets: 5 GB per file, 20 GB Advanced mode, 50 GB per batch (subject to verified limits); no arbitrary duration limit on imports
  - Formats: MP3, M4A, WAV, FLAC, AAC, OGG, OPUS, AMR, 3GP/3GPP; MP4, MOV, MKV, WEBM, AVI, WMV, MPEG/MPG, M4V (APP02-F045)
  - Smart Import Preview; on-device audio extraction/conversion; automatic sections at natural pauses, never shown as separate meetings
  - Phased transcription; consolidated transcript with global timestamps and speaker continuity; gaps labelled; partial only with approval
  - Credits via APP07-F022 / APP01-F071; MindNote and notes from the whole meeting; desktop, mobile and web

#### APP02-F034 · No original audio download
- **Decision:** COVERED (no separate build)
- **Release:** Built via existing decision
- **Module:** M10 · Import, Export and Data Lifecycle
- **Source:** APP02 Genspark AI Meeting Notes
- **Lives in / covered by:** APP01-F023 (audio export kept)

#### APP02-F035 · AI-training policy
- **Decision:** MUST HAVE (customised)
- **Release:** R1 - first release
- **Module:** M12 · Privacy, Security, Consent and Compliance
- **Source:** APP02 Genspark AI Meeting Notes
- **Finalised requirements:**
  - Opt-in only, OFF by default on every plan; Team/Enterprise never
  - Opted-in contributions limited to the user's own de-identified feedback and corrections; no audio, voices or biometric data
  - Local Only meetings and regulated accounts always excluded; F011/F012 personal learning is not shared-model training

#### APP02-F036 · Account closure and data deletion
- **Decision:** MUST HAVE (customised)
- **Release:** R1 - first release
- **Module:** M11 · Accounts, Plans, Billing, Sync and Admin
- **Source:** APP02 Genspark AI Meeting Notes
- **Finalised requirements:**
  - Cancelling never deletes data; export-everything prompt (APP01-F023.3); 30-day grace with restore
  - Shared links, MCP and calendar revoked immediately; voice profiles deleted immediately
  - Permanent deletion incl. backups within a stated period (legal review); completion confirmation

#### APP02-F037 · AI provider data retention
- **Decision:** MUST HAVE (customised)
- **Release:** R1 - first release
- **Module:** M12 · Privacy, Security, Consent and Compliance
- **Source:** APP02 Genspark AI Meeting Notes
- **Finalised requirements:**
  - Pro: only zero/minimal-retention providers with contractual no-training terms
  - 'Where your data goes' page listing providers and what they keep; BYOK notice that the user's provider terms apply

#### APP02-F038 · Support contact
- **Decision:** COVERED (no separate build)
- **Release:** Built via existing decision
- **Module:** M11 · Accounts, Plans, Billing, Sync and Admin
- **Source:** APP02 Genspark AI Meeting Notes
- **Lives in / covered by:** APP01-F074 + launch support URL

#### APP02-F039 · Recording in the browser
- **Decision:** MUST HAVE (customised)
- **Release:** R1 - first release
- **Module:** M01 · Recording and Capture (phone, desktop, web, watch, quick start, recovery)
- **Source:** APP02 Genspark AI Meeting Notes
- **Finalised requirements:**
  - Microphone-only recording in the owner web app at launch; microphone choice; permission recovery guidance
  - Online-call warning to use desktop app, bot or speakerphone (covers APP02-F049); consent per APP07-F016
  - Saved to the personal cloud library (APP01-F067.1); Local Only clearly unavailable on the web

#### APP02-F040 · Audio input check at start
- **Decision:** MERGED
- **Release:** Built as part of target
- **Module:** M01 · Recording and Capture (phone, desktop, web, watch, quick start, recovery)
- **Source:** APP02 Genspark AI Meeting Notes
- **Lives in / covered by:** APP01-F061 (as APP01-F061.1)

#### APP02-F041 · Interruption, recovery and continuity
- **Decision:** MERGED
- **Release:** Built as part of target
- **Module:** M01 · Recording and Capture (phone, desktop, web, watch, quick start, recovery)
- **Source:** APP02 Genspark AI Meeting Notes
- **Lives in / covered by:** APP01-F007 (as APP01-F007.6)

#### APP02-F042 · Closing the browser during upload
- **Decision:** MERGED
- **Release:** Built as part of target
- **Module:** M01 · Recording and Capture (phone, desktop, web, watch, quick start, recovery)
- **Source:** APP02 Genspark AI Meeting Notes
- **Lives in / covered by:** APP01-F007.6 ('Leave page?' warning)

#### APP02-F043 · Retry when generation fails
- **Decision:** COVERED (no separate build)
- **Release:** Built via existing decision
- **Module:** M01 · Recording and Capture (phone, desktop, web, watch, quick start, recovery)
- **Source:** APP02 Genspark AI Meeting Notes
- **Lives in / covered by:** APP01-F007.5 / F007.3

#### APP02-F044 · Apple Watch records audio itself
- **Decision:** MERGED
- **Release:** Built as part of target
- **Module:** M01 · Recording and Capture (phone, desktop, web, watch, quick start, recovery)
- **Source:** APP02 Genspark AI Meeting Notes
- **Lives in / covered by:** APP01-F059 (as APP01-F059.1, Should Have)

#### APP02-F045 · Extra import formats
- **Decision:** MERGED
- **Release:** Built as part of target
- **Module:** M10 · Import, Export and Data Lifecycle
- **Source:** APP02 Genspark AI Meeting Notes
- **Lives in / covered by:** APP02-F033

#### APP02-F046 · Features differ by platform
- **Decision:** COVERED (no separate build)
- **Release:** Built via existing decision
- **Module:** M16 · Platform Parity
- **Source:** APP02 Genspark AI Meeting Notes
- **Lives in / covered by:** OQ-34 parity matrix

#### APP02-F047 · Typing notes while recording
- **Decision:** COVERED (no separate build)
- **Release:** Built via existing decision
- **Module:** M14 · Office Diary and Personal Notes
- **Source:** APP02 Genspark AI Meeting Notes
- **Lives in / covered by:** APP07-F024 / APP07-F042

#### APP02-F048 · All major languages
- **Decision:** COVERED (no separate build)
- **Release:** Built via existing decision
- **Module:** M02 · Transcription Engine and Models
- **Source:** APP02 Genspark AI Meeting Notes
- **Lives in / covered by:** C-09 / CF-04

#### APP02-F049 · Speakerphone advice
- **Decision:** MERGED
- **Release:** Built as part of target
- **Module:** M01 · Recording and Capture (phone, desktop, web, watch, quick start, recovery)
- **Source:** APP02 Genspark AI Meeting Notes
- **Lives in / covered by:** APP02-F039 (online-call warning)

### 9.4 APP03 Otter.ai (novelty scan)

#### APP03-F001 · In-meeting voice assistant
- **Decision:** EXCLUDED
- **Release:** Never build
- **Module:** M01 · Recording and Capture (phone, desktop, web, watch, quick start, recovery)
- **Source:** APP03 Otter.ai (novelty scan)
- *Note:* Ask AI stays after-meeting only; bot remains silent except its recording notice

#### APP03-F002 · Live Meeting Copilot
- **Decision:** SHOULD HAVE (customised)
- **Release:** Later release
- **Module:** M05 · AI Meeting Notes, Templates and Ask AI
- **Source:** APP03 Otter.ai (novelty scan)
- **Finalised requirements:**
  - Private discreet visual guidance only; never speaks, joins, messages attendees or acts for the user
  - Quiet / Minimal / Detailed modes; enable, pause, resume independently of recording
  - Live Agenda Intelligence; Unanswered Question Radar; Discussion Drift; Decision Clarity; Requirement Gap Detection
  - Participation Balance (optional, no judgemental scoring or emotion analysis); Meeting Pacing; live My Attention Required (feeds APP01-F052)
  - Reuses Recording Bookmarks; floating desktop panel and mobile status surfaces; screen-share protection where possible with warnings
  - Speculative prompts never enter official summaries; Local Only on-device; budgets; F048 protections
- **Sub-requirement APP03-F002.1 · Live Summary and Instant Catch-Up (from APP06-F001)** - SHOULD HAVE (Later)
  - Live Summary panel (discussion, updates, decisions confirmed/awaiting, open questions, actions, current topic) with last-updated time
  - Catch Me Up for late joiners; What Changed? since last check; Decision Watch; lightweight Live Topic Timeline
  - Smart refresh (automatic / less frequent / manual) within budget; Compact / Standard / Detailed
  - Private and provisional; never shared; final notes (APP01-F022/F039) become the record; explicit save to My Thoughts

#### APP03-F003 · Public developer API
- **Decision:** EXCLUDED
- **Release:** Never build
- **Module:** M13 · Integrations and Developer Tools (calendar, destinations, CLI, MCP, deeplinks)
- **Source:** APP03 Otter.ai (novelty scan)
- *Note:* Integrations limited to CLI (APP01-F076), MCP (APP01-F077) and built-in destinations (APP01-F042)

### 9.5 APP04 Fireflies.ai (novelty scan)

#### APP04-F001 · Pre-meeting brief
- **Decision:** EXCLUDED
- **Release:** Never build
- **Module:** M05 · AI Meeting Notes, Templates and Ask AI
- **Source:** APP04 Fireflies.ai (novelty scan)

#### APP04-F002 · Conversation analytics and topic trackers
- **Decision:** SHOULD HAVE (customised)
- **Release:** Later release
- **Module:** M08 · Meeting Library, Titles and Search
- **Source:** APP04 Fireflies.ai (novelty scan)
- **Finalised requirements:**
  - Topic trackers as saved searches that keep watching (built on APP07-F047); keyword alerts for new meetings; post-meeting talk statistics
- **Sub-requirement APP04-F002.1 · Discussion Sentiment and Conversation Climate Insights** - COULD HAVE (Later (optional))
  - Words-only, post-meeting, topic/moment level; descriptive labels (Concerns Raised, Agreement Expressed, Alternative Views, Questions Remaining, Clarification Required, Decision Confirmed)
  - No voice/biometric inference; NO person-level labels, scores, rankings, profiles or performance assessments
  - Off by default; only where legal, privacy and organisational reviews permit; evidence-linked, dismissible; private unless explicitly shared

#### APP04-F003 · Soundbites (shareable audio clips)
- **Decision:** EXCLUDED
- **Release:** Never build
- **Module:** M10 · Import, Export and Data Lifecycle
- **Source:** APP04 Fireflies.ai (novelty scan)

#### APP04-F004 · AI Skills (automatic mini-apps)
- **Decision:** COVERED (no separate build)
- **Release:** Built via existing decision
- **Module:** M05 · AI Meeting Notes, Templates and Ask AI
- **Source:** APP04 Fireflies.ai (novelty scan)
- **Lives in / covered by:** APP01-F039 templates
- **Sub-requirement APP04-F004.1 · Skills library** - COULD HAVE (Later (optional))
  - Browsable library of ready-made extraction templates and recipes (APP05-F001) to install and attach to templates

#### APP04-F005 · Slack and Microsoft Teams
- **Decision:** SHOULD HAVE (customised)
- **Release:** Later release
- **Module:** M13 · Integrations and Developer Tools (calendar, destinations, CLI, MCP, deeplinks)
- **Source:** APP04 Fireflies.ai (novelty scan)
- **Finalised requirements:**
  - Slack/Teams as APP01-F042 destination types: SHOULD HAVE (APP01-F042.1)
  - Asking meeting questions from inside Slack/Teams: COULD HAVE, same access rules, restricted evidence never shown in mixed channels

### 9.6 APP05 Granola (novelty scan)

#### APP05-F001 · Recipes (saved prompt library)
- **Decision:** COULD HAVE
- **Release:** Later release (optional)
- **Module:** M05 · AI Meeting Notes, Templates and Ask AI
- **Source:** APP05 Granola (novelty scan)
- **Finalised requirements:**
  - Personal and ready-made '/' prompts for Ask AI and NanoBot chats; lives in the APP04-F004.1 library

#### APP05-F002 · People and Companies pages
- **Decision:** COULD HAVE
- **Release:** Later release (optional)
- **Module:** M08 · Meeting Library, Titles and Search
- **Source:** APP05 Granola (novelty scan)
- **Finalised requirements:**
  - Owner-only pages per person and company (meetings, open items, decisions, actions) from attendees and confirmed names
  - No sentiment, scoring or biometric data; Company = Client (email domain, editable) when built; OQ-48 stays open for R1

#### APP05-F003 · Sensitive Content Redaction Studio
- **Decision:** MUST HAVE (customised)
- **Release:** R1 - first release
- **Module:** M12 · Privacy, Security, Consent and Compliance
- **Source:** APP05 Granola (novelty scan)
- **Finalised requirements:**
  - Permanent removal of sensitive passages without deleting the meeting; separate from editing and meeting deletion
  - Five stages: Select Content, Refine Audio Range, Review Impact, Authorise, Review Status; nothing applied by closing or swiping
  - Audio Range Editor with waveform and precise handles; silence replaces audio; timeline preserved
  - Reason categories; Impact Preview across all versions, audio, notes, MindNote, AI chats, search, NanoBots, Action Center, recipients, voice examples, sync, exports
  - Before/After preview; biometric or secure confirmation (never a swipe alone); never triggered by transcript text, chat or NanoBots
  - Immediate protection then redaction of ALL versions - explicit exception to APP01-F021/APP07-F043 preserve-originals rules
  - Statuses: Protected-Cleanup Pending, Redaction in Progress, Review Required, Verified Redaction, Restricted by Retention Policy, External Copy Not Recalled
  - Privacy-safe audit (never the removed content); restored meetings can't bring back redacted passages; Local Only on-device
  - Premium native mobile design (iPhone, iPad multi-panel, Android) AND available on desktop and web
- **Sub-requirement APP05-F003.1 · AI sensitive-content suggestions** - MUST HAVE (R1)
  - Optional, switchable; suggests credentials, IDs, financial details; marked unconfirmed; never deletes automatically; Local Only on-device; within budgets

#### APP05-F004 · Phone-call capture
- **Decision:** EXCLUDED
- **Release:** Never build
- **Module:** M01 · Recording and Capture (phone, desktop, web, watch, quick start, recovery)
- **Source:** APP05 Granola (novelty scan)
- *Note:* General import (APP01-F014, APP02-F033 incl. AMR/3GP) and speakerphone capture remain

#### APP05-F005 · Recipients can ask AI about shared notes
- **Decision:** SHOULD HAVE (customised)
- **Release:** Later release
- **Module:** M09 · Sharing and Recipient Experience
- **Source:** APP05 Granola (novelty scan)
- **Finalised requirements:**
  - Signed-in invited recipients only (never anonymous public links); answers only from parts shared with them, with citations
  - Recipients' chats private; owner can disable per share; recipient's own plan pays by default (owner may sponsor within a budget)

### 9.7 APP06 Fathom (novelty scan)

#### APP06-F001 · Live running summary
- **Decision:** MERGED
- **Release:** Built as part of target
- **Module:** M05 · AI Meeting Notes, Templates and Ask AI
- **Source:** APP06 Fathom (novelty scan)
- **Lives in / covered by:** APP03-F002 (as APP03-F002.1)

#### APP06-F002 · AI Scorecards
- **Decision:** MUST HAVE (customised)
- **Release:** R1 - first release
- **Module:** M05 · AI Meeting Notes, Templates and Ask AI
- **Source:** APP06 Fathom (novelty scan)
- **Lives in / covered by:** APP01-F039 (as APP01-F039.2)
- **Finalised requirements:**
  - Meeting checklist scorecards only; NO person performance scoring

#### APP06-F003 · CRM sync
- **Decision:** EXCLUDED
- **Release:** Never build
- **Module:** M13 · Integrations and Developer Tools (calendar, destinations, CLI, MCP, deeplinks)
- **Source:** APP06 Fathom (novelty scan)

### 9.8 APP08 Fellow (novelty scan)

#### APP08-F001 · Meeting cost calculator
- **Decision:** EXCLUDED
- **Release:** Never build
- **Module:** M08 · Meeting Library, Titles and Search
- **Source:** APP08 Fellow (novelty scan)

#### APP08-F002 · Password-protected recaps
- **Decision:** MUST HAVE (customised)
- **Release:** R1 - first release
- **Module:** M09 · Sharing and Recipient Experience
- **Source:** APP08 Fellow (novelty scan)
- **Finalised requirements:**
  - Optional 'Require password' on public links and optionally on invitation links; limits on wrong attempts; works with expiry and rotation
  - Never replaces sign-in for invited recipients; never unlocks more than summary-only on public links; reduces R-10

### 9.9 APP09 Krisp (novelty scan)

#### APP09-F001 · Audio Enhancement and Speech Fidelity
- **Decision:** SPLIT (customised)
- **Release:** R1 core + later parts (see details)
- **Module:** M01 · Recording and Capture (phone, desktop, web, watch, quick start, recovery)
- **Source:** APP09 Krisp (novelty scan)
- **Finalised requirements:**
  - PART A (MUST): Audio Health Assessment; adaptive approach (candidates to evaluate: DeepFilterNet3, RNNoise, Krisp RTC, NVIDIA Maxine, ClearerVoice/MossFormer, WebRTC APM; licensing review); may skip enhancement
  - Noise reduction, echo/reverberation treatment, conservative loudness levelling; never treats participants as noise
  - Meeting Conversation mode keeps all speakers; modes Automatic (default), Gentle, Balanced, Strong, Meeting Conversation, Focused Listening (playback only)
  - Smart transcription-source choice (cleaner sound != better transcript); speech fidelity protection; accents and identities preserved
  - Original always kept (except authorised redaction); enhanced versions labelled; Before/After comparison; Audio Quality Report; Audio Enhancement Studio
  - Integrates import, diarization, dictionary, notes, MindNote, export, redaction, Local Only on-device, credits, recovery
  - PART B (COULD): live virtual microphone for outgoing voice on supported desktops

#### APP09-F002 · Listener-side accent clarity
- **Decision:** EXCLUDED
- **Release:** Never build
- **Module:** M01 · Recording and Capture (phone, desktop, web, watch, quick start, recovery)
- **Source:** APP09 Krisp (novelty scan)
- *Note:* No accent conversion anywhere; accents always preserved (APP09-F001)

### 9.10 APP10 Notta (novelty scan)

#### APP10-F001 · Dedicated hardware recorder support
- **Decision:** COVERED (no separate build)
- **Release:** Built via existing decision
- **Module:** M10 · Import, Export and Data Lifecycle
- **Source:** APP10 Notta (novelty scan)
- **Lives in / covered by:** APP01-F014 / APP02-F033 (file import)
- **Sub-requirement APP10-F001.1 · Pair and auto-sync with supported recorders** - COULD HAVE (Later (optional))
  - Direct connection to partner devices; new recordings pulled via APP01-F007.3; optional channel joining (APP07-F018); consent and enhancement apply
- *Note:* Own branded device: not decided - revisit in wave 3 (Plaud, Omi)

#### APP10-F002 · Bookmark digest in exports
- **Decision:** MERGED
- **Release:** Built as part of target
- **Module:** M10 · Import, Export and Data Lifecycle
- **Source:** APP10 Notta (novelty scan)
- **Lives in / covered by:** APP01-F023 (as APP01-F023.4)

#### APP10-F003 · Meeting scheduler and booking links
- **Decision:** MUST HAVE (customised)
- **Release:** R1 - first release
- **Module:** M13 · Integrations and Developer Tools (calendar, destinations, CLI, MCP, deeplinks)
- **Source:** APP10 Notta (novelty scan)
- **Finalised requirements:**
  - Booking pages showing free/busy only; spam limits; calendar write requested when enabled (narrows OQ-27)
  - Video links: user's personal link by default plus automatic Zoom/Meet/Teams link creation where connected
  - ADVANCED at launch: durations, working hours, buffers, minimum notice, daily limits, time zones, reschedule/cancel, multiple meeting types, custom questions, reminders, approval or payment steps
  - Booking payments separate from app subscription billing (APP01-F071); payment provider OQ-55; reminder channels OQ-56
  - Booked meetings can carry the recording notice (APP07-F052) and be marked for the bot (consent per APP02-F002)

### 9.11 APP11 Read AI (novelty scan)

#### APP11-F001 · Email-based AI assistant
- **Decision:** SHOULD HAVE (customised)
- **Release:** Later release
- **Module:** M13 · Integrations and Developer Tools (calendar, destinations, CLI, MCP, deeplinks)
- **Source:** APP11 Read AI (novelty scan)
- **Finalised requirements:**
  - Scheduling by email via APP10-F003; answers from meetings ONLY with content the sender may already see (APP07-F032 / UF-02 audience rule) or owner-approved
  - Away replies allowed; every reply clearly signed as the user's AI assistant, never as the user
  - Incoming emails untrusted (APP01-F048); cannot authorise actions or widen access; replies logged for the owner

#### APP11-F002 · Unified search beyond meetings
- **Decision:** COULD HAVE
- **Release:** Later release (optional)
- **Module:** M08 · Meeting Library, Titles and Search
- **Source:** APP11 Read AI (novelty scan)
- **Finalised requirements:**
  - Read-only opt-in sources: email and cloud documents (Drive, OneDrive); cited and linked; private; never in shared answers; NO CRM sources

#### APP11-F003 · Native in-call add-ons (bot-free capture)
- **Decision:** SHOULD HAVE
- **Release:** Later release
- **Module:** M01 · Recording and Capture (phone, desktop, web, watch, quick start, recovery)
- **Source:** APP11 Read AI (novelty scan)
- **Finalised requirements:**
  - Fifth capture route on platforms with official support (Google Meet, Zoom, Teams first); per-meeting choice with fallback to bot/desktop
  - Same consent and privacy rules; Live Copilot panel can appear inside the call; per-platform approvals under OQ-16

### 9.12 APP12 tl;dv (novelty scan)

#### APP12-F001 · Multi-meeting and recurring AI reports
- **Decision:** MUST HAVE (customised)
- **Release:** R1 - first release
- **Module:** M05 · AI Meeting Notes, Templates and Ask AI
- **Source:** APP12 tl;dv (novelty scan)
- **Finalised requirements:**
  - Report builder: meetings by date, client, project, series, tag + report templates; cited reports saved and exportable
  - Recurring schedules; R1 delivery in-app and email (Slack/Teams/Drive when APP01-F042 ships)
  - Budget check per run; private by default; never ranks or scores people; one shared engine with UF-02 NanoBot briefings

### 9.13 APP13 Plaud (novelty scan)

#### APP13-F001 · Photo moments during recording
- **Decision:** MUST HAVE
- **Release:** R1 - first release
- **Module:** M01 · Recording and Capture (phone, desktop, web, watch, quick start, recovery)
- **Source:** APP13 Plaud (novelty scan)
- **Finalised requirements:**
  - User-taken photos (e.g., whiteboards, slides) pinned to the timestamp; text readable and searchable; in notes and exports
  - Covered by redaction (APP05-F003); not video (APP02-F006 exclusion unaffected)

#### APP13-F002 · Infographics from meetings
- **Decision:** MUST HAVE
- **Release:** R1 - first release
- **Module:** M05 · AI Meeting Notes, Templates and Ask AI
- **Source:** APP13 Plaud (novelty scan)
- **Finalised requirements:**
  - One-tap static, shareable one-page visual summary (decisions, timeline, owners); exported via APP01-F023; complements UF-01 MindNote

#### APP13-F003 · Personal AI memory
- **Decision:** SHOULD HAVE
- **Release:** Later release
- **Module:** M05 · AI Meeting Notes, Templates and Ask AI
- **Source:** APP13 Plaud (novelty scan)
- **Finalised requirements:**
  - Opt-in memory of preferences and context; view, edit or delete every memory
  - Personal, not model training (APP02-F035); never learned from Local Only meetings in the cloud; never biometric

#### APP13-F004 · Own branded hardware device
- **Decision:** EXCLUDED
- **Release:** Never build
- **Module:** M01 · Recording and Capture (phone, desktop, web, watch, quick start, recovery)
- **Source:** APP13 Plaud (novelty scan)
- *Note:* Closes option C of APP10-F001

### 9.14 APP14 Omi (novelty scan)

#### APP14-F001 · Always-on ambient capture
- **Decision:** SHOULD HAVE (customised)
- **Release:** Later release
- **Module:** M01 · Recording and Capture (phone, desktop, web, watch, quick start, recovery)
- **Source:** APP14 Omi (novelty scan)
- **Finalised requirements:**
  - Keep-or-discard buffer: audio held briefly and discarded automatically unless the user taps Keep for that conversation
  - Available only after legal review approval; kept conversations follow consent rules; scoped exception to APP07-F016

### 9.15 APP15 HappyScribe (novelty scan)

#### APP15-F001 · Human-verified transcripts (paid)
- **Decision:** SHOULD HAVE
- **Release:** Later release
- **Module:** M02 · Transcription Engine and Models
- **Source:** APP15 HappyScribe (novelty scan)
- **Finalised requirements:**
  - Opt-in per meeting; vetted professionals under confidentiality agreements; never for Local Only meetings; paid separately from AI credits

#### APP15-F002 · Low-confidence word review
- **Decision:** MERGED
- **Release:** Built as part of target
- **Module:** M02 · Transcription Engine and Models
- **Source:** APP15 HappyScribe (novelty scan)
- **Lives in / covered by:** APP01-F021 (as APP01-F021.1, Should Have)

### 9.16 APP16 meetergo Log (novelty scan)

#### APP16-F001 · Automatic meeting detection on desktop
- **Decision:** MUST HAVE
- **Release:** R1 - first release
- **Module:** M01 · Recording and Capture (phone, desktop, web, watch, quick start, recovery)
- **Source:** APP16 meetergo Log (novelty scan)
- **Finalised requirements:**
  - Detects Zoom/Teams/Meet calls and PROMPTS 'Meeting detected: Record?' - never silent auto-recording; linked to calendar event with attendee names

#### APP16-F002 · Verifiable Local Only (privacy proof)
- **Decision:** COULD HAVE
- **Release:** Later release (optional)
- **Module:** M12 · Privacy, Security, Consent and Compliance
- **Source:** APP16 meetergo Log (novelty scan)
- **Finalised requirements:**
  - Privacy panel showing bytes sent per Local Only meeting and a log of any network activity

#### APP16-F003 · Data residency choice
- **Decision:** COULD HAVE
- **Release:** Later release (optional)
- **Module:** M12 · Privacy, Security, Consent and Compliance
- **Source:** APP16 meetergo Log (novelty scan)
- **Finalised requirements:**
  - Account-level choice of storage region (e.g., EU, India, US); launch hosting region is OQ-57

### 9.17 User-defined feature

#### UF-01 · MindNote - visual, audio-linked meeting mind map
- **Decision:** MUST HAVE (customised)
- **Release:** R1 - first release
- **Module:** M06 · MindNote (visual meeting intelligence)
- **Source:** User-defined feature
- **Finalised requirements:**
  - Independent capability (distinct from My Thoughts, Private Personal Summary, Action Center); from Library and meeting details
  - MUST: automatic generation (never invents), interactive map (layouts, themes, full screen), audio-linked nodes, MindNote Timeline,
  - MUST: Mind Map / Timeline / Evidence Explorer views, topic relationships (stated vs suggested), templates, Custom Dictionary,
  - MUST: speaker filters, search (linked to APP07-F047), non-destructive editing (APP07-F043), action/question nodes linking to APP01-F052,
  - MUST: private owner annotations, export (PDF, PNG, SVG, Markdown, editable mind-map) and presentation, sharing (private default, read-only), deletion within APP01-F060.2, cost transparency and Local Only on-device
  - SHOULD: Cross-Meeting Knowledge Atlas, MindNote Ask AI, knowledge gap/contradiction spotting, collaborative review
  - COULD: Live MindNote preview, AI visual brainstorming
- **Sub-requirement UF-01.1 · Pins** - MUST HAVE (R1)
  - Pin/unpin nodes; My Pins section with jump to node, transcript and audio; private notes, labels, categories
  - Survive layout changes and regeneration; owner-only; distinct from Bookmarks (APP01-F059) and Saved passages (APP07-F047)
- **Sub-requirement UF-01.2 · Discussion Evolution** - MUST HAVE (R1)
  - Decision Evolution core view (MUST): proposal -> alternatives -> objections -> clarifications -> decision, with evidence; 'unresolved' never invented
  - Enhanced Topic Evolution view (SHOULD): richer chronology, disagreements, topics without decisions; switch views keeping place
  - Within one meeting; APP07-F047 Topic History Timeline covers cross-meeting

#### UF-02 · Team Chat and NanoBot Collaboration Hub
- **Decision:** SPLIT (customised)
- **Release:** R1 core + later parts (see details)
- **Module:** M17 · Team Chat and NanoBots
- **Source:** User-defined feature
- **Finalised requirements:**
  - R1 (MUST): email-based connections and invitations; direct messages; group chats; Meeting Rooms linked to meetings; NanoBots in DMs and groups
  - LATER (SHOULD, with team release): team workspaces, channels, workspace admin; custom NanoBot creation templates; multi-NanoBot hand-offs
  - NanoBots: KnowledgeBot, SummaryBot, ActionBot, MindNoteBot, RequirementsBot, DecisionBot, FollowUpBot, MeetingDelegateBot, PrivacyBot - reuse existing engines
  - NanoBots respond only when DM'd or @mentioned; reveal only what the whole audience may see; read-only by default; approval for changes/actions; never impersonate
  - Actions flow into APP01-F052 only; external execution stays APP01-F052 Could Have scope
  - Each NanoBot shows which account/budget pays (Pro, BYOK, approved workspace budget)
  - Sharing meeting content into chat follows APP07-F032/F033 (summary-only suggested); chat search, Files, Activity Center, offline drafts
  - User's two workflow diagrams (email-based chat; NanoBot assistance) are the functional reference

## 10. Candidate features

- **CF-01 · Slides generation:** pending decision
- **CF-02 · Dictate into notes by voice:** fulfilled by APP07-F024
- **CF-03 · Recording consent and notice:** confirmed in scope; legal review
- **CF-04 · Translation:** pending; Genspark notes-language design recorded as blueprint (APP02-F025)

## 11. AI recommendations awaiting approval (NOT requirements - do not implement)

- F001 plain-label model display
- F009 backup model only at the same privacy level
- F016 speaker count from calendar attendees
- F017 name picker from attendees and team members
- F018 add Speaker identification to Local Only capability list
- F021 edit permission, tracked edit copies, corrections feed learning
- F034 automatic meaning-preservation check (with OQ-19)
- F037 spoken punctuation off by default for meetings
- F063 never auto-copy meeting content
- F075 help-assistant guardrails
- Local Only honesty text (learned words; session refresh)
- Confirm the proposed 15 vocabulary categories
- Hide public summary pages from search engines
- [live] and pause markers in Markdown copies

## 12. Open questions

| ID | Question | Status |
|---|---|---|
| OQ-01 | Which on-device speech model is bundled? (Parakeet V2 leading candidate) | open |
| OQ-02 | Which on-device AI model writes summaries in Local Only mode (iOS and Android)? | open |
| OQ-03 | Can users without a key use cloud processing? (monetisation) | resolved: Freemium Pro + BYOK (APP01-F071) |
| OQ-04 | Whose key pays when a teammate re-transcribes? | deferred: team release |
| OQ-05 | Which transcript version feeds the summary? | open |
| OQ-06 | How does live speaker identification work and how are speakers named? | answered by research: APP07-F014 matrix (confirm at consolidation) |
| OQ-07 | Which vocabulary categories ship? | resolved: ~15 industries; full list pending confirmation |
| OQ-08 | Who approves learned words before they enter the dictionary? | open |
| OQ-09 | Which route does audio take to cloud models in the first release? | partial: Pro via backend; BYOK route open |
| OQ-10 | Can app-store size limits accommodate the bundled model? | open |
| OQ-11 | What are the minimum device requirements? | open |
| OQ-12 | Who may rename speakers in shared meetings? | resolved: editors with permission rename (APP07-F013) |
| OQ-13 | What happens to user edits when notes are regenerated? | resolved: non-destructive regeneration (APP07-F043) |
| OQ-14 | Which transcript version triggers automatic notes? | open |
| OQ-15 | What are the remaining Excel export columns? | open |
| OQ-16 | Which meeting platforms does the bot support first, and what approvals are needed? | open (extended): bot approvals plus in-call add-on availability/approvals per platform (APP11-F003); 5 bot platforms decided |
| OQ-17 | Who can delete a shared meeting; workspace retention policy? | deferred: team release (owner controls in first release) |
| OQ-18 | Whose replacement rules apply to shared meetings? | deferred: team release |
| OQ-19 | Testable definition of 'factual meaning' for replacements and clean-up | open |
| OQ-20 | Who curates and licenses the vocabulary categories? | open |
| OQ-21 | Apply spoken self-corrections in Standard/Professional clean-up? | open |
| OQ-22 | How do clean-up tone and mode combine? | open |
| OQ-23 | Are templates personal, shared, or both? | deferred: team release (personal in first release) |
| OQ-24 | Are task tools back in scope? | resolved: Jira/tasks via APP01-F052 (Could Have) |
| OQ-25 | Approver role for approval-based publishing | deferred: team release |
| OQ-26 | Automatic generation vs template confirmation (F045) and budget check (APP07-F022): order of checks | open (extended): order of template confirmation (F045) and budget check (APP07-F022) before generation |
| OQ-27 | Calendar WRITE permission for meeting scheduling (F052) | partial: calendar write requested when invite notices (APP07-F052) or the scheduler (APP10-F003) are enabled; F052 scheduling execution open |
| OQ-28 | Where do keyboard dictations live; do dictionary and replacements apply? | open |
| OQ-29 | Priority of the Android quick-record equivalent (F055) | open |
| OQ-30 | Bookmarks on phone and Live Activity; Wear OS equivalent? | open (extended): bookmarks on phone/Live Activity; Wear OS equivalent incl. watch recording (APP01-F059.1) |
| OQ-31 | Silence threshold and response timeout for forgot-to-stop (F062) | open |
| OQ-32 | First-release default for personal dictation history | open |
| OQ-33 | Should analytics/telemetry rules become app-wide NFRs? | open |
| OQ-34 | Desktop feature parity matrix for the first release | open (extended): phone, iPad, desktop, web and watch parity, incl. Redaction Studio on all |
| OQ-35 | How long an offline session stays valid | open |
| OQ-36 | Temporary server-audio retention policy for launch | open: own-server temporary audio window; provider-side principle set by APP02-F037 |
| OQ-37 | Windows equivalent of macOS Accessibility window-reading | open |
| OQ-38 | Confidence threshold for automatically applied speaker names | open |
| OQ-39 | Default selection in the export prompt for contact-only names | open |
| OQ-40 | How do non-user participants give biometric enrolment consent? | open |
| OQ-41 | Teammate renames vs biometric profile refinement | open: team release |
| OQ-42 | One consistent status vocabulary across F007.1-F007.4, F060, F069 | open (extended): unify status words across F007.1-F007.5, F060/F060.2, F069, APP01-F052, APP07-F017.2 |
| OQ-43 | Default resume window for APP07-F023 | open |
| OQ-44 | Office Diary scope beyond My Thoughts, and navigation placement | open |
| OQ-45 | Do invited recipients need an account? | resolved: yes, register and sign in (APP07-F033) |
| OQ-45b | Do public-link viewers need an account? | resolved: no, anonymous summary-only viewing (APP07-F031) |
| OQ-46 | Does confirming a share during processing also deliver remaining parts when ready? | open |
| OQ-47 | Naming: saved search results vs Bookmarks | resolved: 'Saved passages'; Bookmarks = recording markers; Pins = MindNote |
| OQ-48 | Define 'Project' and 'Client' as user-managed data entities (used by F045, F047, F051) | open |
| OQ-49 | Do BYOK users need credits or Pro to use the meeting bot? | open |
| OQ-50 | How is an account recognised as organisation-managed (SSO, verified domain, admin-created)? | open: team release |
| OQ-51 | Default threshold for automatic resume after short interruptions (APP01-F007.6) | open |
| OQ-52 | Should Team Chat direct messages be end-to-end encrypted (limits NanoBot access)? | open |
| OQ-53 | Chat safety for external users: blocking, reporting, spam limits | open |
| OQ-54 | Default retention for chat messages and files | open |
| OQ-55 | Which payment provider handles booking payments, and in which countries? | open |
| OQ-56 | Booking reminder channels: email only, or also SMS/WhatsApp? | open |
| OQ-57 | Launch hosting region(s) for cloud data and processing | open |

## 13. Risks and known R1 limitations

| ID | Risk | Status |
|---|---|---|
| R-01 | Large first-release scope (iOS, Android, desktop, owner web app, watch; 5-platform bot; payments; on-device models; live naming; biometrics; CLI; MCP; Migration Studio; MindNote; cloud library) | active |
| R-02 | Multiple on-device models on phones (size, memory, minimum devices); partly mitigated by F034 reusing the summary model | active |
| R-03 | Live / on-device speaker identification on phones is unproven; addressed by APP07-F014 matrix | active |
| R-04 | Not assigned | n/a |
| R-05 | Multi-device timing alignment for merged channels (F020, F058, APP07-F018) | active |
| R-06 | Entitlement timing tied to F071 | resolved: F071 ships in first release |
| R-07 | Live names depend on meeting-app layouts (APP07-F002) | active |
| R-08 | Biometric compliance across jurisdictions (APP07-F012, RG-02) | active |
| R-09 | Voice-recognition accuracy across phones, laptops and rooms | active |
| R-10 | Anonymous public-link exposure (summary only; stopped by rotation, not per viewer) | active |
| R-11 | Bot identity and impersonation (free-text bot name, APP02-F005); platform bot policies unverified | active: legal review |
| R-12 | Server-side custody of BYOK keys used on the web (APP01-F068 web vault) | active: security design |

**Known R1 limitations (by decision):**

- No team workspace until F067 (per-meeting sharing with specific people IS available)
- Personal rules and dictionaries cannot move between devices (F079, F067 later)
- iPhone keyboard needs Full Access until F063 fallback ships
- No retention controls for personal dictations (F064 later; OQ-32)
- No Android system-wide dictation button (F054 later)
- Temporary server-audio retention policy needed (OQ-36)
- Live names show exactly as in the meeting window until invitee matching (APP07-F003.2)
- New cloud transcript versions start with automatic labels (APP07-F007 later)
- AI notes use the transcript only; no calendar/agenda context to the AI (F043 later)
- No in-app support form (F074 later); basic support URL needed
- Ask AI chat, 'Share this answer' and chat email commands arrive with APP07-F044 (Should Have)
- Bots record audio only (no video)
- MindNote Atlas, Ask, gap detection and collaborative review arrive later (Should Have)
- Meetings NOT opted into the cloud library stay on the device that recorded them
- Local Only is not available on the web app
- Apple Watch records audio only after APP01-F059.1 ships (launch: remote control and bookmarks)
- No team workspaces or channels in Team Chat until the team release (UF-02 later parts)
- Recurring report delivery to Slack/Teams/Drive waits for APP01-F042 (R1: in-app and email)
- Ambient capture only after legal approval (APP14-F001, Should Have)

## 14. Verbatim specification appendix (status)

The product owner provided full written specifications for the customised features below. This version stores them as condensed requirement bullets (Section 9). Verbatim texts will be appended here in upcoming versions; once appended, they are authoritative over the condensed bullets.

APP01-F004, APP01-F011, APP01-F020, APP01-F022, APP01-F023, APP01-F024, APP01-F027, APP01-F030, APP01-F031, APP01-F033, APP01-F034, APP01-F036, APP01-F039, APP01-F042, APP01-F043, APP01-F044, APP01-F045, APP01-F051, APP01-F052, APP01-F055, APP01-F057, APP01-F058, APP01-F059, APP01-F060, APP01-F061, APP01-F062, APP01-F066, APP01-F067, APP01-F068, APP01-F069, APP01-F070, APP01-F071, APP01-F072, APP01-F074, APP01-F076, APP01-F077, APP01-F078, APP01-F079, APP07-F003, APP07-F006, APP07-F008, APP07-F010, APP07-F012, APP07-F013, APP07-F015, APP07-F016, APP07-F017, APP07-F018, APP07-F022, APP07-F023, APP07-F024, APP07-F031, APP07-F032, APP07-F033, APP07-F035, APP07-F042, APP07-F043, APP07-F044, APP07-F045, APP07-F047, APP07-F048, APP07-F051, APP07-F052, APP02-F002, APP02-F004, APP02-F008, APP02-F009, APP02-F015, APP02-F022, APP02-F023, APP02-F024, APP02-F033, APP02-F035, APP02-F036, APP02-F037, APP02-F039, APP03-F002, APP04-F002, APP04-F005, APP05-F003, APP05-F005, APP06-F002, APP08-F002, APP09-F001, APP10-F003, APP11-F001, APP12-F001, APP14-F001, UF-01, UF-02

## 15. Researched application inventory

| ID | Application | Website | Category | Research status | Selection status |
|---|---|---|---|---|---|
| APP01 | Spokenly | spokenly.app | AI dictation / voice-to-text | Researched (79 features, 6 batches) | Baseline v1.0 locked |
| APP02 | Genspark AI Meeting Notes | genspark.ai | AI meeting notes in an agent platform | Researched (49 features, 4 batches) | Baseline v1.0 locked |
| APP03 | Otter.ai | to confirm | Meeting transcription | Novelty scan done (wave 1) | Decided: new features only |
| APP04 | Fireflies.ai | to confirm | Meeting intelligence | Novelty scan done (wave 1) | Decided: new features only |
| APP05 | Granola | to confirm | Bot-free AI notepad | Novelty scan done (wave 1) | Decided: new features only |
| APP06 | Fathom | to confirm | Meeting note taker | Novelty scan done (wave 1) | Decided: new features only |
| APP07 | Wispr Flow Notetaker | wisprflow.ai | Dictation + notetaker (Mac, Windows, iPhone) | Researched (52 features, 4 batches); Batch 5 privacy/retention/plans not researched | Baseline v1.0 locked |
| APP08 | Fellow | to confirm | Meeting management | Novelty scan done (wave 2) | Decided: new features only |
| APP09 | Krisp | to confirm | Meeting assistant | Novelty scan done (wave 2) | Decided: new features only |
| APP10 | Notta | to confirm | Transcription and notes | Novelty scan done (wave 2) | Decided: new features only |
| APP11 | Read AI | to confirm | Meeting analytics | Novelty scan done (wave 2) | Decided: new features only |
| APP12 | tl;dv | to confirm | Meeting recorder (identity to confirm) | Novelty scan done (wave 2) | Decided: new features only |
| APP13 | Plaud Note / Note Pro | to confirm | Hardware recorder + app | Novelty scan done (wave 3) | Decided: new features only |
| APP14 | Omi | to confirm | Wearable AI note taker | Novelty scan done (wave 3) | Decided: new features only |
| APP15 | HappyScribe | happyscribe.com | Transcription platform | Novelty scan done (wave 3) | Decided: new features only |
| APP16 | meetergo Log | meetergo.com | On-device meeting notes | Novelty scan done (wave 3) | Decided: new features only |

## 16. Change log

- **CKPT-001** (28 Nov 2026): APP01 Spokenly locked; APP07 Batches 1-2.
- **CKPT-002** (29 Nov 2026): APP07 Batches 3-4 and lock; APP02 Batches 1 and 3; UF-01 MindNote; C-03/C-10 amendments.
- **CKPT-003** (29 Nov 2026): APP02 Batches 2 and 4 and lock; owner web app; cloud library; web key vault; Recovery Center.
- **CKPT-004** (29 Nov 2026): consolidated into this single master file with agent instructions, R1 scope by module, later scope, and not-built register.
- **CKPT-005** (29 Nov 2026): novelty scan wave 1 (APP03 Otter, APP04 Fireflies, APP05 Granola, APP06 Fathom); UF-02 Team Chat and NanoBots; iPad first-class (C-03); Slack/Teams destinations; checklist scorecards; OQ-52..54.
- **CKPT-006** (29 Nov 2026): novelty scan wave 2 (APP08 Fellow, APP09 Krisp, APP10 Notta, APP11 Read AI, APP12 tl;dv); password links; audio enhancement; scheduler; reports; email assistant; in-call add-ons; C-11 amended; OQ-55..56.
- **CKPT-007** (29 Nov 2026): novelty scan wave 3 (APP13 Plaud, APP14 Omi, APP15 HappyScribe, APP16 meetergo Log) - all 16 apps covered; photo moments; infographics; desktop meeting detection; ambient buffer (legal); OQ-57.
- **CKPT-008** (29 Nov 2026): Phase 5 consolidation - 21 canonical services, 27-item cross-verification register, 71-task agent build guide with execution waves, traceability matrix and machine-readable plan (PART B).

---

# PART B - PHASE 5 CONSOLIDATION AND AGENTIC BUILD GUIDE

## 17. Consolidation strategy

1. **One concept, one home.** Every capability is owned by exactly one canonical service (Section 18); features reuse services instead of re-implementing them.
2. **Policy engines, not scattered checks.** Consent, access, metering/budget and prompt-injection protection are central services every feature must call.
3. **Lineage over copies.** Every derived artifact records its sources so deletion, redaction, revocation and account closure propagate completely.
4. **One state machine registry and one versioning service** so statuses and versions are never re-invented per feature.
5. **Flags and gates.** Unapproved or legally gated capability (RG-01, RG-02) ships dark until its gate passes.
6. **R1 discipline.** Later items appear only as data-model hooks; they are never built in R1.

## 18. Canonical service architecture (21 services)

| ID | Service | Responsibility | R1 items owned | Later hooks |
|---|---|---|---|---|
| CS-01 | Identity, Accounts and Entitlement | Accounts, sessions, plans, credits, metering, budgets, BYOK credentials, account closure | 7: APP01-F070, APP01-F071, APP01-F071.1, APP07-F022, APP01-F005, APP01-F068, APP02-F036 | APP01-F072, APP07-F015, APP01-F074, APP01-F075, APP01-F066 |
| CS-02 | Canonical Data Model and Artifact Versioning | Meeting, RecordingSession, Channel, Artifact, Version, Anchor, Person, Client/Project; one versioning service for transcripts, notes, templates, MindNotes, audio | 5: APP01-F008, APP01-F025, APP01-F025.1, APP07-F043, APP02-F015 | - |
| CS-03 | Storage, Sync and Local Only | Device storage, personal cloud library, sync safeguards, Local Only enforcement | 3: APP01-F067, APP01-F067.1, APP01-F004 | APP01-F069, APP16-F002, APP16-F003 |
| CS-04 | Capture and Recording Sessions | Single RecordingSession abstraction for every capture source (phone, iPad, desktop, web, watch, phone-as-mic channels, bot, add-on, import) | 13: APP01-F024, APP01-F055, APP01-F055.1, APP01-F058, APP01-F059, APP07-F018, APP07-F023, APP02-F039, APP13-F001, APP16-F001, APP01-F061, APP01-F061.1, APP01-F062 | APP01-F057, APP01-F059.1, APP11-F003, APP14-F001, APP10-F001.1 |
| CS-05 | Processing Center, Reliability and Recovery | Background job queue, progress/ETA, offline upload, diagnostics, crash and continuity recovery | 7: APP01-F007, APP01-F007.1, APP01-F007.2, APP01-F007.3, APP01-F007.4, APP01-F007.5, APP01-F007.6 | - |
| CS-06 | Media Pipeline and Import | Import, large media, conversion, segmentation, enhancement, migration studio | 5: APP01-F014, APP01-F015, APP02-F033, APP09-F001, APP07-F051 | - |
| CS-07 | Transcription Orchestrator | Engine catalogue, on-device/cloud/BYOK routing, bundled model, live and post transcription, multichannel merge, transcript editor | 7: APP01-F001, APP01-F002, APP01-F006, APP01-F010, APP01-F012, APP01-F020, APP01-F021 | APP01-F003, APP01-F021.1, APP15-F001 |
| CS-08 | Speaker Identity Resolution | Diarization (local/online), naming sources with precedence, stable speaker IDs, consent-gated recognition | 16: APP01-F016, APP01-F017, APP01-F017.1, APP01-F017.2, APP01-F018, APP07-F002, APP07-F003, APP07-F003.1, APP07-F004, APP07-F006, APP07-F008, APP07-F009, APP07-F010, APP07-F011, APP07-F012, APP07-F014 | APP07-F003.2, APP07-F007, APP07-F013 |
| CS-09 | Text Processing Pipeline | Dictionary, categories, limits, learning, replacements (pre/post AI), clean-up modes, tone, paragraphs, smart spacing | 12: APP01-F011, APP01-F026, APP01-F027, APP01-F028, APP01-F029, APP01-F030, APP01-F031, APP01-F033, APP01-F034, APP01-F035, APP01-F036, APP01-F038 | APP01-F037, APP01-F079 |
| CS-10 | AI Generation Engine | One engine with prompt-injection guard, evidence linking and budget gate for notes, titles, MindNote, infographics, scorecards, reports; Template and Prompt Library; shared drafting service | 13: APP01-F022, APP01-F039, APP01-F039.1, APP01-F039.2, APP07-F042, APP07-F045, APP06-F002, APP12-F001, APP13-F002, UF-01, UF-01.1, UF-01.2, APP07-F048 | APP01-F009, APP01-F043, APP01-F044, APP01-F045, APP04-F004.1, APP05-F001, APP13-F003, APP03-F002, APP03-F002.1 |
| CS-11 | Knowledge Index, Search and Answer Service | One permission-filtered index with scopes; Retrieval and Answer service reused by Ask AI, NanoBots, recipients, email assistant, MCP | 4: APP07-F047, APP02-F020, APP01-F077, APP01-F077.1 | APP07-F044, APP05-F005, APP04-F002, APP04-F002.1, APP05-F002, APP11-F002, APP11-F001 |
| CS-12 | Actions and Follow-ups | Unified Action Center, owner reassignment workflow, drafts, My Attention Required | 1: APP01-F052 | APP01-F051, APP02-F023 |
| CS-13 | Calendar, Bot and Scheduling | Calendar read/write, Upcoming list, bot platform (5 platforms), delegation, alerts, booking scheduler, invite notices | 14: APP07-F017, APP07-F017.1, APP07-F017.2, APP07-F017.4, APP02-F002, APP02-F004, APP02-F005, APP02-F007, APP02-F008, APP02-F009, APP02-F012, APP02-F011, APP10-F003, APP07-F052 | APP07-F017.3 |
| CS-14 | Consent, Privacy and Compliance Gates | Consent gate, prompt-injection protection (RG-01), redaction, training policy, provider data rules, legal gates | 6: APP07-F016, APP01-F048, APP05-F003, APP05-F003.1, APP02-F035, APP02-F037 | APP01-F013 |
| CS-15 | Access Policy and Sharing | One policy engine for every sharing path: invitations, public links, passwords, recipient viewer, chats, destinations | 10: APP07-F031, APP07-F032, APP07-F032.1, APP07-F033, APP07-F033.1, APP07-F033.2, APP07-F035, APP07-F035.1, APP02-F022, APP08-F002 | APP07-F030 |
| CS-16 | Lifecycle, Deletion, Export and Archive | Lineage-driven deletion and recovery, export/render service, full account archive | 9: APP01-F023, APP01-F023.1, APP01-F023.2, APP01-F023.3, APP01-F023.4, APP01-F060, APP01-F060.1, APP01-F060.2, APP02-F024 | - |
| CS-17 | Personal Notes and Dictation | Office Diary store for all personal content; iPhone keyboard dictation | 2: APP07-F024, APP01-F053 | APP07-F024.1, APP01-F054, APP01-F063, APP01-F064 |
| CS-18 | Team Chat and NanoBots | Messaging infrastructure; NanoBots reuse CS-10/11/12 engines | 1: UF-02 | - |
| CS-19 | Integrations and Developer Surface | Built-in exports (Notion, Google Docs, Word), CLI, deeplinks, connectors | 2: APP01-F076, APP01-F078 | APP01-F042, APP01-F042.1, APP04-F005 |
| CS-20 | Notifications, Scheduler and Digests | Cross-cutting: one notification service (dedupe, privacy-safe previews) and one scheduler/digest engine (reports, briefings, alerts) | 0: cross-cutting | - |
| CS-21 | Client Applications and Design System | iPhone, iPad, Android, Mac/Windows desktop, owner web app, recipient web viewer, Apple Watch; shared design system | 0: cross-cutting | - |

## 19. Cross-verification results

### 19.1 Automated checks (all passing)

| Check | Result |
|---|---|
| R1 items found | 137 |
| R1 items owned by exactly one service | 137 / 137 |
| R1 items covered by at least one build task | 137 / 137 |
| Build tasks referencing non-R1 items | 0 |
| Excluded items referenced anywhere in the plan | 0 |
| Later items without a service hook | 0 |
| Task dependency cycles | 0 |
| Invalid task or service references | 0 |

### 19.2 Duplication, dependency and gap register

Status: **RULE** = consolidation rule proposed (needs product-owner approval in T-0.1); **BLOCK** = decision required before dependent tasks; **OK** = already resolved.

| ID | Type | Finding | Resolution | Status |
|---|---|---|---|---|
| X-01 | DEP | UF-02 NanoBots (R1) reuse Ask AI (APP07-F044, Should Have) | Build the Retrieval and Answer service (CS-11) at R1; Ask AI screens stay Should Have (mirrors the approved shared drafting-service decision) | **RULE** |
| X-02 | DEP | UF-02 'NanoBot memory' vs Personal AI memory (APP13-F003, Should Have) | R1 NanoBots keep conversation history only; long-term memory arrives with APP13-F003 | **RULE** |
| X-03 | DUP | Five scheduled outputs: APP12-F001 recurring reports, UF-02 briefings, APP01-F052 follow-up briefing, APP07-F017.2 digests, APP04-F002 keyword alerts | One scheduler/digest engine (CS-20); extends the approved APP12-F001/UF-02 shared-engine decision | **RULE** |
| X-04 | GAP | APP07-F024 Office Diary (R1) scope undefined (OQ-44) | Proposed R1 scope: My Thoughts, Private Personal Summaries, saved Live takeaways, Action Center personal notes, recipient notes | **BLOCK** |
| X-05 | DUP | 12+ separate status lists (F007.1-F007.6, F060/F060.2, F069, APP01-F052, APP07-F017.2, APP02-F033, APP05-F003, APP09-F001, UF-02 invitations) (OQ-42) | One State Machine Registry: one machine per domain (Recording, Processing, Upload, Sync, Recovery, Deletion, Redaction, Bot, Action, Invitation, Enhancement) with shared display-label rules | **BLOCK** |
| X-06 | DUP | Five marker types: Bookmarks (APP01-F059), Saved passages (APP07-F047), Pins (UF-01.1), Copilot markers, Photo moments (APP13-F001) | One Anchor entity (timestamp + type + owner + visibility); names stay distinct in the UI | **RULE** |
| X-07 | DUP | Six private-note stores: My Thoughts, floating notepad, recipient notes, MindNote annotations, Pin notes, Action Center personal notes, Live takeaways | One Personal Notes store (Office Diary) with link types; every surface writes there | **RULE** |
| X-08 | DUP | Seven template/library concepts: note templates (APP01-F039), MindNote templates (UF-01), report templates (APP12-F001), scorecard sections (APP01-F039.2), Skills library (APP04-F004.1), Recipes (APP05-F001), NanoBot templates (UF-02) | One Template and Prompt Library with typed items; R1 types: note, MindNote, report, scorecard section | **RULE** |
| X-09 | DUP | Six versioned artifact kinds: transcripts, notes, templates, MindNotes, audio (enhanced/redacted), voice profiles | One Artifact Versioning service in CS-02 with lineage links | **RULE** |
| X-10 | DUP | Seven answer surfaces: Ask AI, cross-meeting Ask, NanoBots, MindNote Ask, recipient Ask, email assistant, MCP, unified search | One Retrieval and Answer service with an audience-aware permission filter (same as X-01) | **RULE** |
| X-11 | DUP | Nine sharing paths: invitations, public links, passwords, Meeting Rooms, chat shares, Ask After Each Meeting, destinations, email assistant answers, exports | One Access Policy engine (CS-15) evaluated by every path; one distribution service | **RULE** |
| X-12 | DUP | Ten capture routes: phone, iPad, desktop, web, watch, phone-as-mic channels, bot, add-on, import, ambient | One RecordingSession model with source type and channel list (CS-04) | **RULE** |
| X-13 | GAP | Deletion, redaction, revocation and account closure must reach every derived artifact (F060.2, APP05-F003, APP02-F036) | Artifact Lineage Graph in CS-02: every derived item records its sources; propagation jobs walk the graph | **RULE** |
| X-14 | DUP | Seven naming sources for speakers: manual, recognition (APP07-F012), contacts (APP07-F003.1), meeting window (APP07-F002), clues (APP07-F008), summary assignment (APP07-F009), Speaker N | One Identity Resolution service with precedence: Manual > consented recognition > meeting-window names > high-confidence clues > Speaker N; contact names visible to owner only | **RULE** |
| X-15 | DUP | Chargeable AI calls in 15+ features (notes, MindNote, infographics, reports, NanoBots, enhancement, bot credit holds, redaction suggestions...) | One Metering and Authorization middleware in CS-01; no feature calls AI providers directly | **RULE** |
| X-16 | DUP | Consent checks in quick start, bot auto-join, meeting detection, resume, watch, web, ambient (later) | One Consent Gate service in CS-14 called before any capture starts | **RULE** |
| X-17 | DUP | Notifications from processing, bots, alerts, reports, chat, invitations, recovery | One Notification service (CS-20) with dedupe, preferences and privacy-safe previews | **RULE** |
| X-18 | GAP | Platform parity undefined (OQ-34) | Proposed default: all R1 features on iPhone, iPad, Android, desktop and owner web, except: CLI and meeting detection and window-name reading desktop-only; keyboard iPhone-only; watch = remote and bookmarks; Local Only not on web; recipients use the viewer | **BLOCK** |
| X-19 | GAP | Bundled on-device models undecided (OQ-01 speech, OQ-02 summary) | Comparative test spike in Stage 0 | **BLOCK** |
| X-20 | GAP | Technology stack not chosen | Choose in Stage 0; this guide is stack-agnostic until then | **BLOCK** |
| X-21 | GAP | Booking payment provider and countries (OQ-55); launch hosting region (OQ-57); server audio retention (OQ-36) | Decide in Stage 0 | **BLOCK** |
| X-22 | GAP | Legal workstreams: recording consent (CF-03), biometric sign-off (RG-02), booking payments, ambient buffer (later), sentiment (later) | Start in Stage 0; R1 biometric features ship behind a flag until RG-02 passes | **BLOCK** |
| X-23 | GAP | Non-functional targets missing (performance, availability, accessibility level, data retention defaults) | Proposed defaults for approval: WCAG 2.2 AA; explicit latency/availability targets set in Stage 0 | **BLOCK** |
| X-24 | GAP | Very large R1 (R-01): 137 items across 7 clients | Optional slicing into R1a (core capture to notes) and R1b (bot, scheduler, chat, MCP, CLI) - AI recommendation, not approved | **RULE** |
| X-25 | OK | APP01-F052 drafting depends on APP01-F051 (Should) | Resolved: shared drafting service at launch | **OK** |
| X-26 | OK | APP01-F067.1 cloud library vs APP01-F069 sync timing (Should) | Resolved: mandatory sync safeguards at launch | **OK** |
| X-27 | OK | APP12-F001 delivery vs APP01-F042 destinations (Should) | Resolved: R1 delivery in-app and email | **OK** |

## 20. Agentic AI build guide

### 20.1 Operating protocol for the agent

1. Read Sections 0-4 and 17-19 before any task. Treat this file as the single source of truth.
2. Execute tasks in execution-wave order (20.5). Never start a task whose dependencies are incomplete or whose BLOCK items are open.
3. Implement only the requirement IDs listed on the task card, using the owning canonical service. If a needed capability belongs to another service, extend that service - never duplicate it.
4. Never build Should/Could/Excluded items. Add data-model hooks only where Section 18 lists them.
5. Treat open questions as configuration placeholders and raise them; never invent answers.
6. Every chargeable AI call goes through CS-01 metering; every capture through the CS-14 Consent Gate; every share through the CS-15 policy engine; every derived artifact registers lineage in CS-02.
7. Cite requirement IDs in code comments, tests and commit messages (e.g., `APP05-F003`).
8. Keep legally gated features (RG-02) behind flags, disabled in production until the gate passes.

### 20.2 Standard workflow for every task

1. **Load context:** read each requirement ID's full entry in Section 9 (and its sub-requirements).
2. **Plan:** list the services touched, data entities, states (from the registry) and lineage edges.
3. **Write tests first** from the acceptance criteria and the requirement bullets.
4. **Implement** inside the owning service; expose reusable interfaces.
5. **Verify:** run unit, integration and privacy tests; confirm no secrets or meeting content in logs.
6. **Trace:** update the traceability record (requirement ID -> code -> tests).
7. **Report:** summarise what was built, tests passed, open questions raised.

### 20.3 Global Definition of Done

- All acceptance criteria and requirement bullets pass automated tests.
- Accessibility, light/dark themes and supported platforms per the parity matrix (X-18).
- No silent data loss; recovery paths tested; lineage registered for derived artifacts.
- Privacy: consent, access policy, Local Only and logging rules verified.
- Documentation and traceability updated; no placeholder presented as finished.

### 20.4 Stages

| Stage | Name | Tasks |
|---|---|---|
| S0 | Decision gate (no product code) | T-0.1, T-0.2, T-0.3, T-0.4 |
| S1 | Engineering foundation | T-1.1, T-1.2, T-1.3, T-1.4 |
| S2 | Identity, entitlement and metering | T-2.1, T-2.2, T-2.3, T-2.4, T-2.5 |
| S3 | Data core, versioning, lineage, storage and sync | T-3.1, T-3.2, T-3.3, T-3.4, T-3.5 |
| S4 | Capture and recording sessions | T-4.1, T-4.2, T-4.3, T-4.4, T-4.5, T-4.6, T-4.7, T-4.8, T-4.9 |
| S5 | Processing reliability and recovery | T-5.1, T-5.2, T-5.3 |
| S6 | Media pipeline and transcription | T-6.1, T-6.2, T-6.3, T-6.4, T-6.5 |
| S7 | Speaker identity | T-7.1, T-7.2, T-7.3 |
| S8 | Text processing | T-8.1, T-8.2, T-8.3 |
| S9 | AI generation engine | T-9.1, T-9.2, T-9.3, T-9.4, T-9.5, T-9.6, T-9.7, T-9.8 |
| S10 | Knowledge, search, actions and MCP | T-10.1, T-10.2, T-10.3 |
| S11 | Sharing, data rights, export and redaction | T-11.1, T-11.2, T-11.3, T-11.4, T-11.5, T-11.6 |
| S12 | Calendar, bot, scheduler and integrations | T-12.1, T-12.2, T-12.3, T-12.4, T-12.5 |
| S13 | Personal notes, keyboard, team chat and NanoBots | T-13.1, T-13.2, T-13.3 |
| S14 | Client applications and design system | T-14.1, T-14.2, T-14.3 |
| S15 | Quality, release gates and launch readiness | T-15.1, T-15.2, T-15.3, T-15.4 |

### 20.5 Execution waves (dependency order)

Tasks in the same wave can run in parallel once all earlier waves are complete.

- **Wave 0:** T-0.1, T-0.4
- **Wave 1:** T-0.2
- **Wave 2:** T-0.3, T-1.1, T-14.1
- **Wave 3:** T-1.2, T-1.3
- **Wave 4:** T-1.4, T-2.1, T-3.1, T-3.2
- **Wave 5:** T-2.2, T-2.4, T-3.3, T-3.4, T-3.5, T-4.1, T-5.1, T-11.1, T-12.1, T-13.1
- **Wave 6:** T-2.3, T-4.2, T-4.6, T-4.7, T-4.9, T-5.2, T-5.3, T-11.2, T-11.4, T-12.4, T-14.2
- **Wave 7:** T-4.3, T-4.4, T-4.5, T-4.8, T-6.1, T-6.3, T-9.1, T-11.6, T-12.2
- **Wave 8:** T-6.2, T-6.4, T-7.1, T-8.1, T-9.2
- **Wave 9:** T-6.5, T-7.2, T-8.2, T-9.3, T-9.6, T-10.1
- **Wave 10:** T-7.3, T-8.3, T-9.4, T-9.5, T-9.7, T-9.8, T-10.3, T-11.3, T-11.5
- **Wave 11:** T-2.5, T-10.2, T-12.5, T-13.2, T-13.3, T-15.2
- **Wave 12:** T-12.3
- **Wave 13:** T-14.3, T-15.1
- **Wave 14:** T-15.3
- **Wave 15:** T-15.4

### 20.6 Task cards

#### T-0.1 · Approve consolidation rules X-01..X-24 and record outcomes in the master file
- **Stage:** S0 · **Wave:** 0
- **Requirements:** enabling task (no direct requirement)
- **Services:** -
- **Depends on:** none
- **Acceptance criteria:**
  - Each RULE item approved, changed or rejected by the product owner
  - BLOCK items answered or assigned an owner and date

#### T-0.2 · Choose technology stack and hosting region
- **Stage:** S0 · **Wave:** 1
- **Requirements:** enabling task (no direct requirement)
- **Services:** CS-21
- **Depends on:** T-0.1
- **Acceptance criteria:**
  - Stack documented per client and backend with trade-offs
  - OQ-57 answered

#### T-0.3 · Bundled on-device model spike (speech, summary, diarization)
- **Stage:** S0 · **Wave:** 2
- **Requirements:** enabling task (no direct requirement)
- **Services:** CS-07, CS-08, CS-09
- **Depends on:** T-0.2
- **Acceptance criteria:**
  - Benchmark protocol on multi-speaker English meeting audio
  - OQ-01, OQ-02 answered with measured results

#### T-0.4 · Legal workstreams kick-off
- **Stage:** S0 · **Wave:** 0
- **Requirements:** enabling task (no direct requirement)
- **Services:** CS-14
- **Depends on:** none
- **Acceptance criteria:**
  - Owners and timelines for CF-03, RG-02, booking payments, server audio retention (OQ-36)

#### T-1.1 · Repository, CI/CD, environments, secrets management
- **Stage:** S1 · **Wave:** 2
- **Requirements:** APP01-F068 (API key storage and sync)
- **Services:** CS-01
- **Depends on:** T-0.2
- **Acceptance criteria:**
  - Reproducible builds for all clients and backend
  - No secrets in code or logs (automated scan)

#### T-1.2 · Shared service layer, event bus, feature flags and release-gate framework
- **Stage:** S1 · **Wave:** 3
- **Requirements:** enabling task (no direct requirement)
- **Services:** CS-20, CS-21
- **Depends on:** T-1.1
- **Acceptance criteria:**
  - Features can ship disabled behind flags
  - RG-01 and RG-02 represented as enforceable gates

#### T-1.3 · Observability and privacy-safe logging
- **Stage:** S1 · **Wave:** 3
- **Requirements:** enabling task (no direct requirement)
- **Services:** CS-14
- **Depends on:** T-1.1
- **Acceptance criteria:**
  - Logs never contain audio, transcripts, notes, names or keys (automated test)

#### T-1.4 · Notification service and scheduler/digest engine
- **Stage:** S1 · **Wave:** 4
- **Requirements:** enabling task (no direct requirement)
- **Services:** CS-20
- **Depends on:** T-1.2
- **Acceptance criteria:**
  - One notification service with dedupe and privacy-safe previews (X-17)
  - One scheduler engine for reports, briefings and alerts (X-03)

#### T-2.1 · Accounts, sign-in, sessions, offline session policy
- **Stage:** S2 · **Wave:** 4
- **Requirements:** APP01-F070 (Accounts)
- **Services:** CS-01
- **Depends on:** T-1.2
- **Acceptance criteria:**
  - Account always required; offline sessions per OQ-35 policy
  - Account never enables uploads or sharing by itself

#### T-2.2 · Plans, entitlement engine, metering, credits
- **Stage:** S2 · **Wave:** 5
- **Requirements:** APP01-F071 (Plans and pricing), APP01-F071.1 (Cross-platform entitlement (from APP01-F073))
- **Services:** CS-01
- **Depends on:** T-2.1
- **Acceptance criteria:**
  - Free, Pro and BYOK at launch; no hard-coded prices
  - Buy once, unlocked on every platform

#### T-2.3 · Metering and Authorization middleware with usage estimator and budgets
- **Stage:** S2 · **Wave:** 6
- **Requirements:** APP07-F022 (Recording limits, AI usage estimator, budget-aware generation)
- **Services:** CS-01
- **Depends on:** T-2.2
- **Acceptance criteria:**
  - Every chargeable AI call passes the middleware (X-15)
  - Estimates shown before chargeable work; no overage without approval

#### T-2.4 · BYOK keys: device secure storage and web key vault
- **Stage:** S2 · **Wave:** 5
- **Requirements:** APP01-F005 (Bring your own API keys), APP01-F068 (API key storage and sync)
- **Services:** CS-01
- **Depends on:** T-2.1
- **Acceptance criteria:**
  - Keys never in plaintext, logs or browser storage
  - Web vault usable only by the owner's signed-in sessions

#### T-2.5 · Account closure with export prompt and 30-day grace
- **Stage:** S2 · **Wave:** 11
- **Requirements:** APP02-F036 (Account closure and data deletion)
- **Services:** CS-01, CS-16
- **Depends on:** T-3.3, T-11.3, T-11.4
- **Acceptance criteria:**
  - Cancelling never deletes data
  - Links, MCP, calendar revoked and voice profiles deleted immediately on closure

#### T-3.1 · Canonical data model and Artifact Versioning service
- **Stage:** S3 · **Wave:** 4
- **Requirements:** APP01-F008 (Re-transcribing with other models (as versions)), APP01-F025 (Meeting recordings always kept), APP01-F025.1 (Protected content (from APP01-F065)), APP07-F043 (Non-destructive AI notes editing and regeneration)
- **Services:** CS-02
- **Depends on:** T-1.2
- **Acceptance criteria:**
  - One versioning service for all artifact kinds (X-09)
  - Meetings exempt from personal history retention

#### T-3.2 · State Machine Registry
- **Stage:** S3 · **Wave:** 4
- **Requirements:** enabling task (no direct requirement)
- **Services:** CS-02
- **Depends on:** T-1.2
- **Acceptance criteria:**
  - All domain status machines defined once (X-05, OQ-42)
  - UI labels derived from the registry

#### T-3.3 · Artifact Lineage Graph
- **Stage:** S3 · **Wave:** 5
- **Requirements:** enabling task (no direct requirement)
- **Services:** CS-02
- **Depends on:** T-3.1
- **Acceptance criteria:**
  - Every derived artifact records its sources (X-13)
  - Propagation job can enumerate all descendants of a meeting or passage

#### T-3.4 · Storage, personal cloud library, Local Only enforcement
- **Stage:** S3 · **Wave:** 5
- **Requirements:** APP01-F067 (Two-layer sync), APP01-F067.1 (Personal cloud meeting library), APP01-F004 (Local Only Mode)
- **Services:** CS-03
- **Depends on:** T-3.1
- **Acceptance criteria:**
  - Opted-in meetings visible on web, desktop, mobile
  - Local Only meetings never leave the device (network test)

#### T-3.5 · Live update delivery (silent refresh that waits for unsaved edits)
- **Stage:** S3 · **Wave:** 5
- **Requirements:** APP02-F015 (Notes update automatically when changed elsewhere)
- **Services:** CS-02
- **Depends on:** T-3.1
- **Acceptance criteria:**
  - Updates never overwrite unsaved edits

#### T-4.1 · RecordingSession engine and channel model
- **Stage:** S4 · **Wave:** 5
- **Requirements:** APP01-F024 (Online call capture), APP07-F018 (Recording on multiple devices), APP01-F058 (Phone as the computer's microphone)
- **Services:** CS-04
- **Depends on:** T-3.1
- **Acceptance criteria:**
  - All capture sources create the same session model (X-12)
  - One meeting per account; extra devices join as channels

#### T-4.2 · Consent Gate service
- **Stage:** S4 · **Wave:** 6
- **Requirements:** APP07-F016 (Consent before recording vs quick-start)
- **Services:** CS-14
- **Depends on:** T-4.1
- **Acceptance criteria:**
  - No audio captured before required consent (X-16)
  - Standing consent disabled until legal approval

#### T-4.3 · Mobile quick start, Live Activities, context-preserving retry
- **Stage:** S4 · **Wave:** 7
- **Requirements:** APP01-F055 (Start recording without opening the app), APP01-F055.1 (Context-preserving recording retry (from APP07-F019))
- **Services:** CS-04
- **Depends on:** T-4.2
- **Acceptance criteria:**
  - Action Button, Back Tap, AssistiveTouch, Shortcuts start capture after consent
  - Retry keeps context and never duplicates sessions

#### T-4.4 · Desktop capture with system audio and meeting detection
- **Stage:** S4 · **Wave:** 7
- **Requirements:** APP16-F001 (Automatic meeting detection on desktop)
- **Services:** CS-04
- **Depends on:** T-4.2
- **Acceptance criteria:**
  - Detected calls prompt 'Record?' and never auto-record

#### T-4.5 · Browser microphone recording (owner web app)
- **Stage:** S4 · **Wave:** 7
- **Requirements:** APP02-F039 (Recording in the browser)
- **Services:** CS-04
- **Depends on:** T-4.2
- **Acceptance criteria:**
  - Online-call warning shown; Local Only unavailable on web

#### T-4.6 · Apple Watch remote control and bookmarks
- **Stage:** S4 · **Wave:** 6
- **Requirements:** APP01-F059 (Apple Watch remote control with bookmarks)
- **Services:** CS-04
- **Depends on:** T-4.1
- **Acceptance criteria:**
  - Bookmarks stored as Anchor entities (X-06)

#### T-4.7 · Feedback, sound meter, forgot-to-stop safeguards
- **Stage:** S4 · **Wave:** 6
- **Requirements:** APP01-F061 (Sounds and haptics), APP01-F061.1 (Audio input check and live sound meter (from APP02-F040)), APP01-F062 (Forgot-to-stop safeguards)
- **Services:** CS-04
- **Depends on:** T-4.1
- **Acceptance criteria:**
  - Feedback only after verified state change
  - Silence alert never stops recording automatically

#### T-4.8 · Resume a saved meeting
- **Stage:** S4 · **Wave:** 7
- **Requirements:** APP07-F023 (Resume a saved meeting)
- **Services:** CS-04
- **Depends on:** T-4.2
- **Acceptance criteria:**
  - Consent re-checked on resume; gaps marked

#### T-4.9 · Photo moments
- **Stage:** S4 · **Wave:** 6
- **Requirements:** APP13-F001 (Photo moments during recording)
- **Services:** CS-04
- **Depends on:** T-4.1, T-3.3
- **Acceptance criteria:**
  - Photos stored as Anchors with OCR text; covered by redaction lineage

#### T-5.1 · Processing Center, background queue, progress and ETA
- **Stage:** S5 · **Wave:** 5
- **Requirements:** APP01-F007 (Never losing a recording), APP01-F007.1 (Background processing for back-to-back meetings (from APP07-F021)), APP01-F007.2 (Processing progress and notes-ready alerts (from APP07-F025))
- **Services:** CS-05
- **Depends on:** T-3.2, T-1.4
- **Acceptance criteria:**
  - Back-to-back meetings never wait; 100% only when truly complete

#### T-5.2 · Offline upload and actionable diagnostics
- **Stage:** S5 · **Wave:** 6
- **Requirements:** APP01-F007.3 (Offline recording and intelligent automatic upload (from APP07-F026)), APP01-F007.5 (Actionable failure diagnostics (from APP07-F046))
- **Services:** CS-05
- **Depends on:** T-5.1
- **Acceptance criteria:**
  - Resumable uploads; retry never duplicates

#### T-5.3 · Crash recovery and Recovery and Continuity Center
- **Stage:** S5 · **Wave:** 6
- **Requirements:** APP01-F007.4 (Smart crash recovery and session restoration (from APP07-F027)), APP01-F007.6 (Recovery and Continuity Center (from APP02-F041, F042))
- **Services:** CS-05
- **Depends on:** T-5.1
- **Acceptance criteria:**
  - Microphone never reactivated automatically after crash or reboot

#### T-6.1 · Import, large media, batch, migration studio
- **Stage:** S6 · **Wave:** 7
- **Requirements:** APP01-F014 (Import audio and video files), APP01-F015 (Batch transcription), APP02-F033 (Intelligent large media import), APP07-F051 (Meeting history import and Migration Studio)
- **Services:** CS-06
- **Depends on:** T-5.2
- **Acceptance criteria:**
  - One recording in, one meeting out; sections never shown as separate meetings
  - Duplicate-safe migration

#### T-6.2 · Audio enhancement (Part A)
- **Stage:** S6 · **Wave:** 8
- **Requirements:** APP09-F001 (Audio Enhancement and Speech Fidelity)
- **Services:** CS-06
- **Depends on:** T-6.1
- **Acceptance criteria:**
  - Original always kept; enhanced versions labelled; smart source choice

#### T-6.3 · Transcription orchestrator: catalogue, routing, bundled model, live, prewarm
- **Stage:** S6 · **Wave:** 7
- **Requirements:** APP01-F001 (Model catalogue with accuracy and speed ratings), APP01-F002 (Choosing the model for each session), APP01-F006 (Live transcription), APP01-F010 (English-only model options), APP01-F012 (Models pre-loaded for a faster start)
- **Services:** CS-07
- **Depends on:** T-0.3, T-2.3
- **Acceptance criteria:**
  - Per-meeting on-device or cloud choice
  - Live transcript kept as its own version

#### T-6.4 · Transcript versions and multichannel merge
- **Stage:** S6 · **Wave:** 8
- **Requirements:** APP01-F020 (Multichannel transcription)
- **Services:** CS-07
- **Depends on:** T-6.3
- **Acceptance criteria:**
  - Chronological merge with channel IDs and global timestamps

#### T-6.5 · Transcript editor with tracked edits
- **Stage:** S6 · **Wave:** 9
- **Requirements:** APP01-F021 (Edit the transcript)
- **Services:** CS-07
- **Depends on:** T-6.4
- **Acceptance criteria:**
  - Edits create tracked versions; originals preserved

#### T-7.1 · Diarization engines (local and online)
- **Stage:** S7 · **Wave:** 8
- **Requirements:** APP01-F016 (Speaker identification), APP01-F018 (Local or online speaker engine)
- **Services:** CS-08
- **Depends on:** T-6.3
- **Acceptance criteria:**
  - Both engines available; provider-native labels used where available

#### T-7.2 · Identity Resolution service and naming sources
- **Stage:** S7 · **Wave:** 9
- **Requirements:** APP01-F017 (Rename speakers), APP01-F017.1 (Rename scope and propagation (from APP07-F005)), APP01-F017.2 (Stable speaker IDs; display-label-only renames), APP07-F002 (Live names from the meeting window (desktop)), APP07-F003 (Matching speakers to invitees and contacts), APP07-F003.1 (Contact matching), APP07-F004 (Never guess speaker names), APP07-F006 (Split and merge speakers), APP07-F008 (Speaker names from conversation clues), APP07-F009 (Assign speakers from the summary), APP07-F010 (Private contacts stay private), APP07-F011 (Speaker identity warning), APP07-F014 (Situation-based live vs post-meeting naming)
- **Services:** CS-08
- **Depends on:** T-7.1
- **Acceptance criteria:**
  - Precedence rule applied (X-14)
  - Renames relabel, never reassign; contact names owner-only

#### T-7.3 · Consent-based cross-meeting recognition behind RG-02 flag
- **Stage:** S7 · **Wave:** 10
- **Requirements:** APP07-F012 (Cross-meeting speaker recognition and continuous learning)
- **Services:** CS-08
- **Depends on:** T-7.2, T-1.2
- **Acceptance criteria:**
  - Disabled in production until RG-02 passes
  - No enrolment without consent

#### T-8.1 · Dictionary, categories, limits, personal learning
- **Stage:** S8 · **Wave:** 8
- **Requirements:** APP01-F011 (Specialised vocabulary), APP01-F026 (Custom dictionary (cloud models)), APP01-F027 (Dictionary limit handling), APP01-F033 (Ready-made vocabulary templates)
- **Services:** CS-09
- **Depends on:** T-6.3
- **Acceptance criteria:**
  - Terms never dropped silently in live mode

#### T-8.2 · Replacement pipeline (simple, regex, timing)
- **Stage:** S8 · **Wave:** 9
- **Requirements:** APP01-F028 (Word replacements), APP01-F029 (Several variants per rule), APP01-F030 (Pattern-based replacements), APP01-F031 (Replacement timing around the AI step)
- **Services:** CS-09
- **Depends on:** T-8.1
- **Acceptance criteria:**
  - Safe regex limits; before-AI default

#### T-8.3 · Clean-up modes, tone, smart paragraphs
- **Stage:** S8 · **Wave:** 10
- **Requirements:** APP01-F034 (On-device text clean-up), APP01-F035 (Clean-up tone), APP01-F036 (Smart paragraphs)
- **Services:** CS-09
- **Depends on:** T-8.2
- **Acceptance criteria:**
  - Verbatim always available; never changes figures, dates or commitments

#### T-9.1 · AI guard: prompt-injection protection and evidence linking (RG-01)
- **Stage:** S9 · **Wave:** 7
- **Requirements:** APP01-F048 (Prompt-injection resistance)
- **Services:** CS-14, CS-10
- **Depends on:** T-2.3
- **Acceptance criteria:**
  - All meeting and external content treated as untrusted
  - Regression suite runs in CI

#### T-9.2 · Template and Prompt Library
- **Stage:** S9 · **Wave:** 8
- **Requirements:** APP01-F039 (Meeting note templates), APP01-F039.1 (Template change safety (from APP02-F021)), APP01-F039.2 (Meeting checklist scorecards (from APP06-F002))
- **Services:** CS-10
- **Depends on:** T-9.1
- **Acceptance criteria:**
  - Typed items (X-08); in-progress generation keeps its template version

#### T-9.3 · Notes generation, regeneration, publish, official vs personal summary, safe links
- **Stage:** S9 · **Wave:** 9
- **Requirements:** APP01-F022 (AI meeting notes), APP07-F042 (Official vs private personal summary), APP07-F048 (Clickable links with safe-link rule)
- **Services:** CS-10
- **Depends on:** T-9.2, T-3.1
- **Acceptance criteria:**
  - Official summaries never use My Thoughts
  - Drafts never shown to recipients

#### T-9.4 · Meeting titles
- **Stage:** S9 · **Wave:** 10
- **Requirements:** APP07-F045 (Intelligent automatic meeting titles)
- **Services:** CS-10
- **Depends on:** T-9.3
- **Acceptance criteria:**
  - AI title auto-applied only when blank

#### T-9.5 · MindNote with Pins and Discussion Evolution
- **Stage:** S9 · **Wave:** 10
- **Requirements:** UF-01 (MindNote - visual, audio-linked meeting mind map), UF-01.1 (Pins), UF-01.2 (Discussion Evolution)
- **Services:** CS-10
- **Depends on:** T-9.3, T-3.3
- **Acceptance criteria:**
  - Every node evidence-linked; Pins stored as Anchors

#### T-9.6 · Infographics and checklist scorecards
- **Stage:** S9 · **Wave:** 9
- **Requirements:** APP13-F002 (Infographics from meetings), APP06-F002 (AI Scorecards)
- **Services:** CS-10
- **Depends on:** T-9.2
- **Acceptance criteria:**
  - No person scoring

#### T-9.7 · Multi-meeting and recurring reports on the shared scheduler engine
- **Stage:** S9 · **Wave:** 10
- **Requirements:** APP12-F001 (Multi-meeting and recurring AI reports)
- **Services:** CS-10, CS-20
- **Depends on:** T-10.1, T-9.3, T-1.4
- **Acceptance criteria:**
  - One scheduler engine (X-03); budget check per run

#### T-9.8 · Shared drafting service and Retrieval and Answer service
- **Stage:** S9 · **Wave:** 10
- **Requirements:** enabling task (no direct requirement)
- **Services:** CS-10, CS-11
- **Depends on:** T-9.1, T-10.1
- **Acceptance criteria:**
  - Audience-aware permission filter (X-10)

#### T-10.1 · Knowledge index and search (in-meeting and library-wide)
- **Stage:** S10 · **Wave:** 9
- **Requirements:** APP07-F047 (Intelligent meeting knowledge search), APP02-F020 (Filter meetings by source)
- **Services:** CS-11
- **Depends on:** T-3.3, T-6.4
- **Acceptance criteria:**
  - Local Only searched on-device only; no AI credits for keyword search

#### T-10.2 · Unified AI Action and Follow-Up Center
- **Stage:** S10 · **Wave:** 11
- **Requirements:** APP01-F052 (Unified AI Action and Follow-Up Center)
- **Services:** CS-12
- **Depends on:** T-9.8
- **Acceptance criteria:**
  - Mentions never become commitments; drafts never sent automatically

#### T-10.3 · MCP server (read-only) with guided connection
- **Stage:** S10 · **Wave:** 10
- **Requirements:** APP01-F077 (AI agent connection (MCP)), APP01-F077.1 (MCP additions and guided connection (from APP07-F050))
- **Services:** CS-11
- **Depends on:** T-10.1, T-11.1
- **Acceptance criteria:**
  - Read-only; Local Only never exposed remotely

#### T-11.1 · Access Policy engine, invitations, links, passwords, mobile share sheet
- **Stage:** S11 · **Wave:** 5
- **Requirements:** APP07-F031 (Default link visibility), APP07-F032 (Privacy-first content visibility and granular sharing), APP07-F032.1 (Identity detail by access level (from APP07-F036)), APP07-F033 (Intelligent meeting invitations and recipient management), APP07-F033.1 (Access review, revocation and secure link management (from APP07-F034)), APP07-F033.2 (Mobile meeting share sheet (from APP07-F039)), APP08-F002 (Password-protected recaps)
- **Services:** CS-15
- **Depends on:** T-3.1, T-2.1
- **Acceptance criteria:**
  - Every sharing path evaluates the same policy (X-11)
  - Public links summary-only, password optional

#### T-11.2 · Recipient web viewer, recipient notes, private AI chats
- **Stage:** S11 · **Wave:** 6
- **Requirements:** APP07-F035 (Secure read-only web viewer and in-app access), APP07-F035.1 (Recipient notes and revocation behaviour (from APP07-F049)), APP02-F022 (Recipients and the owner's AI chat)
- **Services:** CS-15
- **Depends on:** T-11.1
- **Acceptance criteria:**
  - Recipients see published versions only; owner chats never shown

#### T-11.3 · Export and render service, Copy All, bookmark digest, full account archive
- **Stage:** S11 · **Wave:** 10
- **Requirements:** APP01-F023 (Unified Meeting Export, Multi-Format Downloads and Copy All), APP01-F023.1 (Copy complete meeting as Markdown (from APP07-F037)), APP01-F023.2 (Copy shortcuts and rich formatting (from APP07-F038)), APP01-F023.3 (Full account data archive), APP01-F023.4 (Bookmark digest (from APP10-F002)), APP02-F024 (Export and plan gating)
- **Services:** CS-16
- **Depends on:** T-9.3
- **Acceptance criteria:**
  - Export free on every plan; My Thoughts excluded except owner archive

#### T-11.4 · Discard, Recently Discarded, deletion lifecycle
- **Stage:** S11 · **Wave:** 6
- **Requirements:** APP01-F060 (Discard recording with confirmation and recovery), APP01-F060.1 (Short-recording Keep/Discard (from APP07-F020)), APP01-F060.2 (Intelligent meeting deletion, recovery and data lifecycle (from APP02-F017))
- **Services:** CS-16
- **Depends on:** T-3.3, T-11.1
- **Acceptance criteria:**
  - Deletion propagates through the lineage graph; restored meetings return private

#### T-11.5 · Redaction Studio and AI sensitive-content suggestions
- **Stage:** S11 · **Wave:** 10
- **Requirements:** APP05-F003 (Sensitive Content Redaction Studio), APP05-F003.1 (AI sensitive-content suggestions)
- **Services:** CS-14
- **Depends on:** T-3.3, T-11.4, T-6.2, T-6.5
- **Acceptance criteria:**
  - Redaction reaches every version and derived artifact; never 100% until verified

#### T-11.6 · Training opt-in policy and provider data rules ('Where your data goes')
- **Stage:** S11 · **Wave:** 7
- **Requirements:** APP02-F035 (AI-training policy), APP02-F037 (AI provider data retention)
- **Services:** CS-14
- **Depends on:** T-2.3
- **Acceptance criteria:**
  - Off by default; providers with zero/minimal retention and no-training terms

#### T-12.1 · Calendar service: read/write, Upcoming list, link-at-start, banner, invite notices
- **Stage:** S12 · **Wave:** 5
- **Requirements:** APP07-F017 (Calendar-linked start), APP07-F017.1 (Link recording to its calendar event at start), APP02-F011 (Expired calendar detection), APP07-F052 (Recording notice in calendar invites)
- **Services:** CS-13
- **Depends on:** T-2.1
- **Acceptance criteria:**
  - Write access requested only when enabled

#### T-12.2 · Bot platform for 5 meeting services
- **Stage:** S12 · **Wave:** 7
- **Requirements:** APP02-F002 (Auto-join with scope rules and consent), APP02-F004 (Smart meeting-link detection), APP02-F005 (Custom bot name), APP02-F007 (Supported meeting platforms), APP02-F008 (Bot leaving rules), APP02-F009 (Credit hold before the bot joins), APP02-F012 (One bot per meeting, several at once)
- **Services:** CS-13
- **Depends on:** T-4.2, T-2.3
- **Acceptance criteria:**
  - Consent confirmed before joining where required
  - Never cut off mid-meeting; pending charges need approval

#### T-12.3 · Bot Meeting Management, delegation, briefings, alerts
- **Stage:** S12 · **Wave:** 12
- **Requirements:** APP07-F017.2 (Upcoming meetings list + Bot Meeting Management and AI Delegation), APP07-F017.4 (Bot failure alerts (from APP02-F010))
- **Services:** CS-13
- **Depends on:** T-12.2, T-10.2, T-1.4
- **Acceptance criteria:**
  - Bot never votes, approves or speaks for the user; one alert per cause

#### T-12.4 · Booking scheduler (advanced) with link creation and payments
- **Stage:** S12 · **Wave:** 6
- **Requirements:** APP10-F003 (Meeting scheduler and booking links)
- **Services:** CS-13
- **Depends on:** T-12.1
- **Acceptance criteria:**
  - Free/busy only on booking pages; OQ-55 resolved before payments go live

#### T-12.5 · CLI (desktop), deeplinks, built-in document exports
- **Stage:** S12 · **Wave:** 11
- **Requirements:** APP01-F076 (Command-line tool (desktop)), APP01-F078 (Deeplinks)
- **Services:** CS-19
- **Depends on:** T-11.3
- **Acceptance criteria:**
  - CLI off by default; action links always confirmed

#### T-13.1 · Office Diary personal notes store and My Thoughts
- **Stage:** S13 · **Wave:** 5
- **Requirements:** APP07-F024 (My Thoughts (in new Office Diary module))
- **Services:** CS-17
- **Depends on:** T-3.1
- **Acceptance criteria:**
  - All personal content in one store (X-07)

#### T-13.2 · iPhone keyboard dictation with smart spacing
- **Stage:** S13 · **Wave:** 11
- **Requirements:** APP01-F053 (System-wide keyboard (iPhone)), APP01-F038 (Smart spacing)
- **Services:** CS-17
- **Depends on:** T-8.3
- **Acceptance criteria:**
  - Requires Full Access; secure fields use system keyboard

#### T-13.3 · Team Chat (DMs, groups, Meeting Rooms) and NanoBots
- **Stage:** S13 · **Wave:** 11
- **Requirements:** UF-02 (Team Chat and NanoBot Collaboration Hub)
- **Services:** CS-18
- **Depends on:** T-9.8, T-11.1, T-1.4
- **Acceptance criteria:**
  - NanoBots reveal only what the whole audience may see
  - No workspaces or channels in R1

#### T-14.1 · Design system (premium native direction, light/dark, accessibility)
- **Stage:** S14 · **Wave:** 2
- **Requirements:** enabling task (no direct requirement)
- **Services:** CS-21
- **Depends on:** T-0.2
- **Acceptance criteria:**
  - Tokens and components shared across clients
  - Accessibility target per X-23

#### T-14.2 · Client shells and navigation: iPhone, iPad, Android, desktop, owner web, recipient viewer, watch
- **Stage:** S14 · **Wave:** 6
- **Requirements:** enabling task (no direct requirement)
- **Services:** CS-21
- **Depends on:** T-14.1, T-4.1
- **Acceptance criteria:**
  - Parity matrix (X-18) satisfied

#### T-14.3 · Client feature completion and parity verification
- **Stage:** S14 · **Wave:** 13
- **Requirements:** enabling task (no direct requirement)
- **Services:** CS-21
- **Depends on:** T-14.2, T-2.5, T-4.3, T-4.4, T-4.5, T-4.6, T-4.7, T-4.8, T-4.9, T-5.3, T-6.1, T-7.3, T-8.3, T-9.4, T-9.5, T-9.6, T-9.7, T-10.2, T-10.3, T-11.2, T-11.5, T-11.6, T-12.3, T-12.4, T-12.5, T-13.1, T-13.2, T-13.3
- **Acceptance criteria:**
  - Every R1 feature reachable on each platform per the parity matrix (X-18)
  - No client duplicates service logic

#### T-15.1 · RG-01 prompt-injection regression and penetration testing
- **Stage:** S15 · **Wave:** 13
- **Requirements:** enabling task (no direct requirement)
- **Services:** CS-14
- **Depends on:** T-9.1, T-10.3, T-11.2, T-12.3, T-13.3
- **Acceptance criteria:**
  - Release blocked until passed

#### T-15.2 · RG-02 biometric legal sign-off and enablement
- **Stage:** S15 · **Wave:** 11
- **Requirements:** enabling task (no direct requirement)
- **Services:** CS-14, CS-08
- **Depends on:** T-7.3, T-0.4
- **Acceptance criteria:**
  - Biometric features stay disabled until sign-off

#### T-15.3 · End-to-end, accessibility, performance, security and privacy test campaign
- **Stage:** S15 · **Wave:** 14
- **Requirements:** enabling task (no direct requirement)
- **Services:** CS-21
- **Depends on:** T-14.3
- **Acceptance criteria:**
  - Every R1 item has passing acceptance tests (traceability check)

#### T-15.4 · Launch readiness: store submissions, support URL, documentation
- **Stage:** S15 · **Wave:** 15
- **Requirements:** enabling task (no direct requirement)
- **Services:** CS-21
- **Depends on:** T-15.1, T-15.2, T-15.3
- **Acceptance criteria:**
  - All gates green; open BLOCK items closed

### 20.7 Traceability matrix (every R1 item)

| R1 item | Name | Owning service | Build tasks |
|---|---|---|---|
| APP01-F001 | Model catalogue with accuracy and speed ratings | CS-07 | T-6.3 |
| APP01-F002 | Choosing the model for each session | CS-07 | T-6.3 |
| APP01-F004 | Local Only Mode | CS-03 | T-3.4 |
| APP01-F005 | Bring your own API keys | CS-01 | T-2.4 |
| APP01-F006 | Live transcription | CS-07 | T-6.3 |
| APP01-F007 | Never losing a recording | CS-05 | T-5.1 |
| APP01-F007.1 | Background processing for back-to-back meetings (from APP07-F021) | CS-05 | T-5.1 |
| APP01-F007.2 | Processing progress and notes-ready alerts (from APP07-F025) | CS-05 | T-5.1 |
| APP01-F007.3 | Offline recording and intelligent automatic upload (from APP07-F026) | CS-05 | T-5.2 |
| APP01-F007.4 | Smart crash recovery and session restoration (from APP07-F027) | CS-05 | T-5.3 |
| APP01-F007.5 | Actionable failure diagnostics (from APP07-F046) | CS-05 | T-5.2 |
| APP01-F007.6 | Recovery and Continuity Center (from APP02-F041, F042) | CS-05 | T-5.3 |
| APP01-F008 | Re-transcribing with other models (as versions) | CS-02 | T-3.1 |
| APP01-F010 | English-only model options | CS-07 | T-6.3 |
| APP01-F011 | Specialised vocabulary | CS-09 | T-8.1 |
| APP01-F012 | Models pre-loaded for a faster start | CS-07 | T-6.3 |
| APP01-F014 | Import audio and video files | CS-06 | T-6.1 |
| APP01-F015 | Batch transcription | CS-06 | T-6.1 |
| APP01-F016 | Speaker identification | CS-08 | T-7.1 |
| APP01-F017 | Rename speakers | CS-08 | T-7.2 |
| APP01-F017.1 | Rename scope and propagation (from APP07-F005) | CS-08 | T-7.2 |
| APP01-F017.2 | Stable speaker IDs; display-label-only renames | CS-08 | T-7.2 |
| APP01-F018 | Local or online speaker engine | CS-08 | T-7.1 |
| APP01-F020 | Multichannel transcription | CS-07 | T-6.4 |
| APP01-F021 | Edit the transcript | CS-07 | T-6.5 |
| APP01-F022 | AI meeting notes | CS-10 | T-9.3 |
| APP01-F023 | Unified Meeting Export, Multi-Format Downloads and Copy All | CS-16 | T-11.3 |
| APP01-F023.1 | Copy complete meeting as Markdown (from APP07-F037) | CS-16 | T-11.3 |
| APP01-F023.2 | Copy shortcuts and rich formatting (from APP07-F038) | CS-16 | T-11.3 |
| APP01-F023.3 | Full account data archive | CS-16 | T-11.3 |
| APP01-F023.4 | Bookmark digest (from APP10-F002) | CS-16 | T-11.3 |
| APP01-F024 | Online call capture | CS-04 | T-4.1 |
| APP01-F025 | Meeting recordings always kept | CS-02 | T-3.1 |
| APP01-F025.1 | Protected content (from APP01-F065) | CS-02 | T-3.1 |
| APP01-F026 | Custom dictionary (cloud models) | CS-09 | T-8.1 |
| APP01-F027 | Dictionary limit handling | CS-09 | T-8.1 |
| APP01-F028 | Word replacements | CS-09 | T-8.2 |
| APP01-F029 | Several variants per rule | CS-09 | T-8.2 |
| APP01-F030 | Pattern-based replacements | CS-09 | T-8.2 |
| APP01-F031 | Replacement timing around the AI step | CS-09 | T-8.2 |
| APP01-F033 | Ready-made vocabulary templates | CS-09 | T-8.1 |
| APP01-F034 | On-device text clean-up | CS-09 | T-8.3 |
| APP01-F035 | Clean-up tone | CS-09 | T-8.3 |
| APP01-F036 | Smart paragraphs | CS-09 | T-8.3 |
| APP01-F038 | Smart spacing | CS-09 | T-13.2 |
| APP01-F039 | Meeting note templates | CS-10 | T-9.2 |
| APP01-F039.1 | Template change safety (from APP02-F021) | CS-10 | T-9.2 |
| APP01-F039.2 | Meeting checklist scorecards (from APP06-F002) | CS-10 | T-9.2 |
| APP01-F048 | Prompt-injection resistance | CS-14 | T-9.1 |
| APP01-F052 | Unified AI Action and Follow-Up Center | CS-12 | T-10.2 |
| APP01-F053 | System-wide keyboard (iPhone) | CS-17 | T-13.2 |
| APP01-F055 | Start recording without opening the app | CS-04 | T-4.3 |
| APP01-F055.1 | Context-preserving recording retry (from APP07-F019) | CS-04 | T-4.3 |
| APP01-F058 | Phone as the computer's microphone | CS-04 | T-4.1 |
| APP01-F059 | Apple Watch remote control with bookmarks | CS-04 | T-4.6 |
| APP01-F060 | Discard recording with confirmation and recovery | CS-16 | T-11.4 |
| APP01-F060.1 | Short-recording Keep/Discard (from APP07-F020) | CS-16 | T-11.4 |
| APP01-F060.2 | Intelligent meeting deletion, recovery and data lifecycle (from APP02-F017) | CS-16 | T-11.4 |
| APP01-F061 | Sounds and haptics | CS-04 | T-4.7 |
| APP01-F061.1 | Audio input check and live sound meter (from APP02-F040) | CS-04 | T-4.7 |
| APP01-F062 | Forgot-to-stop safeguards | CS-04 | T-4.7 |
| APP01-F067 | Two-layer sync | CS-03 | T-3.4 |
| APP01-F067.1 | Personal cloud meeting library | CS-03 | T-3.4 |
| APP01-F068 | API key storage and sync | CS-01 | T-1.1, T-2.4 |
| APP01-F070 | Accounts | CS-01 | T-2.1 |
| APP01-F071 | Plans and pricing | CS-01 | T-2.2 |
| APP01-F071.1 | Cross-platform entitlement (from APP01-F073) | CS-01 | T-2.2 |
| APP01-F076 | Command-line tool (desktop) | CS-19 | T-12.5 |
| APP01-F077 | AI agent connection (MCP) | CS-11 | T-10.3 |
| APP01-F077.1 | MCP additions and guided connection (from APP07-F050) | CS-11 | T-10.3 |
| APP01-F078 | Deeplinks | CS-19 | T-12.5 |
| APP07-F002 | Live names from the meeting window (desktop) | CS-08 | T-7.2 |
| APP07-F003 | Matching speakers to invitees and contacts | CS-08 | T-7.2 |
| APP07-F003.1 | Contact matching | CS-08 | T-7.2 |
| APP07-F004 | Never guess speaker names | CS-08 | T-7.2 |
| APP07-F006 | Split and merge speakers | CS-08 | T-7.2 |
| APP07-F008 | Speaker names from conversation clues | CS-08 | T-7.2 |
| APP07-F009 | Assign speakers from the summary | CS-08 | T-7.2 |
| APP07-F010 | Private contacts stay private | CS-08 | T-7.2 |
| APP07-F011 | Speaker identity warning | CS-08 | T-7.2 |
| APP07-F012 | Cross-meeting speaker recognition and continuous learning | CS-08 | T-7.3 |
| APP07-F014 | Situation-based live vs post-meeting naming | CS-08 | T-7.2 |
| APP07-F016 | Consent before recording vs quick-start | CS-14 | T-4.2 |
| APP07-F017 | Calendar-linked start | CS-13 | T-12.1 |
| APP07-F017.1 | Link recording to its calendar event at start | CS-13 | T-12.1 |
| APP07-F017.2 | Upcoming meetings list + Bot Meeting Management and AI Delegation | CS-13 | T-12.3 |
| APP07-F017.4 | Bot failure alerts (from APP02-F010) | CS-13 | T-12.3 |
| APP07-F018 | Recording on multiple devices | CS-04 | T-4.1 |
| APP07-F022 | Recording limits, AI usage estimator, budget-aware generation | CS-01 | T-2.3 |
| APP07-F023 | Resume a saved meeting | CS-04 | T-4.8 |
| APP07-F024 | My Thoughts (in new Office Diary module) | CS-17 | T-13.1 |
| APP07-F031 | Default link visibility | CS-15 | T-11.1 |
| APP07-F032 | Privacy-first content visibility and granular sharing | CS-15 | T-11.1 |
| APP07-F032.1 | Identity detail by access level (from APP07-F036) | CS-15 | T-11.1 |
| APP07-F033 | Intelligent meeting invitations and recipient management | CS-15 | T-11.1 |
| APP07-F033.1 | Access review, revocation and secure link management (from APP07-F034) | CS-15 | T-11.1 |
| APP07-F033.2 | Mobile meeting share sheet (from APP07-F039) | CS-15 | T-11.1 |
| APP07-F035 | Secure read-only web viewer and in-app access | CS-15 | T-11.2 |
| APP07-F035.1 | Recipient notes and revocation behaviour (from APP07-F049) | CS-15 | T-11.2 |
| APP07-F042 | Official vs private personal summary | CS-10 | T-9.3 |
| APP07-F043 | Non-destructive AI notes editing and regeneration | CS-02 | T-3.1 |
| APP07-F045 | Intelligent automatic meeting titles | CS-10 | T-9.4 |
| APP07-F047 | Intelligent meeting knowledge search | CS-11 | T-10.1 |
| APP07-F048 | Clickable links with safe-link rule | CS-10 | T-9.3 |
| APP07-F051 | Meeting history import and Migration Studio | CS-06 | T-6.1 |
| APP07-F052 | Recording notice in calendar invites | CS-13 | T-12.1 |
| APP02-F002 | Auto-join with scope rules and consent | CS-13 | T-12.2 |
| APP02-F004 | Smart meeting-link detection | CS-13 | T-12.2 |
| APP02-F005 | Custom bot name | CS-13 | T-12.2 |
| APP02-F007 | Supported meeting platforms | CS-13 | T-12.2 |
| APP02-F008 | Bot leaving rules | CS-13 | T-12.2 |
| APP02-F009 | Credit hold before the bot joins | CS-13 | T-12.2 |
| APP02-F011 | Expired calendar detection | CS-13 | T-12.1 |
| APP02-F012 | One bot per meeting, several at once | CS-13 | T-12.2 |
| APP02-F015 | Notes update automatically when changed elsewhere | CS-02 | T-3.5 |
| APP02-F020 | Filter meetings by source | CS-11 | T-10.1 |
| APP02-F022 | Recipients and the owner's AI chat | CS-15 | T-11.2 |
| APP02-F024 | Export and plan gating | CS-16 | T-11.3 |
| APP02-F033 | Intelligent large media import | CS-06 | T-6.1 |
| APP02-F035 | AI-training policy | CS-14 | T-11.6 |
| APP02-F036 | Account closure and data deletion | CS-01 | T-2.5 |
| APP02-F037 | AI provider data retention | CS-14 | T-11.6 |
| APP02-F039 | Recording in the browser | CS-04 | T-4.5 |
| APP05-F003 | Sensitive Content Redaction Studio | CS-14 | T-11.5 |
| APP05-F003.1 | AI sensitive-content suggestions | CS-14 | T-11.5 |
| APP06-F002 | AI Scorecards | CS-10 | T-9.6 |
| APP08-F002 | Password-protected recaps | CS-15 | T-11.1 |
| APP09-F001 | Audio Enhancement and Speech Fidelity | CS-06 | T-6.2 |
| APP10-F003 | Meeting scheduler and booking links | CS-13 | T-12.4 |
| APP12-F001 | Multi-meeting and recurring AI reports | CS-10 | T-9.7 |
| APP13-F001 | Photo moments during recording | CS-04 | T-4.9 |
| APP13-F002 | Infographics from meetings | CS-10 | T-9.6 |
| APP16-F001 | Automatic meeting detection on desktop | CS-04 | T-4.4 |
| UF-01 | MindNote - visual, audio-linked meeting mind map | CS-10 | T-9.5 |
| UF-01.1 | Pins | CS-10 | T-9.5 |
| UF-01.2 | Discussion Evolution | CS-10 | T-9.5 |
| UF-02 | Team Chat and NanoBot Collaboration Hub | CS-18 | T-13.3 |

### 20.8 Machine-readable build plan

```json
{
 "version": "CKPT-008",
 "services": [
  {
   "id": "CS-01",
   "name": "Identity, Accounts and Entitlement",
   "owns": [
    "APP01-F070",
    "APP01-F071",
    "APP01-F071.1",
    "APP07-F022",
    "APP01-F005",
    "APP01-F068",
    "APP02-F036"
   ],
   "later_hooks": [
    "APP01-F072",
    "APP07-F015",
    "APP01-F074",
    "APP01-F075",
    "APP01-F066"
   ]
  },
  {
   "id": "CS-02",
   "name": "Canonical Data Model and Artifact Versioning",
   "owns": [
    "APP01-F008",
    "APP01-F025",
    "APP01-F025.1",
    "APP07-F043",
    "APP02-F015"
   ],
   "later_hooks": []
  },
  {
   "id": "CS-03",
   "name": "Storage, Sync and Local Only",
   "owns": [
    "APP01-F067",
    "APP01-F067.1",
    "APP01-F004"
   ],
   "later_hooks": [
    "APP01-F069",
    "APP16-F002",
    "APP16-F003"
   ]
  },
  {
   "id": "CS-04",
   "name": "Capture and Recording Sessions",
   "owns": [
    "APP01-F024",
    "APP01-F055",
    "APP01-F055.1",
    "APP01-F058",
    "APP01-F059",
    "APP07-F018",
    "APP07-F023",
    "APP02-F039",
    "APP13-F001",
    "APP16-F001",
    "APP01-F061",
    "APP01-F061.1",
    "APP01-F062"
   ],
   "later_hooks": [
    "APP01-F057",
    "APP01-F059.1",
    "APP11-F003",
    "APP14-F001",
    "APP10-F001.1"
   ]
  },
  {
   "id": "CS-05",
   "name": "Processing Center, Reliability and Recovery",
   "owns": [
    "APP01-F007",
    "APP01-F007.1",
    "APP01-F007.2",
    "APP01-F007.3",
    "APP01-F007.4",
    "APP01-F007.5",
    "APP01-F007.6"
   ],
   "later_hooks": []
  },
  {
   "id": "CS-06",
   "name": "Media Pipeline and Import",
   "owns": [
    "APP01-F014",
    "APP01-F015",
    "APP02-F033",
    "APP09-F001",
    "APP07-F051"
   ],
   "later_hooks": []
  },
  {
   "id": "CS-07",
   "name": "Transcription Orchestrator",
   "owns": [
    "APP01-F001",
    "APP01-F002",
    "APP01-F006",
    "APP01-F010",
    "APP01-F012",
    "APP01-F020",
    "APP01-F021"
   ],
   "later_hooks": [
    "APP01-F003",
    "APP01-F021.1",
    "APP15-F001"
   ]
  },
  {
   "id": "CS-08",
   "name": "Speaker Identity Resolution",
   "owns": [
    "APP01-F016",
    "APP01-F017",
    "APP01-F017.1",
    "APP01-F017.2",
    "APP01-F018",
    "APP07-F002",
    "APP07-F003",
    "APP07-F003.1",
    "APP07-F004",
    "APP07-F006",
    "APP07-F008",
    "APP07-F009",
    "APP07-F010",
    "APP07-F011",
    "APP07-F012",
    "APP07-F014"
   ],
   "later_hooks": [
    "APP07-F003.2",
    "APP07-F007",
    "APP07-F013"
   ]
  },
  {
   "id": "CS-09",
   "name": "Text Processing Pipeline",
   "owns": [
    "APP01-F011",
    "APP01-F026",
    "APP01-F027",
    "APP01-F028",
    "APP01-F029",
    "APP01-F030",
    "APP01-F031",
    "APP01-F033",
    "APP01-F034",
    "APP01-F035",
    "APP01-F036",
    "APP01-F038"
   ],
   "later_hooks": [
    "APP01-F037",
    "APP01-F079"
   ]
  },
  {
   "id": "CS-10",
   "name": "AI Generation Engine",
   "owns": [
    "APP01-F022",
    "APP01-F039",
    "APP01-F039.1",
    "APP01-F039.2",
    "APP07-F042",
    "APP07-F045",
    "APP06-F002",
    "APP12-F001",
    "APP13-F002",
    "UF-01",
    "UF-01.1",
    "UF-01.2",
    "APP07-F048"
   ],
   "later_hooks": [
    "APP01-F009",
    "APP01-F043",
    "APP01-F044",
    "APP01-F045",
    "APP04-F004.1",
    "APP05-F001",
    "APP13-F003",
    "APP03-F002",
    "APP03-F002.1"
   ]
  },
  {
   "id": "CS-11",
   "name": "Knowledge Index, Search and Answer Service",
   "owns": [
    "APP07-F047",
    "APP02-F020",
    "APP01-F077",
    "APP01-F077.1"
   ],
   "later_hooks": [
    "APP07-F044",
    "APP05-F005",
    "APP04-F002",
    "APP04-F002.1",
    "APP05-F002",
    "APP11-F002",
    "APP11-F001"
   ]
  },
  {
   "id": "CS-12",
   "name": "Actions and Follow-ups",
   "owns": [
    "APP01-F052"
   ],
   "later_hooks": [
    "APP01-F051",
    "APP02-F023"
   ]
  },
  {
   "id": "CS-13",
   "name": "Calendar, Bot and Scheduling",
   "owns": [
    "APP07-F017",
    "APP07-F017.1",
    "APP07-F017.2",
    "APP07-F017.4",
    "APP02-F002",
    "APP02-F004",
    "APP02-F005",
    "APP02-F007",
    "APP02-F008",
    "APP02-F009",
    "APP02-F012",
    "APP02-F011",
    "APP10-F003",
    "APP07-F052"
   ],
   "later_hooks": [
    "APP07-F017.3"
   ]
  },
  {
   "id": "CS-14",
   "name": "Consent, Privacy and Compliance Gates",
   "owns": [
    "APP07-F016",
    "APP01-F048",
    "APP05-F003",
    "APP05-F003.1",
    "APP02-F035",
    "APP02-F037"
   ],
   "later_hooks": [
    "APP01-F013"
   ]
  },
  {
   "id": "CS-15",
   "name": "Access Policy and Sharing",
   "owns": [
    "APP07-F031",
    "APP07-F032",
    "APP07-F032.1",
    "APP07-F033",
    "APP07-F033.1",
    "APP07-F033.2",
    "APP07-F035",
    "APP07-F035.1",
    "APP02-F022",
    "APP08-F002"
   ],
   "later_hooks": [
    "APP07-F030"
   ]
  },
  {
   "id": "CS-16",
   "name": "Lifecycle, Deletion, Export and Archive",
   "owns": [
    "APP01-F023",
    "APP01-F023.1",
    "APP01-F023.2",
    "APP01-F023.3",
    "APP01-F023.4",
    "APP01-F060",
    "APP01-F060.1",
    "APP01-F060.2",
    "APP02-F024"
   ],
   "later_hooks": []
  },
  {
   "id": "CS-17",
   "name": "Personal Notes and Dictation",
   "owns": [
    "APP07-F024",
    "APP01-F053"
   ],
   "later_hooks": [
    "APP07-F024.1",
    "APP01-F054",
    "APP01-F063",
    "APP01-F064"
   ]
  },
  {
   "id": "CS-18",
   "name": "Team Chat and NanoBots",
   "owns": [
    "UF-02"
   ],
   "later_hooks": []
  },
  {
   "id": "CS-19",
   "name": "Integrations and Developer Surface",
   "owns": [
    "APP01-F076",
    "APP01-F078"
   ],
   "later_hooks": [
    "APP01-F042",
    "APP01-F042.1",
    "APP04-F005"
   ]
  },
  {
   "id": "CS-20",
   "name": "Notifications, Scheduler and Digests",
   "owns": [],
   "later_hooks": []
  },
  {
   "id": "CS-21",
   "name": "Client Applications and Design System",
   "owns": [],
   "later_hooks": []
  }
 ],
 "register": [
  {
   "id": "X-01",
   "type": "DEP",
   "finding": "UF-02 NanoBots (R1) reuse Ask AI (APP07-F044, Should Have)",
   "resolution": "Build the Retrieval and Answer service (CS-11) at R1; Ask AI screens stay Should Have (mirrors the approved shared drafting-service decision)",
   "status": "RULE"
  },
  {
   "id": "X-02",
   "type": "DEP",
   "finding": "UF-02 'NanoBot memory' vs Personal AI memory (APP13-F003, Should Have)",
   "resolution": "R1 NanoBots keep conversation history only; long-term memory arrives with APP13-F003",
   "status": "RULE"
  },
  {
   "id": "X-03",
   "type": "DUP",
   "finding": "Five scheduled outputs: APP12-F001 recurring reports, UF-02 briefings, APP01-F052 follow-up briefing, APP07-F017.2 digests, APP04-F002 keyword alerts",
   "resolution": "One scheduler/digest engine (CS-20); extends the approved APP12-F001/UF-02 shared-engine decision",
   "status": "RULE"
  },
  {
   "id": "X-04",
   "type": "GAP",
   "finding": "APP07-F024 Office Diary (R1) scope undefined (OQ-44)",
   "resolution": "Proposed R1 scope: My Thoughts, Private Personal Summaries, saved Live takeaways, Action Center personal notes, recipient notes",
   "status": "BLOCK"
  },
  {
   "id": "X-05",
   "type": "DUP",
   "finding": "12+ separate status lists (F007.1-F007.6, F060/F060.2, F069, APP01-F052, APP07-F017.2, APP02-F033, APP05-F003, APP09-F001, UF-02 invitations) (OQ-42)",
   "resolution": "One State Machine Registry: one machine per domain (Recording, Processing, Upload, Sync, Recovery, Deletion, Redaction, Bot, Action, Invitation, Enhancement) with shared display-label rules",
   "status": "BLOCK"
  },
  {
   "id": "X-06",
   "type": "DUP",
   "finding": "Five marker types: Bookmarks (APP01-F059), Saved passages (APP07-F047), Pins (UF-01.1), Copilot markers, Photo moments (APP13-F001)",
   "resolution": "One Anchor entity (timestamp + type + owner + visibility); names stay distinct in the UI",
   "status": "RULE"
  },
  {
   "id": "X-07",
   "type": "DUP",
   "finding": "Six private-note stores: My Thoughts, floating notepad, recipient notes, MindNote annotations, Pin notes, Action Center personal notes, Live takeaways",
   "resolution": "One Personal Notes store (Office Diary) with link types; every surface writes there",
   "status": "RULE"
  },
  {
   "id": "X-08",
   "type": "DUP",
   "finding": "Seven template/library concepts: note templates (APP01-F039), MindNote templates (UF-01), report templates (APP12-F001), scorecard sections (APP01-F039.2), Skills library (APP04-F004.1), Recipes (APP05-F001), NanoBot templates (UF-02)",
   "resolution": "One Template and Prompt Library with typed items; R1 types: note, MindNote, report, scorecard section",
   "status": "RULE"
  },
  {
   "id": "X-09",
   "type": "DUP",
   "finding": "Six versioned artifact kinds: transcripts, notes, templates, MindNotes, audio (enhanced/redacted), voice profiles",
   "resolution": "One Artifact Versioning service in CS-02 with lineage links",
   "status": "RULE"
  },
  {
   "id": "X-10",
   "type": "DUP",
   "finding": "Seven answer surfaces: Ask AI, cross-meeting Ask, NanoBots, MindNote Ask, recipient Ask, email assistant, MCP, unified search",
   "resolution": "One Retrieval and Answer service with an audience-aware permission filter (same as X-01)",
   "status": "RULE"
  },
  {
   "id": "X-11",
   "type": "DUP",
   "finding": "Nine sharing paths: invitations, public links, passwords, Meeting Rooms, chat shares, Ask After Each Meeting, destinations, email assistant answers, exports",
   "resolution": "One Access Policy engine (CS-15) evaluated by every path; one distribution service",
   "status": "RULE"
  },
  {
   "id": "X-12",
   "type": "DUP",
   "finding": "Ten capture routes: phone, iPad, desktop, web, watch, phone-as-mic channels, bot, add-on, import, ambient",
   "resolution": "One RecordingSession model with source type and channel list (CS-04)",
   "status": "RULE"
  },
  {
   "id": "X-13",
   "type": "GAP",
   "finding": "Deletion, redaction, revocation and account closure must reach every derived artifact (F060.2, APP05-F003, APP02-F036)",
   "resolution": "Artifact Lineage Graph in CS-02: every derived item records its sources; propagation jobs walk the graph",
   "status": "RULE"
  },
  {
   "id": "X-14",
   "type": "DUP",
   "finding": "Seven naming sources for speakers: manual, recognition (APP07-F012), contacts (APP07-F003.1), meeting window (APP07-F002), clues (APP07-F008), summary assignment (APP07-F009), Speaker N",
   "resolution": "One Identity Resolution service with precedence: Manual > consented recognition > meeting-window names > high-confidence clues > Speaker N; contact names visible to owner only",
   "status": "RULE"
  },
  {
   "id": "X-15",
   "type": "DUP",
   "finding": "Chargeable AI calls in 15+ features (notes, MindNote, infographics, reports, NanoBots, enhancement, bot credit holds, redaction suggestions...)",
   "resolution": "One Metering and Authorization middleware in CS-01; no feature calls AI providers directly",
   "status": "RULE"
  },
  {
   "id": "X-16",
   "type": "DUP",
   "finding": "Consent checks in quick start, bot auto-join, meeting detection, resume, watch, web, ambient (later)",
   "resolution": "One Consent Gate service in CS-14 called before any capture starts",
   "status": "RULE"
  },
  {
   "id": "X-17",
   "type": "DUP",
   "finding": "Notifications from processing, bots, alerts, reports, chat, invitations, recovery",
   "resolution": "One Notification service (CS-20) with dedupe, preferences and privacy-safe previews",
   "status": "RULE"
  },
  {
   "id": "X-18",
   "type": "GAP",
   "finding": "Platform parity undefined (OQ-34)",
   "resolution": "Proposed default: all R1 features on iPhone, iPad, Android, desktop and owner web, except: CLI and meeting detection and window-name reading desktop-only; keyboard iPhone-only; watch = remote and bookmarks; Local Only not on web; recipients use the viewer",
   "status": "BLOCK"
  },
  {
   "id": "X-19",
   "type": "GAP",
   "finding": "Bundled on-device models undecided (OQ-01 speech, OQ-02 summary)",
   "resolution": "Comparative test spike in Stage 0",
   "status": "BLOCK"
  },
  {
   "id": "X-20",
   "type": "GAP",
   "finding": "Technology stack not chosen",
   "resolution": "Choose in Stage 0; this guide is stack-agnostic until then",
   "status": "BLOCK"
  },
  {
   "id": "X-21",
   "type": "GAP",
   "finding": "Booking payment provider and countries (OQ-55); launch hosting region (OQ-57); server audio retention (OQ-36)",
   "resolution": "Decide in Stage 0",
   "status": "BLOCK"
  },
  {
   "id": "X-22",
   "type": "GAP",
   "finding": "Legal workstreams: recording consent (CF-03), biometric sign-off (RG-02), booking payments, ambient buffer (later), sentiment (later)",
   "resolution": "Start in Stage 0; R1 biometric features ship behind a flag until RG-02 passes",
   "status": "BLOCK"
  },
  {
   "id": "X-23",
   "type": "GAP",
   "finding": "Non-functional targets missing (performance, availability, accessibility level, data retention defaults)",
   "resolution": "Proposed defaults for approval: WCAG 2.2 AA; explicit latency/availability targets set in Stage 0",
   "status": "BLOCK"
  },
  {
   "id": "X-24",
   "type": "GAP",
   "finding": "Very large R1 (R-01): 137 items across 7 clients",
   "resolution": "Optional slicing into R1a (core capture to notes) and R1b (bot, scheduler, chat, MCP, CLI) - AI recommendation, not approved",
   "status": "RULE"
  },
  {
   "id": "X-25",
   "type": "OK",
   "finding": "APP01-F052 drafting depends on APP01-F051 (Should)",
   "resolution": "Resolved: shared drafting service at launch",
   "status": "OK"
  },
  {
   "id": "X-26",
   "type": "OK",
   "finding": "APP01-F067.1 cloud library vs APP01-F069 sync timing (Should)",
   "resolution": "Resolved: mandatory sync safeguards at launch",
   "status": "OK"
  },
  {
   "id": "X-27",
   "type": "OK",
   "finding": "APP12-F001 delivery vs APP01-F042 destinations (Should)",
   "resolution": "Resolved: R1 delivery in-app and email",
   "status": "OK"
  }
 ],
 "tasks": [
  {
   "task_id": "T-0.1",
   "stage": "S0",
   "wave": 0,
   "title": "Approve consolidation rules X-01..X-24 and record outcomes in the master file",
   "requirement_ids": [],
   "services": [],
   "depends_on": [],
   "acceptance_criteria": [
    "Each RULE item approved, changed or rejected by the product owner",
    "BLOCK items answered or assigned an owner and date"
   ]
  },
  {
   "task_id": "T-0.2",
   "stage": "S0",
   "wave": 1,
   "title": "Choose technology stack and hosting region",
   "requirement_ids": [],
   "services": [
    "CS-21"
   ],
   "depends_on": [
    "T-0.1"
   ],
   "acceptance_criteria": [
    "Stack documented per client and backend with trade-offs",
    "OQ-57 answered"
   ]
  },
  {
   "task_id": "T-0.3",
   "stage": "S0",
   "wave": 2,
   "title": "Bundled on-device model spike (speech, summary, diarization)",
   "requirement_ids": [],
   "services": [
    "CS-07",
    "CS-08",
    "CS-09"
   ],
   "depends_on": [
    "T-0.2"
   ],
   "acceptance_criteria": [
    "Benchmark protocol on multi-speaker English meeting audio",
    "OQ-01, OQ-02 answered with measured results"
   ]
  },
  {
   "task_id": "T-0.4",
   "stage": "S0",
   "wave": 0,
   "title": "Legal workstreams kick-off",
   "requirement_ids": [],
   "services": [
    "CS-14"
   ],
   "depends_on": [],
   "acceptance_criteria": [
    "Owners and timelines for CF-03, RG-02, booking payments, server audio retention (OQ-36)"
   ]
  },
  {
   "task_id": "T-1.1",
   "stage": "S1",
   "wave": 2,
   "title": "Repository, CI/CD, environments, secrets management",
   "requirement_ids": [
    "APP01-F068"
   ],
   "services": [
    "CS-01"
   ],
   "depends_on": [
    "T-0.2"
   ],
   "acceptance_criteria": [
    "Reproducible builds for all clients and backend",
    "No secrets in code or logs (automated scan)"
   ]
  },
  {
   "task_id": "T-1.2",
   "stage": "S1",
   "wave": 3,
   "title": "Shared service layer, event bus, feature flags and release-gate framework",
   "requirement_ids": [],
   "services": [
    "CS-20",
    "CS-21"
   ],
   "depends_on": [
    "T-1.1"
   ],
   "acceptance_criteria": [
    "Features can ship disabled behind flags",
    "RG-01 and RG-02 represented as enforceable gates"
   ]
  },
  {
   "task_id": "T-1.3",
   "stage": "S1",
   "wave": 3,
   "title": "Observability and privacy-safe logging",
   "requirement_ids": [],
   "services": [
    "CS-14"
   ],
   "depends_on": [
    "T-1.1"
   ],
   "acceptance_criteria": [
    "Logs never contain audio, transcripts, notes, names or keys (automated test)"
   ]
  },
  {
   "task_id": "T-1.4",
   "stage": "S1",
   "wave": 4,
   "title": "Notification service and scheduler/digest engine",
   "requirement_ids": [],
   "services": [
    "CS-20"
   ],
   "depends_on": [
    "T-1.2"
   ],
   "acceptance_criteria": [
    "One notification service with dedupe and privacy-safe previews (X-17)",
    "One scheduler engine for reports, briefings and alerts (X-03)"
   ]
  },
  {
   "task_id": "T-2.1",
   "stage": "S2",
   "wave": 4,
   "title": "Accounts, sign-in, sessions, offline session policy",
   "requirement_ids": [
    "APP01-F070"
   ],
   "services": [
    "CS-01"
   ],
   "depends_on": [
    "T-1.2"
   ],
   "acceptance_criteria": [
    "Account always required; offline sessions per OQ-35 policy",
    "Account never enables uploads or sharing by itself"
   ]
  },
  {
   "task_id": "T-2.2",
   "stage": "S2",
   "wave": 5,
   "title": "Plans, entitlement engine, metering, credits",
   "requirement_ids": [
    "APP01-F071",
    "APP01-F071.1"
   ],
   "services": [
    "CS-01"
   ],
   "depends_on": [
    "T-2.1"
   ],
   "acceptance_criteria": [
    "Free, Pro and BYOK at launch; no hard-coded prices",
    "Buy once, unlocked on every platform"
   ]
  },
  {
   "task_id": "T-2.3",
   "stage": "S2",
   "wave": 6,
   "title": "Metering and Authorization middleware with usage estimator and budgets",
   "requirement_ids": [
    "APP07-F022"
   ],
   "services": [
    "CS-01"
   ],
   "depends_on": [
    "T-2.2"
   ],
   "acceptance_criteria": [
    "Every chargeable AI call passes the middleware (X-15)",
    "Estimates shown before chargeable work; no overage without approval"
   ]
  },
  {
   "task_id": "T-2.4",
   "stage": "S2",
   "wave": 5,
   "title": "BYOK keys: device secure storage and web key vault",
   "requirement_ids": [
    "APP01-F005",
    "APP01-F068"
   ],
   "services": [
    "CS-01"
   ],
   "depends_on": [
    "T-2.1"
   ],
   "acceptance_criteria": [
    "Keys never in plaintext, logs or browser storage",
    "Web vault usable only by the owner's signed-in sessions"
   ]
  },
  {
   "task_id": "T-2.5",
   "stage": "S2",
   "wave": 11,
   "title": "Account closure with export prompt and 30-day grace",
   "requirement_ids": [
    "APP02-F036"
   ],
   "services": [
    "CS-01",
    "CS-16"
   ],
   "depends_on": [
    "T-3.3",
    "T-11.3",
    "T-11.4"
   ],
   "acceptance_criteria": [
    "Cancelling never deletes data",
    "Links, MCP, calendar revoked and voice profiles deleted immediately on closure"
   ]
  },
  {
   "task_id": "T-3.1",
   "stage": "S3",
   "wave": 4,
   "title": "Canonical data model and Artifact Versioning service",
   "requirement_ids": [
    "APP01-F008",
    "APP01-F025",
    "APP01-F025.1",
    "APP07-F043"
   ],
   "services": [
    "CS-02"
   ],
   "depends_on": [
    "T-1.2"
   ],
   "acceptance_criteria": [
    "One versioning service for all artifact kinds (X-09)",
    "Meetings exempt from personal history retention"
   ]
  },
  {
   "task_id": "T-3.2",
   "stage": "S3",
   "wave": 4,
   "title": "State Machine Registry",
   "requirement_ids": [],
   "services": [
    "CS-02"
   ],
   "depends_on": [
    "T-1.2"
   ],
   "acceptance_criteria": [
    "All domain status machines defined once (X-05, OQ-42)",
    "UI labels derived from the registry"
   ]
  },
  {
   "task_id": "T-3.3",
   "stage": "S3",
   "wave": 5,
   "title": "Artifact Lineage Graph",
   "requirement_ids": [],
   "services": [
    "CS-02"
   ],
   "depends_on": [
    "T-3.1"
   ],
   "acceptance_criteria": [
    "Every derived artifact records its sources (X-13)",
    "Propagation job can enumerate all descendants of a meeting or passage"
   ]
  },
  {
   "task_id": "T-3.4",
   "stage": "S3",
   "wave": 5,
   "title": "Storage, personal cloud library, Local Only enforcement",
   "requirement_ids": [
    "APP01-F067",
    "APP01-F067.1",
    "APP01-F004"
   ],
   "services": [
    "CS-03"
   ],
   "depends_on": [
    "T-3.1"
   ],
   "acceptance_criteria": [
    "Opted-in meetings visible on web, desktop, mobile",
    "Local Only meetings never leave the device (network test)"
   ]
  },
  {
   "task_id": "T-3.5",
   "stage": "S3",
   "wave": 5,
   "title": "Live update delivery (silent refresh that waits for unsaved edits)",
   "requirement_ids": [
    "APP02-F015"
   ],
   "services": [
    "CS-02"
   ],
   "depends_on": [
    "T-3.1"
   ],
   "acceptance_criteria": [
    "Updates never overwrite unsaved edits"
   ]
  },
  {
   "task_id": "T-4.1",
   "stage": "S4",
   "wave": 5,
   "title": "RecordingSession engine and channel model",
   "requirement_ids": [
    "APP01-F024",
    "APP07-F018",
    "APP01-F058"
   ],
   "services": [
    "CS-04"
   ],
   "depends_on": [
    "T-3.1"
   ],
   "acceptance_criteria": [
    "All capture sources create the same session model (X-12)",
    "One meeting per account; extra devices join as channels"
   ]
  },
  {
   "task_id": "T-4.2",
   "stage": "S4",
   "wave": 6,
   "title": "Consent Gate service",
   "requirement_ids": [
    "APP07-F016"
   ],
   "services": [
    "CS-14"
   ],
   "depends_on": [
    "T-4.1"
   ],
   "acceptance_criteria": [
    "No audio captured before required consent (X-16)",
    "Standing consent disabled until legal approval"
   ]
  },
  {
   "task_id": "T-4.3",
   "stage": "S4",
   "wave": 7,
   "title": "Mobile quick start, Live Activities, context-preserving retry",
   "requirement_ids": [
    "APP01-F055",
    "APP01-F055.1"
   ],
   "services": [
    "CS-04"
   ],
   "depends_on": [
    "T-4.2"
   ],
   "acceptance_criteria": [
    "Action Button, Back Tap, AssistiveTouch, Shortcuts start capture after consent",
    "Retry keeps context and never duplicates sessions"
   ]
  },
  {
   "task_id": "T-4.4",
   "stage": "S4",
   "wave": 7,
   "title": "Desktop capture with system audio and meeting detection",
   "requirement_ids": [
    "APP16-F001"
   ],
   "services": [
    "CS-04"
   ],
   "depends_on": [
    "T-4.2"
   ],
   "acceptance_criteria": [
    "Detected calls prompt 'Record?' and never auto-record"
   ]
  },
  {
   "task_id": "T-4.5",
   "stage": "S4",
   "wave": 7,
   "title": "Browser microphone recording (owner web app)",
   "requirement_ids": [
    "APP02-F039"
   ],
   "services": [
    "CS-04"
   ],
   "depends_on": [
    "T-4.2"
   ],
   "acceptance_criteria": [
    "Online-call warning shown; Local Only unavailable on web"
   ]
  },
  {
   "task_id": "T-4.6",
   "stage": "S4",
   "wave": 6,
   "title": "Apple Watch remote control and bookmarks",
   "requirement_ids": [
    "APP01-F059"
   ],
   "services": [
    "CS-04"
   ],
   "depends_on": [
    "T-4.1"
   ],
   "acceptance_criteria": [
    "Bookmarks stored as Anchor entities (X-06)"
   ]
  },
  {
   "task_id": "T-4.7",
   "stage": "S4",
   "wave": 6,
   "title": "Feedback, sound meter, forgot-to-stop safeguards",
   "requirement_ids": [
    "APP01-F061",
    "APP01-F061.1",
    "APP01-F062"
   ],
   "services": [
    "CS-04"
   ],
   "depends_on": [
    "T-4.1"
   ],
   "acceptance_criteria": [
    "Feedback only after verified state change",
    "Silence alert never stops recording automatically"
   ]
  },
  {
   "task_id": "T-4.8",
   "stage": "S4",
   "wave": 7,
   "title": "Resume a saved meeting",
   "requirement_ids": [
    "APP07-F023"
   ],
   "services": [
    "CS-04"
   ],
   "depends_on": [
    "T-4.2"
   ],
   "acceptance_criteria": [
    "Consent re-checked on resume; gaps marked"
   ]
  },
  {
   "task_id": "T-4.9",
   "stage": "S4",
   "wave": 6,
   "title": "Photo moments",
   "requirement_ids": [
    "APP13-F001"
   ],
   "services": [
    "CS-04"
   ],
   "depends_on": [
    "T-4.1",
    "T-3.3"
   ],
   "acceptance_criteria": [
    "Photos stored as Anchors with OCR text; covered by redaction lineage"
   ]
  },
  {
   "task_id": "T-5.1",
   "stage": "S5",
   "wave": 5,
   "title": "Processing Center, background queue, progress and ETA",
   "requirement_ids": [
    "APP01-F007",
    "APP01-F007.1",
    "APP01-F007.2"
   ],
   "services": [
    "CS-05"
   ],
   "depends_on": [
    "T-3.2",
    "T-1.4"
   ],
   "acceptance_criteria": [
    "Back-to-back meetings never wait; 100% only when truly complete"
   ]
  },
  {
   "task_id": "T-5.2",
   "stage": "S5",
   "wave": 6,
   "title": "Offline upload and actionable diagnostics",
   "requirement_ids": [
    "APP01-F007.3",
    "APP01-F007.5"
   ],
   "services": [
    "CS-05"
   ],
   "depends_on": [
    "T-5.1"
   ],
   "acceptance_criteria": [
    "Resumable uploads; retry never duplicates"
   ]
  },
  {
   "task_id": "T-5.3",
   "stage": "S5",
   "wave": 6,
   "title": "Crash recovery and Recovery and Continuity Center",
   "requirement_ids": [
    "APP01-F007.4",
    "APP01-F007.6"
   ],
   "services": [
    "CS-05"
   ],
   "depends_on": [
    "T-5.1"
   ],
   "acceptance_criteria": [
    "Microphone never reactivated automatically after crash or reboot"
   ]
  },
  {
   "task_id": "T-6.1",
   "stage": "S6",
   "wave": 7,
   "title": "Import, large media, batch, migration studio",
   "requirement_ids": [
    "APP01-F014",
    "APP01-F015",
    "APP02-F033",
    "APP07-F051"
   ],
   "services": [
    "CS-06"
   ],
   "depends_on": [
    "T-5.2"
   ],
   "acceptance_criteria": [
    "One recording in, one meeting out; sections never shown as separate meetings",
    "Duplicate-safe migration"
   ]
  },
  {
   "task_id": "T-6.2",
   "stage": "S6",
   "wave": 8,
   "title": "Audio enhancement (Part A)",
   "requirement_ids": [
    "APP09-F001"
   ],
   "services": [
    "CS-06"
   ],
   "depends_on": [
    "T-6.1"
   ],
   "acceptance_criteria": [
    "Original always kept; enhanced versions labelled; smart source choice"
   ]
  },
  {
   "task_id": "T-6.3",
   "stage": "S6",
   "wave": 7,
   "title": "Transcription orchestrator: catalogue, routing, bundled model, live, prewarm",
   "requirement_ids": [
    "APP01-F001",
    "APP01-F002",
    "APP01-F006",
    "APP01-F010",
    "APP01-F012"
   ],
   "services": [
    "CS-07"
   ],
   "depends_on": [
    "T-0.3",
    "T-2.3"
   ],
   "acceptance_criteria": [
    "Per-meeting on-device or cloud choice",
    "Live transcript kept as its own version"
   ]
  },
  {
   "task_id": "T-6.4",
   "stage": "S6",
   "wave": 8,
   "title": "Transcript versions and multichannel merge",
   "requirement_ids": [
    "APP01-F020"
   ],
   "services": [
    "CS-07"
   ],
   "depends_on": [
    "T-6.3"
   ],
   "acceptance_criteria": [
    "Chronological merge with channel IDs and global timestamps"
   ]
  },
  {
   "task_id": "T-6.5",
   "stage": "S6",
   "wave": 9,
   "title": "Transcript editor with tracked edits",
   "requirement_ids": [
    "APP01-F021"
   ],
   "services": [
    "CS-07"
   ],
   "depends_on": [
    "T-6.4"
   ],
   "acceptance_criteria": [
    "Edits create tracked versions; originals preserved"
   ]
  },
  {
   "task_id": "T-7.1",
   "stage": "S7",
   "wave": 8,
   "title": "Diarization engines (local and online)",
   "requirement_ids": [
    "APP01-F016",
    "APP01-F018"
   ],
   "services": [
    "CS-08"
   ],
   "depends_on": [
    "T-6.3"
   ],
   "acceptance_criteria": [
    "Both engines available; provider-native labels used where available"
   ]
  },
  {
   "task_id": "T-7.2",
   "stage": "S7",
   "wave": 9,
   "title": "Identity Resolution service and naming sources",
   "requirement_ids": [
    "APP01-F017",
    "APP01-F017.1",
    "APP01-F017.2",
    "APP07-F002",
    "APP07-F003",
    "APP07-F003.1",
    "APP07-F004",
    "APP07-F006",
    "APP07-F008",
    "APP07-F009",
    "APP07-F010",
    "APP07-F011",
    "APP07-F014"
   ],
   "services": [
    "CS-08"
   ],
   "depends_on": [
    "T-7.1"
   ],
   "acceptance_criteria": [
    "Precedence rule applied (X-14)",
    "Renames relabel, never reassign; contact names owner-only"
   ]
  },
  {
   "task_id": "T-7.3",
   "stage": "S7",
   "wave": 10,
   "title": "Consent-based cross-meeting recognition behind RG-02 flag",
   "requirement_ids": [
    "APP07-F012"
   ],
   "services": [
    "CS-08"
   ],
   "depends_on": [
    "T-7.2",
    "T-1.2"
   ],
   "acceptance_criteria": [
    "Disabled in production until RG-02 passes",
    "No enrolment without consent"
   ]
  },
  {
   "task_id": "T-8.1",
   "stage": "S8",
   "wave": 8,
   "title": "Dictionary, categories, limits, personal learning",
   "requirement_ids": [
    "APP01-F011",
    "APP01-F026",
    "APP01-F027",
    "APP01-F033"
   ],
   "services": [
    "CS-09"
   ],
   "depends_on": [
    "T-6.3"
   ],
   "acceptance_criteria": [
    "Terms never dropped silently in live mode"
   ]
  },
  {
   "task_id": "T-8.2",
   "stage": "S8",
   "wave": 9,
   "title": "Replacement pipeline (simple, regex, timing)",
   "requirement_ids": [
    "APP01-F028",
    "APP01-F029",
    "APP01-F030",
    "APP01-F031"
   ],
   "services": [
    "CS-09"
   ],
   "depends_on": [
    "T-8.1"
   ],
   "acceptance_criteria": [
    "Safe regex limits; before-AI default"
   ]
  },
  {
   "task_id": "T-8.3",
   "stage": "S8",
   "wave": 10,
   "title": "Clean-up modes, tone, smart paragraphs",
   "requirement_ids": [
    "APP01-F034",
    "APP01-F035",
    "APP01-F036"
   ],
   "services": [
    "CS-09"
   ],
   "depends_on": [
    "T-8.2"
   ],
   "acceptance_criteria": [
    "Verbatim always available; never changes figures, dates or commitments"
   ]
  },
  {
   "task_id": "T-9.1",
   "stage": "S9",
   "wave": 7,
   "title": "AI guard: prompt-injection protection and evidence linking (RG-01)",
   "requirement_ids": [
    "APP01-F048"
   ],
   "services": [
    "CS-14",
    "CS-10"
   ],
   "depends_on": [
    "T-2.3"
   ],
   "acceptance_criteria": [
    "All meeting and external content treated as untrusted",
    "Regression suite runs in CI"
   ]
  },
  {
   "task_id": "T-9.2",
   "stage": "S9",
   "wave": 8,
   "title": "Template and Prompt Library",
   "requirement_ids": [
    "APP01-F039",
    "APP01-F039.1",
    "APP01-F039.2"
   ],
   "services": [
    "CS-10"
   ],
   "depends_on": [
    "T-9.1"
   ],
   "acceptance_criteria": [
    "Typed items (X-08); in-progress generation keeps its template version"
   ]
  },
  {
   "task_id": "T-9.3",
   "stage": "S9",
   "wave": 9,
   "title": "Notes generation, regeneration, publish, official vs personal summary, safe links",
   "requirement_ids": [
    "APP01-F022",
    "APP07-F042",
    "APP07-F048"
   ],
   "services": [
    "CS-10"
   ],
   "depends_on": [
    "T-9.2",
    "T-3.1"
   ],
   "acceptance_criteria": [
    "Official summaries never use My Thoughts",
    "Drafts never shown to recipients"
   ]
  },
  {
   "task_id": "T-9.4",
   "stage": "S9",
   "wave": 10,
   "title": "Meeting titles",
   "requirement_ids": [
    "APP07-F045"
   ],
   "services": [
    "CS-10"
   ],
   "depends_on": [
    "T-9.3"
   ],
   "acceptance_criteria": [
    "AI title auto-applied only when blank"
   ]
  },
  {
   "task_id": "T-9.5",
   "stage": "S9",
   "wave": 10,
   "title": "MindNote with Pins and Discussion Evolution",
   "requirement_ids": [
    "UF-01",
    "UF-01.1",
    "UF-01.2"
   ],
   "services": [
    "CS-10"
   ],
   "depends_on": [
    "T-9.3",
    "T-3.3"
   ],
   "acceptance_criteria": [
    "Every node evidence-linked; Pins stored as Anchors"
   ]
  },
  {
   "task_id": "T-9.6",
   "stage": "S9",
   "wave": 9,
   "title": "Infographics and checklist scorecards",
   "requirement_ids": [
    "APP13-F002",
    "APP06-F002"
   ],
   "services": [
    "CS-10"
   ],
   "depends_on": [
    "T-9.2"
   ],
   "acceptance_criteria": [
    "No person scoring"
   ]
  },
  {
   "task_id": "T-9.7",
   "stage": "S9",
   "wave": 10,
   "title": "Multi-meeting and recurring reports on the shared scheduler engine",
   "requirement_ids": [
    "APP12-F001"
   ],
   "services": [
    "CS-10",
    "CS-20"
   ],
   "depends_on": [
    "T-10.1",
    "T-9.3",
    "T-1.4"
   ],
   "acceptance_criteria": [
    "One scheduler engine (X-03); budget check per run"
   ]
  },
  {
   "task_id": "T-9.8",
   "stage": "S9",
   "wave": 10,
   "title": "Shared drafting service and Retrieval and Answer service",
   "requirement_ids": [],
   "services": [
    "CS-10",
    "CS-11"
   ],
   "depends_on": [
    "T-9.1",
    "T-10.1"
   ],
   "acceptance_criteria": [
    "Audience-aware permission filter (X-10)"
   ]
  },
  {
   "task_id": "T-10.1",
   "stage": "S10",
   "wave": 9,
   "title": "Knowledge index and search (in-meeting and library-wide)",
   "requirement_ids": [
    "APP07-F047",
    "APP02-F020"
   ],
   "services": [
    "CS-11"
   ],
   "depends_on": [
    "T-3.3",
    "T-6.4"
   ],
   "acceptance_criteria": [
    "Local Only searched on-device only; no AI credits for keyword search"
   ]
  },
  {
   "task_id": "T-10.2",
   "stage": "S10",
   "wave": 11,
   "title": "Unified AI Action and Follow-Up Center",
   "requirement_ids": [
    "APP01-F052"
   ],
   "services": [
    "CS-12"
   ],
   "depends_on": [
    "T-9.8"
   ],
   "acceptance_criteria": [
    "Mentions never become commitments; drafts never sent automatically"
   ]
  },
  {
   "task_id": "T-10.3",
   "stage": "S10",
   "wave": 10,
   "title": "MCP server (read-only) with guided connection",
   "requirement_ids": [
    "APP01-F077",
    "APP01-F077.1"
   ],
   "services": [
    "CS-11"
   ],
   "depends_on": [
    "T-10.1",
    "T-11.1"
   ],
   "acceptance_criteria": [
    "Read-only; Local Only never exposed remotely"
   ]
  },
  {
   "task_id": "T-11.1",
   "stage": "S11",
   "wave": 5,
   "title": "Access Policy engine, invitations, links, passwords, mobile share sheet",
   "requirement_ids": [
    "APP07-F031",
    "APP07-F032",
    "APP07-F032.1",
    "APP07-F033",
    "APP07-F033.1",
    "APP07-F033.2",
    "APP08-F002"
   ],
   "services": [
    "CS-15"
   ],
   "depends_on": [
    "T-3.1",
    "T-2.1"
   ],
   "acceptance_criteria": [
    "Every sharing path evaluates the same policy (X-11)",
    "Public links summary-only, password optional"
   ]
  },
  {
   "task_id": "T-11.2",
   "stage": "S11",
   "wave": 6,
   "title": "Recipient web viewer, recipient notes, private AI chats",
   "requirement_ids": [
    "APP07-F035",
    "APP07-F035.1",
    "APP02-F022"
   ],
   "services": [
    "CS-15"
   ],
   "depends_on": [
    "T-11.1"
   ],
   "acceptance_criteria": [
    "Recipients see published versions only; owner chats never shown"
   ]
  },
  {
   "task_id": "T-11.3",
   "stage": "S11",
   "wave": 10,
   "title": "Export and render service, Copy All, bookmark digest, full account archive",
   "requirement_ids": [
    "APP01-F023",
    "APP01-F023.1",
    "APP01-F023.2",
    "APP01-F023.3",
    "APP01-F023.4",
    "APP02-F024"
   ],
   "services": [
    "CS-16"
   ],
   "depends_on": [
    "T-9.3"
   ],
   "acceptance_criteria": [
    "Export free on every plan; My Thoughts excluded except owner archive"
   ]
  },
  {
   "task_id": "T-11.4",
   "stage": "S11",
   "wave": 6,
   "title": "Discard, Recently Discarded, deletion lifecycle",
   "requirement_ids": [
    "APP01-F060",
    "APP01-F060.1",
    "APP01-F060.2"
   ],
   "services": [
    "CS-16"
   ],
   "depends_on": [
    "T-3.3",
    "T-11.1"
   ],
   "acceptance_criteria": [
    "Deletion propagates through the lineage graph; restored meetings return private"
   ]
  },
  {
   "task_id": "T-11.5",
   "stage": "S11",
   "wave": 10,
   "title": "Redaction Studio and AI sensitive-content suggestions",
   "requirement_ids": [
    "APP05-F003",
    "APP05-F003.1"
   ],
   "services": [
    "CS-14"
   ],
   "depends_on": [
    "T-3.3",
    "T-11.4",
    "T-6.2",
    "T-6.5"
   ],
   "acceptance_criteria": [
    "Redaction reaches every version and derived artifact; never 100% until verified"
   ]
  },
  {
   "task_id": "T-11.6",
   "stage": "S11",
   "wave": 7,
   "title": "Training opt-in policy and provider data rules ('Where your data goes')",
   "requirement_ids": [
    "APP02-F035",
    "APP02-F037"
   ],
   "services": [
    "CS-14"
   ],
   "depends_on": [
    "T-2.3"
   ],
   "acceptance_criteria": [
    "Off by default; providers with zero/minimal retention and no-training terms"
   ]
  },
  {
   "task_id": "T-12.1",
   "stage": "S12",
   "wave": 5,
   "title": "Calendar service: read/write, Upcoming list, link-at-start, banner, invite notices",
   "requirement_ids": [
    "APP07-F017",
    "APP07-F017.1",
    "APP02-F011",
    "APP07-F052"
   ],
   "services": [
    "CS-13"
   ],
   "depends_on": [
    "T-2.1"
   ],
   "acceptance_criteria": [
    "Write access requested only when enabled"
   ]
  },
  {
   "task_id": "T-12.2",
   "stage": "S12",
   "wave": 7,
   "title": "Bot platform for 5 meeting services",
   "requirement_ids": [
    "APP02-F002",
    "APP02-F004",
    "APP02-F005",
    "APP02-F007",
    "APP02-F008",
    "APP02-F009",
    "APP02-F012"
   ],
   "services": [
    "CS-13"
   ],
   "depends_on": [
    "T-4.2",
    "T-2.3"
   ],
   "acceptance_criteria": [
    "Consent confirmed before joining where required",
    "Never cut off mid-meeting; pending charges need approval"
   ]
  },
  {
   "task_id": "T-12.3",
   "stage": "S12",
   "wave": 12,
   "title": "Bot Meeting Management, delegation, briefings, alerts",
   "requirement_ids": [
    "APP07-F017.2",
    "APP07-F017.4"
   ],
   "services": [
    "CS-13"
   ],
   "depends_on": [
    "T-12.2",
    "T-10.2",
    "T-1.4"
   ],
   "acceptance_criteria": [
    "Bot never votes, approves or speaks for the user; one alert per cause"
   ]
  },
  {
   "task_id": "T-12.4",
   "stage": "S12",
   "wave": 6,
   "title": "Booking scheduler (advanced) with link creation and payments",
   "requirement_ids": [
    "APP10-F003"
   ],
   "services": [
    "CS-13"
   ],
   "depends_on": [
    "T-12.1"
   ],
   "acceptance_criteria": [
    "Free/busy only on booking pages; OQ-55 resolved before payments go live"
   ]
  },
  {
   "task_id": "T-12.5",
   "stage": "S12",
   "wave": 11,
   "title": "CLI (desktop), deeplinks, built-in document exports",
   "requirement_ids": [
    "APP01-F076",
    "APP01-F078"
   ],
   "services": [
    "CS-19"
   ],
   "depends_on": [
    "T-11.3"
   ],
   "acceptance_criteria": [
    "CLI off by default; action links always confirmed"
   ]
  },
  {
   "task_id": "T-13.1",
   "stage": "S13",
   "wave": 5,
   "title": "Office Diary personal notes store and My Thoughts",
   "requirement_ids": [
    "APP07-F024"
   ],
   "services": [
    "CS-17"
   ],
   "depends_on": [
    "T-3.1"
   ],
   "acceptance_criteria": [
    "All personal content in one store (X-07)"
   ]
  },
  {
   "task_id": "T-13.2",
   "stage": "S13",
   "wave": 11,
   "title": "iPhone keyboard dictation with smart spacing",
   "requirement_ids": [
    "APP01-F053",
    "APP01-F038"
   ],
   "services": [
    "CS-17"
   ],
   "depends_on": [
    "T-8.3"
   ],
   "acceptance_criteria": [
    "Requires Full Access; secure fields use system keyboard"
   ]
  },
  {
   "task_id": "T-13.3",
   "stage": "S13",
   "wave": 11,
   "title": "Team Chat (DMs, groups, Meeting Rooms) and NanoBots",
   "requirement_ids": [
    "UF-02"
   ],
   "services": [
    "CS-18"
   ],
   "depends_on": [
    "T-9.8",
    "T-11.1",
    "T-1.4"
   ],
   "acceptance_criteria": [
    "NanoBots reveal only what the whole audience may see",
    "No workspaces or channels in R1"
   ]
  },
  {
   "task_id": "T-14.1",
   "stage": "S14",
   "wave": 2,
   "title": "Design system (premium native direction, light/dark, accessibility)",
   "requirement_ids": [],
   "services": [
    "CS-21"
   ],
   "depends_on": [
    "T-0.2"
   ],
   "acceptance_criteria": [
    "Tokens and components shared across clients",
    "Accessibility target per X-23"
   ]
  },
  {
   "task_id": "T-14.2",
   "stage": "S14",
   "wave": 6,
   "title": "Client shells and navigation: iPhone, iPad, Android, desktop, owner web, recipient viewer, watch",
   "requirement_ids": [],
   "services": [
    "CS-21"
   ],
   "depends_on": [
    "T-14.1",
    "T-4.1"
   ],
   "acceptance_criteria": [
    "Parity matrix (X-18) satisfied"
   ]
  },
  {
   "task_id": "T-14.3",
   "stage": "S14",
   "wave": 13,
   "title": "Client feature completion and parity verification",
   "requirement_ids": [],
   "services": [
    "CS-21"
   ],
   "depends_on": [
    "T-14.2",
    "T-2.5",
    "T-4.3",
    "T-4.4",
    "T-4.5",
    "T-4.6",
    "T-4.7",
    "T-4.8",
    "T-4.9",
    "T-5.3",
    "T-6.1",
    "T-7.3",
    "T-8.3",
    "T-9.4",
    "T-9.5",
    "T-9.6",
    "T-9.7",
    "T-10.2",
    "T-10.3",
    "T-11.2",
    "T-11.5",
    "T-11.6",
    "T-12.3",
    "T-12.4",
    "T-12.5",
    "T-13.1",
    "T-13.2",
    "T-13.3"
   ],
   "acceptance_criteria": [
    "Every R1 feature reachable on each platform per the parity matrix (X-18)",
    "No client duplicates service logic"
   ]
  },
  {
   "task_id": "T-15.1",
   "stage": "S15",
   "wave": 13,
   "title": "RG-01 prompt-injection regression and penetration testing",
   "requirement_ids": [],
   "services": [
    "CS-14"
   ],
   "depends_on": [
    "T-9.1",
    "T-10.3",
    "T-11.2",
    "T-12.3",
    "T-13.3"
   ],
   "acceptance_criteria": [
    "Release blocked until passed"
   ]
  },
  {
   "task_id": "T-15.2",
   "stage": "S15",
   "wave": 11,
   "title": "RG-02 biometric legal sign-off and enablement",
   "requirement_ids": [],
   "services": [
    "CS-14",
    "CS-08"
   ],
   "depends_on": [
    "T-7.3",
    "T-0.4"
   ],
   "acceptance_criteria": [
    "Biometric features stay disabled until sign-off"
   ]
  },
  {
   "task_id": "T-15.3",
   "stage": "S15",
   "wave": 14,
   "title": "End-to-end, accessibility, performance, security and privacy test campaign",
   "requirement_ids": [],
   "services": [
    "CS-21"
   ],
   "depends_on": [
    "T-14.3"
   ],
   "acceptance_criteria": [
    "Every R1 item has passing acceptance tests (traceability check)"
   ]
  },
  {
   "task_id": "T-15.4",
   "stage": "S15",
   "wave": 15,
   "title": "Launch readiness: store submissions, support URL, documentation",
   "requirement_ids": [],
   "services": [
    "CS-21"
   ],
   "depends_on": [
    "T-15.1",
    "T-15.2",
    "T-15.3"
   ],
   "acceptance_criteria": [
    "All gates green; open BLOCK items closed"
   ]
  }
 ]
}
```
