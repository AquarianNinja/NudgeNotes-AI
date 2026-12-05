<div align="center">

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/assets/banner-dark.svg">
  <img alt="Nudge Notes — accurate transcripts, honest notes, private by default" src="docs/assets/banner-light.svg" width="100%">
</picture>

### An AI meeting-notes app you can trust with your meetings

Record in the browser, transcribe on your own device or in the cloud, and get notes that point to the exact moment behind every decision. Nothing leaves your library unless you share it.

<p>
  <img alt="Next.js 16.4.6" src="https://img.shields.io/badge/Next.js-16.4.6-000000?logo=nextdotjs&logoColor=white">
  <img alt="React 19.3" src="https://img.shields.io/badge/React-19.3-087EA4?logo=react&logoColor=white">
  <img alt="TypeScript strict" src="https://img.shields.io/badge/TypeScript-strict-3178C6?logo=typescript&logoColor=white">
  <img alt="Tailwind CSS v4" src="https://img.shields.io/badge/Tailwind_CSS-v4-06B6D4?logo=tailwindcss&logoColor=white">
  <img alt="SQLite via node:sqlite" src="https://img.shields.io/badge/SQLite-node%3Asqlite-003B57?logo=sqlite&logoColor=white">
  <img alt="Claude Opus 5.5" src="https://img.shields.io/badge/AI-Claude_Opus_5.5-D97757?logo=anthropic&logoColor=white">
  <img alt="WCAG 2.2 AA checked with axe" src="https://img.shields.io/badge/WCAG_2.2_AA-axe_checked-6E40C9">
  <img alt="635 tests passing" src="https://img.shields.io/badge/tests-635_passing-2EA44F">
</p>

<p>
  <a href="#-what-you-can-do">Features</a> ·
  <a href="#-a-look-inside">Screenshots</a> ·
  <a href="#-how-it-works">How it works</a> ·
  <a href="#-privacy-and-trust">Privacy</a> ·
  <a href="#-quick-start">Quick start</a> ·
  <a href="#-project-status">Status</a>
</p>

<img alt="Recording a meeting in the browser: live timer, level meter, bookmarks, photos and private thoughts" src="docs/screenshots/recorder-dark.png" width="92%">

</div>

<br>

<table>
  <tr>
    <td width="33%" valign="top">
      <h3>🎙️ Accurate transcripts</h3>
      Five transcription engines: free in-browser Whisper, OpenAI, AssemblyAI, Deepgram and Google Chirp. Choose per meeting. Every run and every edit is kept as its own version.
    </td>
    <td width="33%" valign="top">
      <h3>🧾 Honest notes</h3>
      Claude writes decisions, actions and deadlines with evidence chips that jump to the moment in the audio. What the meeting didn't establish is marked <i>Not established</i>, never guessed.
    </td>
    <td width="33%" valign="top">
      <h3>🔒 Private by default</h3>
      Consent is confirmed before every recording. Recipients only ever see the parts you publish. Public links are summary-only, and private contact names show as "Speaker N" to everyone else.
    </td>
  </tr>
</table>

## ✨ What you can do

