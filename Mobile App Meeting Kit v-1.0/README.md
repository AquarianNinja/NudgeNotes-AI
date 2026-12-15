# AI Meeting-Notes App: Build Kit

A step-by-step kit for building a **new AI meeting-notes mobile app** for **Android and iPhone**, with an Apple-style ("liquid glass") look on both. It is based on the speech-to-text research in `research/`.

An agent such as Google Antigravity runs **26 small prompts in 5 phases**. Every prompt:
1. explains **what it will do and how**;
2. waits for your `go`;
3. does the work and checks it;
4. writes a report;
5. waits for your `confirm` before the next prompt starts.

## What is inside

| Path | What it is |
|---|---|
| `prompts/draft-1/INDEX.md` | The 26 prompts, in order, with what each delivers and what it needs from you |
| `prompts/RUN-PROTOCOL.md` | The announce, `go`, work, report, `confirm` cycle, with templates |
| `prompts/TOOLKIT.md` | Which framework, skill or MCP server does which job: Superpowers, BAMA, ECC, Expo skills, testing tools, parallel "swarm" reviews |
| `.agents/rules/00-run-protocol.md` | The always-on rule Antigravity loads in every conversation |
| `.agents/workflows/next.md`, `status.md` | Slash workflows: `/next` runs the next prompt; `/status` shows progress |
| `.agents/skills/` | 25 official Expo agent skills (source and commit in `skills-lock.json`) |
| `project/` | Where the agents write status, decisions, reports and evidence. `STATUS.md` is the resume point |
| `research/` | The speech-to-text research. Open `research/Speech-to-Text-intelligence/report/index.html` |
| `RESEARCH-GUIDE.md` | How to use the research, step by step, with the key facts and where to find them |

## The 5 phases of Draft 1

| Phase | Prompts | What happens |
|---|---|---|
| 1 Planning | P1.1–P1.5 | Toolkit check, product brief, speech and AI choices from the research, architecture, plan and stories |
| 2 UI/UX | P2.1–P2.5 | Flows and screen map, design system, app shell, all screens on sample data, review and preview build |
| 3 Development | P3.1–P3.7 | Data and flows, microphone capture and a speech spike on real phones, native features, backend, integration, hosting, code push and CI/CD |
| 4 Testing | P4.1–P4.4 | Unit and component, integration and contract, end-to-end and device tests, the research's validation gates |
| 5 Defects and security | P5.1–P5.5 | Security audit, UI and workflow defect hunts (parallel agents), cloud dependencies and compliance, close-out and the Draft 2 prompts |

**Draft 1 is complete when P5.5 is confirmed.** P5.5 writes Draft 2 into `prompts/draft-2/`, and Draft 2 runs only when you say so. Each later draft improves on the one before.

## How to start (about 5 minutes)

1. Put this folder in your new GitHub repository and push it. The app code's repository is chosen later: the agent asks you at P2.3, before its first commit.
2. Open the folder in Antigravity. In **Settings > Customizations**, check that the rule, the workflows and the Expo skills are listed.
3. Start a new conversation and type `/next`, or say: "Run `prompts/draft-1/1-planning/P1.1-kickoff-and-toolkit.md`."
4. Reply `go` after the announcement. Reply `confirm P1.1` after the report. Repeat with `/next`, one conversation per prompt.

P1.1 is deliberately small. It checks your tools, proposes what to install, and reads none of the research.

## Optional frameworks

P1.1 asks you before it installs any of these:
- **Superpowers:** `agy plugin install https://github.com/obra/superpowers`
- **ECC:** `npx ecc-universal@2.2.3 install --profile minimal --target antigravity`
- **BAMA:** `npx skills@latest add daveebbelaar/bama`
- **MCP servers** (GitHub, Context7, Maestro or mobile-mcp, Semgrep and others): see `prompts/TOOLKIT.md`.

## Ground rules

- **Nothing happens without your approval** if it installs software, creates accounts, spends money, pushes code, publishes builds, or contacts anyone.
- **No false claims:** agents never claim a test, build or device run that did not happen. Evidence is saved in `project/evidence/`.
- **The research is evidence, not measurement.** Its Artificial Analysis data is internal use only: what users see comes from the no-AA variant.
- **Clean start:** this is a brand-new product, with no other product's code, design or feature list.