| | Area | Highlights |
|---|---|---|
| 🎙️ | **Record** | Record in any modern browser. Pause, bookmark with the <kbd>B</kbd> key, snap photo moments (their text becomes searchable), and jot private thoughts as you go. Add a phone as a second microphone with a code or QR. Audio is saved on the device every few seconds and uploaded in verified chunks, so a crash or lost connection doesn't lose the meeting. |
| 📥 | **Import** | Audio and video files, batch import, and long recordings split at natural pauses. Migration Studio brings in meetings exported from Otter and Granola. |
| 📝 | **Transcribe** | On-device Whisper (audio never leaves the browser) or a cloud engine with your own key. Live transcript while recording, multi-microphone merge, an editor with tracked versions, and side-by-side version compare. |
| 🗣️ | **Speakers** | Automatic speaker detection, rename once for this meeting or everywhere, split and merge, and name suggestions from what people say. Suggestions are never guesses. Private contact names stay private. |
| 🔤 | **Words and clean-up** | 15 built-in industry vocabularies, learned words you approve, find-and-replace rules (including sandboxed regex), filler-word removal, smart paragraphs and spacing. |
| ✨ | **AI notes** | A template library: 8 note templates, MindNote mind maps, report templates and checklist scorecards. Notes are drafts until you publish. Also AI titles, MindNotes with pins, infographics, scorecards and multi-meeting reports. |
| 🔎 | **Find** | Exact or approximate search across titles, notes, transcripts and photo text, with filters. Topic History Timeline, saved passages, and a separate private search for your own thoughts. |
| ✅ | **Action Center** | Actions, questions for you and deadlines, each with evidence. AI-drafted replies you edit and send yourself; nothing is ever sent automatically. Follow-up briefings. |
| 🔗 | **Share safely** | Invite people by email and choose which parts they get. Recipients see published content only. Public links are summary-only, with an optional password and expiry. Includes an access log and one-click revoke. |
| 📤 | **Export** | DOCX, PDF, Markdown, TXT, HTML, CSV, XLSX, JSON, SRT and VTT subtitles, audio (WAV, MP3, M4A, FLAC), a ZIP package, Copy All, Notion and Google Docs, and a full account archive. |
| 🛡️ | **Data rights** | Redaction Studio silences audio and removes text from every version, then verifies the result. Recently Discarded keeps meetings for 7 days by default. Permanent deletion follows every derived copy. Account closure has a grace period. |
| 📅 | **Calendar and bots** | Google and Microsoft calendars, a "Coming up" list, and record-from-event. A meeting bot (through Recall.ai) joins Zoom, Google Meet, Microsoft Teams, Webex and GoTo Meeting, with auto-join rules and a Bot Center. Also booking pages. |
| 📓 | **Office Diary** | Your private My Thoughts with dictation, reminders and follow-ups, linked back to the meeting moment. |
| 💬 | **Team Chat** | Direct messages, groups and Meeting Rooms, with files, search, an activity feed and offline drafts. Sharing a meeting in chat still goes through the sharing policy. |
| 🧑‍💻 | **For developers** | A read-only MCP server for AI assistants: off by default, OAuth 2.1 and scoped tokens. Also a command-line tool and deep links. |

## 📸 A look inside

<table>
  <tr>
    <td width="50%"><img alt="Home: coming up, needs your attention, processing and past meetings" src="docs/screenshots/home-light.png"><br><sub><b>Home:</b> what's coming up, what needs you, and every past meeting.</sub></td>
    <td width="50%"><img alt="Template library with built-in note templates" src="docs/screenshots/templates-light.png"><br><sub><b>Templates:</b> one versioned library for notes, MindNotes, reports and scorecards.</sub></td>
  </tr>
  <tr>
    <td width="50%"><img alt="Dictionary with industry vocabularies switched on" src="docs/screenshots/dictionary-light.png"><br><sub><b>Dictionary:</b> teach transcription your words and tidy-up rules.</sub></td>
    <td width="50%"><img alt="Where your data goes: each provider, what is sent, when, and what they keep" src="docs/screenshots/data-light.png"><br><sub><b>Where your data goes:</b> each provider, what is sent, and what they keep.</sub></td>
  </tr>
</table>

<p align="center">
  <img alt="Home on a phone in dark mode" src="docs/screenshots/phone-home-dark.png" width="260"><br>
  <sub>Responsive on phones, in light and dark themes.</sub>
</p>

## 🔄 How it works

```mermaid
flowchart LR
    subgraph capture["Capture"]
        rec["Browser recorder"]
        imp["File import"]
        bot["Meeting bot"]
    end
    capture --> up[("Verified upload<br/>and job queue")]
    up --> stt["Transcription<br/>Whisper · OpenAI · AssemblyAI<br/>Deepgram · Google Chirp"]
    stt --> spk["Speakers and<br/>word clean-up"]
    spk --> ai["AI notes with evidence<br/>(Claude)"]
    ai --> use["Search · Action Center<br/>MindNote · Reports"]
    ai --> pub{"Publish?"}
    pub -- "published parts only" --> out["Share · Public summary link<br/>Export · Team Chat"]
```

Every step runs as a background job with honest progress. Meetings keep processing while you start the next one, and anything that needs your approval (for example, cost above your budget) waits for you instead of failing silently.

## 🔐 Privacy and trust

- **Consent first:** no audio is captured until you confirm consent, every time.
- **Your keys, your terms:** bring your own OpenAI, AssemblyAI, Deepgram, Google or Anthropic key. Keys are encrypted (AES-256-GCM) and never sent to the browser.
- **On-device by default:** the default engine transcribes in your browser, so nothing goes to a speech provider unless you choose a cloud engine.
- **Prompt-injection guard:** meeting content is treated as untrusted data. The AI has no tools that can send, share or delete anything, and its output is checked before you see it.
- **Published means published:** recipients never see drafts, your private thoughts, or your private contact names.
- **Verified redaction:** silenced audio and removed text are checked across every version and the search index. Copies you already exported are listed so you can deal with them.
- **Transparency:** the public *Where your data goes* page lists each provider's training and retention terms, with sources.
- **No biometrics by default:** voice recognition stays behind a release gate (RG-02) and is off.

## 🚀 Quick start

You need **Node.js 24 or newer**. The app uses the built-in `node:sqlite`, so there are no native database modules to install.

```bash
git clone https://github.com/AquarianNinja/NudgeNotes-AI.git
cd NudgeNotes-AI
npm install
npm run dev        # http://localhost:3002
```

1. Create an account at `/sign-up`.
2. Confirmation emails land in the built-in outbox at `/dev/outbox`. Setting up SMTP is optional.
3. Press **Record**. In-browser Whisper transcribes without any key.

Everything you create (the database, audio, generated keys) stays in `.data/`, which git ignores.

### Configuration (all optional)

Copy `.env.example` to `.env.local`. Anything you leave out shows an honest *not configured* state instead of fake output.

| Feature | What to set |
|---|---|
| AI notes, titles, MindNote, reports (Claude `claude-opus-5-5`) | `ANTHROPIC_API_KEY` for the Pro plan, or each user adds a key under **Settings → Your API keys** |
| Cloud transcription | OpenAI, AssemblyAI, Deepgram or Google Chirp keys (operator or your own). In-browser Whisper needs none. |
| Calendars, Google Docs, Meet/Teams/Zoom links | Google, Microsoft and Zoom OAuth client IDs |
| Meeting bot | `RECALL_API_KEY`, `RECALL_REGION`, and optionally `RECALL_WEBHOOK_SECRET` for push updates |
| Email delivery | `SMTP_*` (otherwise emails stay in the dev outbox) |
| Notion export | Each user adds a Notion integration token |
| Production secrets | `NUDGE_MASTER_KEY` (in development it is generated into `.data/`) |

### Scripts

| Command | What it does |
|---|---|
| `npm run dev` | Dev server on port 3002, with the background job worker and scheduler |
| `npm test` | Vitest unit, privacy and prompt-injection suites |
| `npm run e2e` | Playwright end-to-end and accessibility tests in Microsoft Edge |
| `npm run typecheck` / `npm run lint` | TypeScript and ESLint |
| `npm run build` | Production build |
| `npm run trace` | Regenerates `docs/traceability.md` from the requirements and code tags |
| `npm run open-questions` | Regenerates `docs/OPEN_QUESTIONS.md` |
| `node scripts/screenshots.mjs` | Regenerates the screenshots in this README (dev server must be running) |
| `node cli/nudge.mjs --help` | Command-line tool; needs a token from **Settings → Developer tools** |

## 🧱 Built with

| Layer | Technology |
|---|---|
| App | Next.js 16.4.6 (App Router, Turbopack), React 19.3, TypeScript (strict) |
| UI | Tailwind CSS v4 with design tokens, lucide icons, light and dark themes, checked against WCAG 2.2 AA with axe |
| Data | SQLite through Node's built-in `node:sqlite`, FTS5 full-text search, numbered migrations |
| AI | Claude Opus 5.5 through `@anthropic-ai/sdk`, with structured output checked by zod |
| Speech | Whisper in the browser (Transformers.js and ONNX Runtime Web), plus OpenAI, AssemblyAI, Deepgram and Google Cloud Speech (Chirp) |
| Media | ffmpeg for import, sectioning, enhancement and audio export; Tesseract.js for photo text |
| Delivery | Server-Sent Events for live updates, Web Push, an email outbox with optional SMTP |
| Quality | Vitest, Playwright and axe-core |

<details>
<summary><b>Project layout</b></summary>

```text
app/          pages, layouts and API routes (owner app, recipient viewer, public pages)
components/   UI components, one folder per feature
client/       browser-only code: audio capture, Whisper and speaker workers, offline storage
server/       config, database and migrations, job system, and 20 feature services (cs01 … cs20)
lib/          code shared by server and browser
tests/        unit, privacy, prompt-injection and end-to-end tests
docs/         conventions, traceability, open questions, file index
cli/          command-line tool
```

The full list of files is in [`docs/FILE_INDEX.md`](docs/FILE_INDEX.md), and the rules every module follows are in [`docs/CONVENTIONS.md`](docs/CONVENTIONS.md).

</details>

## 📊 Project status

This is the **first release (R1) of the web app**. It covers the owner web app, the read-only recipient viewer and public summary links.

| | |
|---|---|
| ✅ Requirements | 137 R1 items traced: 134 built (126 with tagged tests); 3 need native apps |
| 🧪 Tests | 635 unit tests in 56 files; in Edge, every app page passes an axe accessibility scan (WCAG 2.2 AA rules) in both themes, along with the recording flow and phone layout |
| 🧩 Not included | Native iPhone, iPad, Android, Watch and desktop apps (their server parts exist); NanoBots in Team Chat |
| 🔌 Providers | Adapters are tested against mocked APIs only; no live provider keys were used during development |
| 🚦 Release gates | RG-01 (prompt-injection resistance) and RG-02 (biometric sign-off) are still **blocked** |

**Known limitations:**
- Tones other than neutral, and grammar or terminology clean-up, need an on-device language model the web doesn't have yet.
- Live speaker labels during recording work with Deepgram only.
- Redaction confirms with your password; passkeys aren't supported yet.
- PDF export supports Latin characters only.
- "Nudge Notes" is a working name, and pricing values are placeholders.

Open product questions are collected in [`docs/OPEN_QUESTIONS.md`](docs/OPEN_QUESTIONS.md), and the full requirement mapping is in [`docs/traceability.md`](docs/traceability.md).

## 📄 License

No license has been chosen yet, so all rights are reserved by default. Open an issue if you'd like to use or contribute to the project.

## Developer Resources

Explore the engineering toolkit, specialist AI agents, UI/UX design systems, automated testing and cybersecurity integrations used to support intelligent application development.

[![Agentic Development Guide](https://img.shields.io/badge/Explore-Agentic_Development_Guide-6366F1?style=for-the-badge&logo=github&logoColor=white)](docs/Agentic-Development-Guide.md)

| Resource | Description |
| :--- | :--- |
| [Agentic Development Guide](docs/Agentic-Development-Guide.md) | 41 GitHub repositories, installation instructions, engineering workflows and security recommendations for Claude Code and Google Antigravity. |

## Developer Resources

Explore the engineering toolkit, specialist AI agents, premium UI/UX design systems, Apple Liquid Glass, backend integration, automated testing and cybersecurity integrations used to support intelligent application development.

[![Agentic Development Guide](https://img.shields.io/badge/Explore-Agentic_Development_Guide-6366F1?style=for-the-badge&logo=github&logoColor=white)](docs/Agentic-Development-Guide.md)

[![Advanced Developer Resources](https://img.shields.io/badge/Explore-Advanced_Developer_Resources-0D9488?style=for-the-badge&logo=github&logoColor=white)](docs/Advanced-Developer-Resources.md)

| Resource | Description |
| :--- | :--- |
| [Agentic Development Guide](docs/Agentic-Development-Guide.md) | 41 GitHub repositories, installation instructions, engineering workflows and security recommendations for Claude Code and Google Antigravity. |
| [Advanced Developer Resources](docs/Advanced-Developer-Resources.md) | Advanced research covering 28 assessed repositories, 55 specialist tools, 8 development phases, installation commands, compatibility assessments and 118 research references. |

### Advanced Developer Resources

| Engineering capability | Detailed guide |
| :--- | :--- |
| Agentic Orchestration | [Explore workflows and specialist agents](docs/Advanced-Developer-Resources.md#phase-1-orchestration) |
| Premium UI Design | [Explore frontend design tools](docs/Advanced-Developer-Resources.md#phase-2-ui-design-and-front-end) |
| UX and Accessibility | [Explore UX and accessibility tools](docs/Advanced-Developer-Resources.md#phase-3-ux-and-accessibility) |
| Apple Liquid Glass | [Explore native and web design resources](docs/Advanced-Developer-Resources.md#phase-4-liquid-glass-native-and-web) |
| Backend and Database | [Explore database and API integration](docs/Advanced-Developer-Resources.md#phase-5-backend-database-and-ui-wiring) |
| Automated Testing | [Explore testing and safe execution](docs/Advanced-Developer-Resources.md#phase-6-testing-and-elevated-access) |
| Defects and Debugging | [Explore code review and defect resolution](docs/Advanced-Developer-Resources.md#phase-7-defects-and-bugs) |
| Cybersecurity | [Explore security and vulnerability assessment](docs/Advanced-Developer-Resources.md#phase-8-security) |
| Installation Handbook | [Explore installation commands](docs/Advanced-Developer-Resources.md#install-handbook) |
