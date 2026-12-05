<div align="center"><a name="advanced-developer-resources"></a>

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="assets/advanced-developer-resources/hero-dark.svg">
  <source media="(prefers-color-scheme: light)" srcset="assets/advanced-developer-resources/hero-light.svg">
  <img alt="Advanced Developer Resources: agentic app-development plugins for Claude Code and Google Antigravity. 28 repositories assessed, 8 build phases, 118 linked sources." src="assets/advanced-developer-resources/hero-light.svg" width="100%">
</picture>

### The plugin shortlist for every phase of an agentic build

<p>Repositories, plugins, skills and MCP servers for UI, UX, Apple-style Liquid Glass, backend and data, testing, defect hunting and security.<br>
Each one comes with a verdict, its install commands for Claude Code and Antigravity, and the sources behind it.</p>

![Claude Code: plugins · skills · MCP](https://img.shields.io/badge/Claude_Code-plugins_%C2%B7_skills_%C2%B7_MCP-172033?style=flat)
![Google Antigravity: plugins · skills · MCP](https://img.shields.io/badge/Google_Antigravity-plugins_%C2%B7_skills_%C2%B7_MCP-172033?style=flat)
![Repositories: 28](https://img.shields.io/badge/Repositories-28-3A6EA5?style=flat)
![Tools with install routes: 55](https://img.shields.io/badge/Tools_with_install_routes-55-3A6EA5?style=flat)
![Linked sources: 118](https://img.shields.io/badge/Linked_sources-118-0F6B50?style=flat)
![Install-command lines: 117](https://img.shields.io/badge/Install--command_lines-117-0F6B50?style=flat)
![Charts and diagrams: 22](https://img.shields.io/badge/Charts_and_diagrams-22-E8772E?style=flat)
![Star counts: approximate](https://img.shields.io/badge/Star_counts-approximate-96690A?style=flat)
![Links marked †: verify first](https://img.shields.io/badge/Links_marked_%E2%80%A0-verify_first-A81E15?style=flat)

[At a glance](#at-a-glance) · [Catalogue](#repository-catalogue) · [Phase guide](#phase-by-phase-guide) · [Starter stack](#minimal-starter-stack) · [Step-by-step guides](#step-by-step-guides) · [Sources](#sources-and-references)

<br>

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="assets/advanced-developer-resources/phases-dark.svg">
  <source media="(prefers-color-scheme: light)" srcset="assets/advanced-developer-resources/phases-light.svg">
  <img alt="Eight build phases at a glance: 1 Orchestration, keep Superpowers and ECC; 2 UI design, add frontend-design and Figma; 3 UX and accessibility, add a11y-agent-kit and Chrome DevTools MCP; 4 Liquid Glass, add an HIG skill, a web skill and Xcode MCP; 5 Backend, pick one database plugin plus Prisma or Drizzle; 6 Testing, add DevTools MCP, MobileBuildMCP and /sandbox; 7 Defects, add code-review and Trail of Bits reviewers; 8 Security, add /security-review, Claude Security and Semgrep." src="assets/advanced-developer-resources/phases-light.svg" width="100%">
</picture>

<sub>Jump to a phase: [1 Orchestration](#phase-1-orchestration) · [2 UI](#phase-2-ui-design-and-front-end) · [3 UX](#phase-3-ux-and-accessibility) · [4 Liquid Glass](#phase-4-liquid-glass-native-and-web) · [5 Backend](#phase-5-backend-database-and-ui-wiring) · [6 Testing](#phase-6-testing-and-elevated-access) · [7 Defects](#phase-7-defects-and-bugs) · [8 Security](#phase-8-security)</sub>

</div>

> [!NOTE]
> This guide turns a December 2026 research report into one navigable reference. Star counts are approximate and come from pages dated September to December 2026. Commands are transcribed from the cited sources and were **not executed** while writing this guide. A <sup>†</sup> marks a repository link built from its name rather than captured from a cited page: check those before relying on them.

---

## Table of contents

1. [At a glance](#at-a-glance)
2. [Key findings](#key-findings)
3. [How to read this guide](#how-to-read-this-guide)
4. [End-to-end lifecycle map](#end-to-end-lifecycle-map)
5. [Discovery and marketplaces](#discovery-and-marketplaces)
6. [Repository catalogue](#repository-catalogue)
   - [Part 1: discovery, workflow, UI and UX](#part-1-discovery-workflow-ui-and-ux)
   - [Part 2: Liquid Glass and backend](#part-2-liquid-glass-and-backend)
   - [Part 3: testing, review and security](#part-3-testing-review-and-security)
7. [Google Antigravity: how plugins load](#google-antigravity-how-plugins-load)
8. [Phase-by-phase guide](#phase-by-phase-guide)
   - [Phase 1: Orchestration](#phase-1-orchestration)
   - [Phase 2: UI design and front end](#phase-2-ui-design-and-front-end)
   - [Phase 3: UX and accessibility](#phase-3-ux-and-accessibility)
   - [Phase 4: Liquid Glass, native and web](#phase-4-liquid-glass-native-and-web)
   - [Phase 5: Backend, database and UI wiring](#phase-5-backend-database-and-ui-wiring)
   - [Phase 6: Testing and elevated access](#phase-6-testing-and-elevated-access)
   - [Phase 7: Defects and bugs](#phase-7-defects-and-bugs)
   - [Phase 8: Security](#phase-8-security)
9. [Minimal starter stack](#minimal-starter-stack)
10. [Antigravity setup in four moves](#antigravity-setup-in-four-moves)
11. [Vetting checklist](#vetting-checklist)
12. [Release and deprecation timeline](#release-and-deprecation-timeline)
13. [Step-by-step guides](#step-by-step-guides)
    - [Discovery and marketplaces](#guides-discovery-and-marketplaces) · [Phase 1](#guides-phase-1-orchestration) · [Phase 2](#guides-phase-2-ui-design-and-front-end) · [Phase 3](#guides-phase-3-ux-and-accessibility) · [Phase 4](#guides-phase-4-liquid-glass)
    - [Phase 5](#guides-phase-5-backend-and-database) · [Phase 6](#guides-phase-6-testing-and-elevated-access) · [Phase 7](#guides-phase-7-defects-and-bugs) · [Phase 8](#guides-phase-8-security)
14. [Caveats and open questions](#caveats-and-open-questions)
15. [Frequently asked questions](#frequently-asked-questions)
16. [Sources and references](#sources-and-references)

---

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="assets/advanced-developer-resources/chapter-01-dark.svg">
  <source media="(prefers-color-scheme: light)" srcset="assets/advanced-developer-resources/chapter-01-light.svg">
  <img alt="Chapter 01: At a glance. The verdict on one screen" src="assets/advanced-developer-resources/chapter-01-light.svg" width="100%">
</picture>

## At a glance

The baseline stack below already covers orchestration, test-driven loops, UI polish and basic Liquid Glass. The biggest gains now come from **vendor-official plugins**, not more workflow frameworks: Anthropic's frontend-design, code-review and Claude Security plugins, Figma, Chrome DevTools MCP, Supabase, Neon, Prisma, Firebase, MobileBuildMCP, Semgrep and Trail of Bits, plus one Apple HIG skill and one accessibility skill.

> [!TIP]
> **Add, don't duplicate.** Use the official marketplaces (`claude-plugins-official`, Trail of Bits) for security and review, vendor plugins for data and backend (Supabase, Neon, Prisma, Firebase, the Drizzle Kit skill), and Chrome DevTools MCP, Playwright MCP and MobileBuildMCP for testing. Skip Spec Kit, BMAD, GSD and Compound Engineering unless you drop Superpowers: they overlap heavily with it and with ECC.

> [!NOTE]
> **Antigravity works, by a different path.** Antigravity plugins bundle skills, MCP servers, agents, rules and hooks (`agy plugin install <git-url>`, or the Marketplace). Workspace skills go in `.agents/skills/`, global skills in `~/.gemini/config/skills/`, MCP config in `.agents/mcp_config.json` or `~/.gemini/config/mcp_config.json`. Legacy Workflows stopped working on 19 October 2026. Claude-only plugins port as plain SKILL.md folders; their hooks, slash commands and `.mcp.json` do not carry over.

> [!CAUTION]
> **Never grant sudo to the agent.** Claude Code refuses `--dangerously-skip-permissions` as root. Run unattended or privileged installs inside a dev container, VM or Docker sandbox with egress limits and no host secrets mounted. Use `/sandbox` auto-allow for everyday work, and remember that MCP servers bundled in plugins run outside the Bash sandbox with your full user permissions.

#### Baseline this guide builds on

| Already installed | Where it matters in this guide |
|:--|:--|
| [**everything-claude-code**](https://github.com/affaan-m/everything-claude-code)<sup>†</sup> (ECC) | Spec, plan, implement and verify loops; its `liquid-glass-design`, `security-review`, `e2e-testing` and `browser-qa` skills overlap phases 4, 6 and 8 |
| [**obra/superpowers**](https://github.com/obra/superpowers)<sup>†</sup> | Brainstorm, plan, TDD, subagent execution and review; systematic debugging and verification-before-completion |
| [**conorluddy/ios-simulator-skill**](https://github.com/conorluddy/ios-simulator-skill)<sup>†</sup> | iOS simulator automation; overlaps MobileBuildMCP only for simulator tapping |
| **andrej-karpathy-skills** | Kept as part of the orchestration baseline |
| **"interfaces" UI-polish plugin** | Overlaps impeccable: keep one of the two |

#### The catalogue in two charts

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="assets/advanced-developer-resources/catalogue-charts-dark.svg">
  <source media="(prefers-color-scheme: light)" srcset="assets/advanced-developer-resources/catalogue-charts-light.svg">
  <img alt="Fit of the 28 repositories: add 10, optional or pick one 11, reference 4, skip 2, keep 1. Route to Antigravity: ports as skills 12, ports as an MCP server 7, Claude Code only 5, native Antigravity plugin 2, not applicable 2." src="assets/advanced-developer-resources/catalogue-charts-light.svg" width="100%">
</picture>

<div align="right"><sub><a href="#table-of-contents">Back to contents ↑</a></sub></div>

---

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="assets/advanced-developer-resources/chapter-02-dark.svg">
  <source media="(prefers-color-scheme: light)" srcset="assets/advanced-developer-resources/chapter-02-light.svg">
  <img alt="Chapter 02: Key findings. Five findings behind every recommendation" src="assets/advanced-developer-resources/chapter-02-light.svg" width="100%">
</picture>

## Key findings

| # | Finding | What the research found | Action |
|:-:|:--|:--|:--|
| 1 | **Discovery has consolidated** | [`anthropics/claude-plugins-official`](https://github.com/anthropics/claude-plugins-official)<sup>†</sup> is Anthropic's curated marketplace and is added automatically when Claude Code starts. The older `claude-code-plugins` marketplace in `anthropics/claude-code` is deprecated. A security-scanned community tier lives at `anthropics/claude-plugins-community` (`@claude-community`). | ![Start here](https://img.shields.io/badge/Start_here-0F6B50?style=flat-square) |
| 2 | **Vendors ship their own plugins** | Figma, Supabase, Prisma, Neon, Semgrep and Chrome DevTools each publish an official plugin that bundles their MCP server with skills. Use these instead of community wrappers. | ![Prefer official](https://img.shields.io/badge/Prefer_official-0F6B50?style=flat-square) |
| 3 | **Popular recommendations are stale** | `semgrep/mcp` was archived on 28 Oct 2025; updates now ship as the `semgrep mcp` subcommand of the Semgrep CLI. XcodeBuildMCP became MobileBuildMCP in v2.7.1 (23 Sep 2026). `gsd-build/get-shit-done` was archived on 26 Jun 2026, with work moved to `open-gsd/gsd-core` according to third-party sources. Antigravity Workflows are retired. | ![Check liveness](https://img.shields.io/badge/Check_liveness-96690A?style=flat-square) |
| 4 | **The gaps are depth, not coverage** | ECC already has `liquid-glass-design` and `security-review`, and its skill is not the same as Anthropic's native `/security-review` command. The useful additions are a full HIG reference skill, a cross-platform and web Liquid Glass skill, and Trail of Bits' audit methodology. | ![Add depth](https://img.shields.io/badge/Add_depth-0F6B50?style=flat-square) |
| 5 | **Star counts disagree** | Third-party listings disagree a lot: impeccable is quoted anywhere from ~61k to ~110k stars. Treat every star figure as approximate, note its date and check the live repo. | ![Approximate](https://img.shields.io/badge/Approximate-96690A?style=flat-square) |

See the [release and deprecation timeline](#release-and-deprecation-timeline) for the dated changes behind finding 3.

<div align="right"><sub><a href="#table-of-contents">Back to contents ↑</a></sub></div>

---

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="assets/advanced-developer-resources/chapter-03-dark.svg">
  <source media="(prefers-color-scheme: light)" srcset="assets/advanced-developer-resources/chapter-03-light.svg">
  <img alt="Chapter 03: How to read this guide. Markers, routes and code-block labels" src="assets/advanced-developer-resources/chapter-03-light.svg" width="100%">
</picture>

## How to read this guide

<table>
<tr><td valign="top">

| Fit marker | Meaning |
|:-:|:--|
| 🟩 | Add: recommended addition |
| 🟦 | Keep: installed or built in |
| 🟨 | Optional: specific cases, or pick one |
| 🟥 | Skip: overlap, or archived |
| ⬜ | Info: reference, low priority |

</td><td valign="top">

| Antigravity route | Meaning |
|:-:|:--|
| 🟢 | Native Antigravity plugin |
| 🔵 | Ports as skills or an MCP server |
| ⚪ | Claude Code only, or n/a |
| <sup>†</sup> | Link built from the repo name |

</td></tr>
</table>

| Code block label | Where it runs |
|:--|:--|
| **In a Claude Code session** | Slash commands typed at the Claude Code prompt |
| **Terminal** | A shell on your machine: `claude`, `npx`, `npm`, `git`, `semgrep`, `docker` |
| **Terminal (Antigravity)** | A shell with the Antigravity CLI (`agy`) or the `npx skills` installer |
| **GitHub Actions step (fragment)** | One step to place inside your own workflow file |

Step guides number their steps the same way every time: ① Vet, ② Install, ③ Configure, ④ Verify, ⑤ Antigravity.

> [!IMPORTANT]
> Text in angle brackets is a placeholder. Replace `<name>`, `<git-url>`, `<repo>`, `<skill>`, `<owner/repo>`, `<ref>` and `<dir>` with your own values. No real credentials appear in this guide.

<div align="right"><sub><a href="#table-of-contents">Back to contents ↑</a></sub></div>

---

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="assets/advanced-developer-resources/chapter-04-dark.svg">
  <source media="(prefers-color-scheme: light)" srcset="assets/advanced-developer-resources/chapter-04-light.svg">
  <img alt="Chapter 04: End-to-end lifecycle map. Eight phases from orchestration to security" src="assets/advanced-developer-resources/chapter-04-light.svg" width="100%">
</picture>

## End-to-end lifecycle map

The brief behind this research was a multi-phase agentic build: UI, UX, backend and data, wiring the UI to it, an Apple-style Liquid Glass finish, automated tests that may need privileged installs, defect hunting and a security pass. Each node names what to add or keep; select a phase below the diagram for its full guide.

```mermaid
flowchart TB
    subgraph BUILD["Build"]
        direction LR
        P1["1 · Orchestration<br/>keep Superpowers and ECC"]:::keep --> P2["2 · UI design<br/>add frontend-design and Figma"]:::add
        P2 --> P3["3 · UX and accessibility<br/>add a11y-agent-kit and DevTools MCP"]:::add
        P3 --> P4["4 · Liquid Glass<br/>add HIG skill, web skill, Xcode MCP"]:::add
    end
    subgraph HARDEN["Verify and harden"]
        direction LR
        P5["5 · Backend and wiring<br/>one database plugin, one ORM skill"]:::optional --> P6["6 · Testing and access<br/>DevTools MCP, MobileBuildMCP, sandbox"]:::add
        P6 --> P7["7 · Defects<br/>code-review and Trail of Bits reviewers"]:::add
        P7 --> P8["8 · Security<br/>/security-review, Claude Security, Semgrep"]:::navy
    end
    P4 --> P5
    P8 -. "next iteration" .-> P1
    classDef add fill:#0F6B50,stroke:#0B4F3B,color:#FFFFFF
    classDef keep fill:#3A6EA5,stroke:#2B5280,color:#FFFFFF
    classDef optional fill:#96690A,stroke:#6F4E07,color:#FFFFFF
    classDef skip fill:#A81E15,stroke:#7E160F,color:#FFFFFF
    classDef navy fill:#172033,stroke:#0D1422,color:#FFFFFF
    classDef accent fill:#E8772E,stroke:#B25709,color:#172033
```

[Phase 1](#phase-1-orchestration) · [Phase 2](#phase-2-ui-design-and-front-end) · [Phase 3](#phase-3-ux-and-accessibility) · [Phase 4](#phase-4-liquid-glass-native-and-web) · [Phase 5](#phase-5-backend-database-and-ui-wiring) · [Phase 6](#phase-6-testing-and-elevated-access) · [Phase 7](#phase-7-defects-and-bugs) · [Phase 8](#phase-8-security)

<div align="right"><sub><a href="#table-of-contents">Back to contents ↑</a></sub></div>

---

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="assets/advanced-developer-resources/chapter-05-dark.svg">
  <source media="(prefers-color-scheme: light)" srcset="assets/advanced-developer-resources/chapter-05-light.svg">
  <img alt="Chapter 05: Discovery and marketplaces. Curated marketplaces and directories" src="assets/advanced-developer-resources/chapter-05-light.svg" width="100%">
</picture>

## Discovery and marketplaces

Start from curated sources, then add vendor plugins. Everything below is a place to find plugins rather than a single tool.

| Marketplace or directory | Maintainer | What it offers | Signals | How to add |
|:--|:--|:--|:--|:--|
| [**anthropics/claude-plugins-official**](https://github.com/anthropics/claude-plugins-official)<sup>†</sup> | Anthropic, curated | frontend-design, code-review, security-guidance, claude-security, figma, semgrep, supabase, prisma, neon | ~32k stars · licence per plugin | Added automatically; `/plugin install <name>@claude-plugins-official` |
| [**anthropics/skills**](https://github.com/anthropics/skills) | Anthropic | Agent Skills library including frontend-design; folders port to Antigravity | ~204k stars · no repo-wide licence, many skills Apache-2.0 | `npx skills add anthropics/skills --skill frontend-design` |
| [**anthropics/knowledge-work-plugins**](https://github.com/anthropics/knowledge-work-plugins) | Anthropic | Plugins for Claude Cowork; mostly non-coding knowledge work | 37.6k stars · Apache-2.0 | `/plugin marketplace add anthropics/knowledge-work-plugins` |
| [**trailofbits/skills**](https://github.com/trailofbits/skills) | Trail of Bits, security firm | ~47 plugins for security research, audits and devcontainers; some dual-use | Openly licensed (check LICENSE) | `/plugin marketplace add trailofbits/skills` |
| [**trailofbits/skills-curated**](https://github.com/trailofbits/skills-curated) | Trail of Bits | Staff-reviewed third-party skills | Mixed licences | `/plugin marketplace add trailofbits/skills-curated` |
| [**anthropics/claude-plugins-community**](https://github.com/anthropics/claude-plugins-community)<sup>†</sup> | Anthropic | Security-scanned community tier | - | `<name>@claude-community` |
| [**rdmgator12/awesome-claude-plugins**](https://github.com/rdmgator12/awesome-claude-plugins) | Community | Directory of the official plugin catalogue | - | Browse |
| [**shanraisshan/claude-code-best-practice**](https://github.com/shanraisshan/claude-code-best-practice) | Community | Claude Code practices collection | - | Browse |
| [**rmyndharis/antigravity-skills**](https://github.com/rmyndharis/antigravity-skills) | Community | Curated Agent Skills for Antigravity | - | Browse |

> [!TIP]
> In Antigravity, install from <kbd>Settings</kbd> › <kbd>Customizations</kbd> › <kbd>Marketplace</kbd>, or from the CLI with `agy plugin install <git-url>`. See [how Antigravity loads plugins](#google-antigravity-how-plugins-load).

<div align="right"><sub><a href="#table-of-contents">Back to contents ↑</a></sub></div>

---

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="assets/advanced-developer-resources/chapter-06-dark.svg">
  <source media="(prefers-color-scheme: light)" srcset="assets/advanced-developer-resources/chapter-06-light.svg">
  <img alt="Chapter 06: Repository catalogue. 28 repositories, their fit and Antigravity route" src="assets/advanced-developer-resources/chapter-06-light.svg" width="100%">
</picture>

## Repository catalogue

All 28 rows of the research summary table, split into three related tables. Every row links to its step-by-step guide.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="assets/advanced-developer-resources/stars-dark.svg">
  <source media="(prefers-color-scheme: light)" srcset="assets/advanced-developer-resources/stars-light.svg">
  <img alt="Community traction, approximate GitHub stars on a log scale: anthropics/skills ~204k; github/spec-kit ~152k; pbakaus/impeccable ~61k to 110k; ChromeDevTools/chrome-devtools-mcp 60.5k; bmad-code-org/BMAD-METHOD 55,842; microsoft/playwright-mcp ~40k; anthropics/knowledge-work-plugins 37.6k; anthropics/claude-plugins-official ~32k; EveryInc/compound-engineering-plugin 26.3k; mobile-next/mobile-mcp 9,893; rdev/liquid-glass-react 6.9k; getsentry/MobileBuildMCP 6,498; anthropics/claude-code-security-review ~4.3k; supabase/agent-skills ~2.9k; semgrep/mcp archived ~683." src="assets/advanced-developer-resources/stars-light.svg" width="100%">
</picture>

### Part 1: discovery, workflow, UI and UX

| # | Repository | Phase | What it covers | Antigravity route | Stars | Licence | Fit | Guide |
|:-:|:--|:--|:--|:--|:--|:--|:--|:-:|
| 1 | [**anthropics/claude-plugins-official**](https://github.com/anthropics/claude-plugins-official)<sup>†</sup> | Discovery, all phases | Curated marketplace, auto-added at start-up | ⚪ Not an Antigravity marketplace | ~32k | Per plugin | 🟩 Start here | [Steps](#guides-discovery-and-marketplaces) |
| 2 | [**anthropics/skills**](https://github.com/anthropics/skills) | Discovery, UI | Official skill library, incl. frontend-design | 🔵 SKILL.md folders port | ~204k | Per skill, many Apache-2.0 | ⬜ Portable source | [Steps](#guides-discovery-and-marketplaces) |
| 3 | [**anthropics/knowledge-work-plugins**](https://github.com/anthropics/knowledge-work-plugins) | Discovery (business, Cowork) | Knowledge-work plugins for Cowork | ⚪ Claude Code and Cowork only | 37.6k | Apache-2.0 | ⬜ Low priority | [Steps](#guides-discovery-and-marketplaces) |
| 4 | [**github/spec-kit**](https://github.com/github/spec-kit)<sup>†</sup> | Orchestration | Spec, plan, tasks, implement CLI | 🔵 Agent-neutral CLI | ~152k | MIT | 🟨 Optional | [Steps](#guides-phase-1-orchestration) |
| 5 | [**bmad-code-org/BMAD-METHOD**](https://github.com/bmad-code-org/BMAD-METHOD)<sup>†</sup> | Orchestration | Role-based agile multi-agent method | 🔵 Multi-agent installer | 55,842 | MIT | 🟥 Skip: overlap | [Steps](#guides-phase-1-orchestration) |
| 6 | [**EveryInc/compound-engineering-plugin**](https://github.com/everyinc/compound-engineering-plugin) | Orchestration | Plan, work, review, compound loop | ⚪ Claude Code, Codex, Cursor | 26.3k | Check | 🟥 Skip: overlap | [Steps](#guides-phase-1-orchestration) |
| 7 | [**Figma plugin (figma/mcp-server-guide)**](https://github.com/figma/mcp-server-guide/) | UI: design to code | Figma MCP plus implementation skills | 🔵 Remote MCP via serverUrl | - | Vendor | 🟩 Add | [Steps](#guides-phase-2-ui-design-and-front-end) |
| 8 | [**pbakaus/impeccable**](https://github.com/pbakaus/impeccable) | UI quality, UX critique | ~23 design commands plus a UI-file hook | 🔵 Lists Antigravity support | ~61k-110k (conflicting) | Apache-2.0 | 🟨 Pick one vs 'interfaces' | [Steps](#guides-phase-2-ui-design-and-front-end) |
| 9 | [**nextlevelbuilder/ui-ux-pro-max-skill**](https://github.com/nextlevelbuilder/ui-ux-pro-max-skill)<sup>†</sup> | UI: design-system selection | Searchable styles, palettes, font pairs | 🔵 Skill folder ports | Conflicting | Check | 🟨 Optional | [Steps](#guides-phase-2-ui-design-and-front-end) |
| 10 | [**mfairchild365/a11y-agent-kit**](https://github.com/mfairchild365/a11y-agent-kit) | UX and WCAG | Accessible-UI skill, read-only reviewer | 🔵 Via npx skills | Small | Check | 🟩 Add | [Steps](#guides-phase-3-ux-and-accessibility) |

### Part 2: Liquid Glass and backend

| # | Repository | Phase | What it covers | Antigravity route | Stars | Licence | Fit | Guide |
|:-:|:--|:--|:--|:--|:--|:--|:--|:-:|
| 11 | [**roshanjm/apple-hig-skill**](https://github.com/roshanjm/apple-hig-skill) | Liquid Glass: HIG guidance | All 173 HIG pages, Liquid Glass era | 🔵 Skill folder ports | Small | Check (HIG text (c) Apple) | 🟩 Add | [Steps](#guides-phase-4-liquid-glass) |
| 12 | [**dpearson2699/swift-ios-skills**](https://github.com/dpearson2699/swift-ios-skills) | Liquid Glass: native SwiftUI | 86 skills for iOS 26+ and Swift 6.3 | 🔵 Agent Skills standard | - | Check | 🟨 Optional depth | [Steps](#guides-phase-4-liquid-glass) |
| 13 | [**xenitV1/liquid-glass-skill**](https://github.com/xenitv1/liquid-glass-skill) | Liquid Glass: web and more | Web tokens, rim refraction, rim light | 🔵 Plain skill, portable | Small | Check | 🟩 Add (web) | [Steps](#guides-phase-4-liquid-glass) |
| 14 | [**rdev/liquid-glass-react**](https://github.com/rdev/liquid-glass-react) | Liquid Glass: web library | React component, not a plugin | ⚪ npm library (n/a) | 6.9k | MIT | ⬜ Library | [Steps](#guides-phase-4-liquid-glass) |
| 15 | [**Supabase (agent-skills + supabase-plugin)**](https://github.com/supabase/agent-skills) | Backend: Postgres, auth, RLS | Supabase MCP plus Postgres skills | 🔵 Plugin lists Antigravity | ~2.9k (agent-skills) | Check | 🟨 Pick one database | [Steps](#guides-phase-5-backend-and-database) |
| 16 | [**Prisma (CLI MCP + plugin)**](https://claude.com/plugins/prisma) | Backend: ORM, migrations | MCP built into the Prisma CLI, plus skills | 🔵 MCP portable | - | Check | 🟨 Pick one ORM | [Steps](#guides-phase-5-backend-and-database) |
| 17 | [**neondatabase/agent-skills**](https://github.com/neondatabase/agent-skills) | Backend: serverless Postgres | 7 skills plus MCP, database branching | 🟢 Native Antigravity plugin | - | Check | 🟨 Pick one database | [Steps](#guides-phase-5-backend-and-database) |
| 18 | [**firebase/agent-skills**](https://github.com/firebase/agent-skills) | Backend: Firebase | Backend, auth and hosting skills | 🟢 Official Antigravity plugin | - | Apache-2.0 (2nd source) | 🟨 Pick one database | [Steps](#guides-phase-5-backend-and-database) |
| 19 | [**Drizzle Kit skill (drizzle-team)**](https://orm.drizzle.team/docs/drizzle-kit-skills) | Backend: Drizzle ORM | Official skill inside Drizzle Kit 1.0 RC | 🔵 Installer asks which agent | n/a | Apache-2.0 (project) | 🟨 Pick one ORM | [Steps](#guides-phase-5-backend-and-database) |

### Part 3: testing, review and security

| # | Repository | Phase | What it covers | Antigravity route | Stars | Licence | Fit | Guide |
|:-:|:--|:--|:--|:--|:--|:--|:--|:-:|
| 20 | [**ChromeDevTools/chrome-devtools-mcp**](https://github.com/ChromeDevTools/chrome-devtools-mcp/) | Testing: browser QA, perf, a11y | DevTools MCP plus debugging skills | 🔵 MCP via mcp_config.json | 60.5k | Apache-2.0 | 🟩 Add | [Steps](#guides-phase-6-testing-and-elevated-access) |
| 21 | [**microsoft/playwright-mcp**](https://github.com/microsoft/playwright-mcp)<sup>†</sup> | Testing: E2E, cross-browser | Chromium, Firefox and WebKit automation | 🔵 MCP (both tools) | ~40k | Microsoft OSS | 🟨 Optional | [Steps](#guides-phase-6-testing-and-elevated-access) |
| 22 | [**getsentry/MobileBuildMCP**](https://github.com/getsentry/MobileBuildMCP)<sup>†</sup> | Testing: iOS build, test, debug | Builds, tests, simulator UI, LLDB | 🔵 MCP (both tools) | 6,498 | MIT | 🟩 Add | [Steps](#guides-phase-6-testing-and-elevated-access) |
| 23 | [**mobile-next/mobile-mcp**](https://github.com/mobile-next/mobile-mcp)<sup>†</sup> | Testing: iOS and Android devices | Simulators, emulators, real devices | 🔵 MCP (both tools) | 9,893 | Apache-2.0 | 🟨 Add if Android | [Steps](#guides-phase-6-testing-and-elevated-access) |
| 24 | [**trailofbits/skills**](https://github.com/trailofbits/skills) | Security, review, devcontainers | ~47 audit, review and devcontainer plugins | 🔵 Skills port | ~47 plugins | Open (check LICENSE) | 🟩 Add selected skills | [Steps](#guides-discovery-and-marketplaces) |
| 25 | [**trailofbits/skills-curated**](https://github.com/trailofbits/skills-curated) | Security, misc | Staff-reviewed third-party skills | ⚪ Claude Code | - | Mixed | ⬜ Browse | [Steps](#guides-discovery-and-marketplaces) |
| 26 | [**Claude Security plugin**](https://github.com/anthropics/claude-plugins-official/tree/main/plugins/claude-security)<sup>†</sup> | Security: scan and triage | Multi-agent vulnerability scanning | ⚪ Claude Code + GitHub Action | n/a | Anthropic | 🟩 Add (verify name) | [Steps](#guides-phase-8-security) |
| 27 | [**anthropics/claude-code-security-review**](https://github.com/anthropics/claude-code-security-review) | Security CI | The GitHub Action behind /security-review | ⚪ GitHub Action (n/a) | ~4.3k | MIT | 🟦 Built in (trusted PRs) | [Steps](#guides-phase-8-security) |
| 28 | [**Semgrep plugin (semgrep mcp)**](https://docs.semgrep.dev/semgrep-appsec-platform/mcp) | Security: SAST, secrets, supply chain | MCP, hooks and skills via the CLI | 🔵 MCP portable (semgrep mcp) | ~683 (archived repo) | LGPL-2.1 | 🟩 Add | [Steps](#guides-phase-8-security) |

> [!NOTE]
> Stars are approximate. Licences marked "Check" could not be confirmed from the repository's LICENSE file during the research.

<div align="right"><sub><a href="#table-of-contents">Back to contents ↑</a></sub></div>

---

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="assets/advanced-developer-resources/chapter-07-dark.svg">
  <source media="(prefers-color-scheme: light)" srcset="assets/advanced-developer-resources/chapter-07-light.svg">
  <img alt="Chapter 07: Google Antigravity. How plugins load and what ports" src="assets/advanced-developer-resources/chapter-07-light.svg" width="100%">
</picture>

## Google Antigravity: how plugins load

Verified against Google's Antigravity documentation during the research. An Antigravity plugin packages skills, MCP servers, custom agents and subagents, rules and lifecycle hooks into one versioned unit, installed from the Antigravity Marketplace, a GitHub repo or a local directory.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="assets/advanced-developer-resources/anatomy-dark.svg">
  <source media="(prefers-color-scheme: light)" srcset="assets/advanced-developer-resources/anatomy-light.svg">
  <img alt="Antigravity plugin anatomy: my-plugin/ holds plugin.json (required manifest), mcp_config.json, hooks.json, skills/name/SKILL.md, agents/ and rules/. Install routes: agy plugin install git-url or /plugin; Settings, Customizations, Marketplace; global plugins in ~/.gemini/config/plugins/name. Workflows stopped on 19 Oct 2026." src="assets/advanced-developer-resources/anatomy-light.svg" width="100%">
</picture>

| Install route | How |
|:--|:--|
| Command line | `agy plugin install <git-url>`, or `/plugin` inside the CLI |
| App or IDE | <kbd>Settings</kbd> › <kbd>Customizations</kbd> › <kbd>Marketplace</kbd> |
| Where global plugins live | `~/.gemini/config/plugins/<name>` and `~/.gemini/antigravity-cli/plugins/` |

| Component | Where it lives | Notes |
|:--|:--|:--|
| Skills | `.agents/skills/<skill>/SKILL.md` in the workspace; `~/.gemini/config/skills/` globally | Legacy `.agent/skills/` is still read. Agent Skills arrived in v1.14.2 (13 Jan 2026). `npx skills add <owner/repo> -a antigravity` installs to the right place |
| MCP servers | `.agents/mcp_config.json` (workspace) or `~/.gemini/config/mcp_config.json` (global), or the MCP Store | Remote servers use the key `serverUrl`, not `url` |
| Rules | `AGENTS.md`, `GEMINI.md`, `.agents/rules/*.md`; global `~/.gemini/GEMINI.md` | `AGENTS.md` is read by both tools |
| Workflows | `.agents/workflows/` | Stopped working on 19 Oct 2026; Google provides a "workflows to skills" migration guide |
| Claude-format repos | - | Antigravity ignores `.mcp.json` and `mcp.json`; it reads `mcp_config.json`, and `.antigravity-plugin/plugin.json` in multi-provider repos |

### What ports from a Claude Code plugin

```mermaid
flowchart LR
    CC["Claude Code plugin"]:::navy --> SKF["SKILL.md folders"]:::add
    CC --> SC["Slash commands"]:::skip
    CC --> HKS["Claude Code hooks"]:::skip
    CC --> MJ[".mcp.json"]:::skip
    SKF --> AGS["Antigravity<br/>.agents/skills/"]:::accent
    MJ -. "re-enter by hand" .-> MCF["mcp_config.json<br/>command and args, or serverUrl"]:::keep
    MCF --> AGS
    classDef add fill:#0F6B50,stroke:#0B4F3B,color:#FFFFFF
    classDef keep fill:#3A6EA5,stroke:#2B5280,color:#FFFFFF
    classDef optional fill:#96690A,stroke:#6F4E07,color:#FFFFFF
    classDef skip fill:#A81E15,stroke:#7E160F,color:#FFFFFF
    classDef navy fill:#172033,stroke:#0D1422,color:#FFFFFF
    classDef accent fill:#E8772E,stroke:#B25709,color:#172033
```

<sub><b>Terminal (Antigravity)</b></sub>

```bash
# Porting recipe for a Claude-only skill repository
git clone <repo>
cp -R <repo>/skills/<skill> .agents/skills/
# then restart the agent session
```

For MCP servers, copy the `command` and `args` (stdio servers) or the URL, entered as `serverUrl`, into `mcp_config.json`.

> [!WARNING]
> A Claude Code plugin is **not** automatically an Antigravity plugin. Only its SKILL.md folders are portable; its slash commands, Claude hooks and `.mcp.json` are not. Neon and Firebase are the exceptions in this guide: they ship native Antigravity plugins.

> [!TIP]
> Antigravity already ships orchestration: `/plan`, `/grill-me`, `/goal`, `/swarm`, `/teamwork` and custom subagents. That is another reason not to import a heavy orchestration framework there.

<div align="right"><sub><a href="#table-of-contents">Back to contents ↑</a></sub></div>

---

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="assets/advanced-developer-resources/chapter-08-dark.svg">
  <source media="(prefers-color-scheme: light)" srcset="assets/advanced-developer-resources/chapter-08-light.svg">
  <img alt="Chapter 08: Phase-by-phase guide. Verdicts, tools and caveats per phase" src="assets/advanced-developer-resources/chapter-08-light.svg" width="100%">
</picture>

## Phase-by-phase guide

| Phase | Verdict | Guide |
|:--|:--|:--|
| 1 · Orchestration | ![Add nothing](https://img.shields.io/badge/Add_nothing-3A6EA5?style=flat-square) | [Open](#phase-1-orchestration) |
| 2 · UI design and front end | ![frontend-design + Figma](https://img.shields.io/badge/frontend--design_%2B_Figma-0F6B50?style=flat-square) | [Open](#phase-2-ui-design-and-front-end) |
| 3 · UX and accessibility | ![a11y-agent-kit + DevTools MCP](https://img.shields.io/badge/a11y--agent--kit_%2B_DevTools_MCP-0F6B50?style=flat-square) | [Open](#phase-3-ux-and-accessibility) |
| 4 · Liquid Glass | ![HIG depth + web skill + Xcode MCP](https://img.shields.io/badge/HIG_depth_%2B_web_skill_%2B_Xcode_MCP-0F6B50?style=flat-square) | [Open](#phase-4-liquid-glass-native-and-web) |
| 5 · Backend and wiring | ![One database + one ORM](https://img.shields.io/badge/One_database_%2B_one_ORM-96690A?style=flat-square) | [Open](#phase-5-backend-database-and-ui-wiring) |
| 6 · Testing and access | ![One browser MCP + mobile](https://img.shields.io/badge/One_browser_MCP_%2B_mobile-0F6B50?style=flat-square) | [Open](#phase-6-testing-and-elevated-access) |
| 7 · Defects | ![Specialist reviewers](https://img.shields.io/badge/Specialist_reviewers-0F6B50?style=flat-square) | [Open](#phase-7-defects-and-bugs) |
| 8 · Security | ![Layered review](https://img.shields.io/badge/Layered_review-0F6B50?style=flat-square) | [Open](#phase-8-security) |

### Phase 1: Orchestration

> [!TIP]
> **Verdict: add nothing.** Superpowers (brainstorm, plan, TDD, subagent execution, review) and ECC already run spec, plan, implement and verify loops with phase gates. Another framework mostly adds competing triggers and context bloat. If you want spec artifacts Antigravity can also read, choose Spec Kit and disable the overlapping Superpowers planning skills.

| Framework | Status and size | What it does | Fit |
|:--|:--|:--|:--|
| [**github/spec-kit**](https://github.com/github/spec-kit)<sup>†</sup> | MIT · ~152k stars (27 Nov 2026) | `/speckit.constitution` → `specify` → `plan` → `tasks` → `implement`; agent-neutral spec artifacts that live in the repo | 🟨 Optional |
| [**bmad-code-org/BMAD-METHOD**](https://github.com/bmad-code-org/BMAD-METHOD)<sup>†</sup> | MIT · 55,842 stars · stable v6.12.4 (14 Oct 2026), V7 in alpha | Role-based agents; reviewers call it ceremony-heavy | 🟥 Skip |
| [**EveryInc/compound-engineering-plugin**](https://github.com/everyinc/compound-engineering-plugin) | 26.3k stars · v3.40.0 (30 Nov 2026) | Plan, work, review, compound; actively maintained | 🟥 Skip |
| [**gsd-build/get-shit-done**](https://github.com/gsd-build/get-shit-done)<sup>†</sup> | Archived 26 Jun 2026 · 64,696 stars | Work moved to [**open-gsd/gsd-core**](https://github.com/open-gsd/gsd-core)<sup>†</sup> (~10.4k stars, `npx @opengsd/gsd-core@latest`) | 🟥 Skip |

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="assets/advanced-developer-resources/bmad-dark.svg">
  <source media="(prefers-color-scheme: light)" srcset="assets/advanced-developer-resources/bmad-light.svg">
  <img alt="BMAD token split, median per ticket across 50 production Python tickets: spec phase 227,212 tokens (43.9%), build phase 290,429 tokens (56.1%); 41 of 50 tickets still merged." src="assets/advanced-developer-resources/bmad-light.svg" width="100%">
</picture>

In Uvik Software's SDD Benchmark 2026, spec creation consumed **43.9%** of BMAD's tokens, yet BMAD still merged 41 of 50 tickets. The GSD archive date and star counts come from skillstested.com, aftergradient.com and SDD Observatory, which the research cited by name.

### Phase 2: UI design and front end

> [!TIP]
> **Verdict:** add frontend-design and Figma; keep impeccable **or** your "interfaces" plugin, never both.

| Tool | Source | What it does | Risk or caveat | Fit |
|:--|:--|:--|:--|:--|
| **frontend-design** | [anthropics/skills](https://github.com/anthropics/skills) · official | The baseline "taste" skill for front-end work | Low risk | 🟩 Add |
| **Figma plugin** | [figma/mcp-server-guide](https://github.com/figma/mcp-server-guide/) · vendor | Figma MCP plus skills for implementing designs, Code Connect and design-system rules | OAuth access to your Figma account; the bundled MCP runs outside the sandbox | 🟩 Add |
| **impeccable** | [pbakaus/impeccable](https://github.com/pbakaus/impeccable) · Apache-2.0 | ~23 commands (`critique`, `audit`, `polish`, `shape` and more) and a hook that scans every UI file the agent edits; lists Antigravity support | Runs Node scripts (`scripts/context.mjs`) and installs a hook; duplicates "interfaces" | 🟨 Pick one |
| **ui-ux-pro-max** | [nextlevelbuilder/ui-ux-pro-max-skill](https://github.com/nextlevelbuilder/ui-ux-pro-max-skill)<sup>†</sup> | Searchable database of styles, palettes and font pairings | Runs Python; overlaps impeccable | 🟨 Optional |
| **shadcn MCP** | - | Worth adding for React with shadcn/ui: `npx shadcn@latest mcp init --client claude` | No link captured | ⬜ If React |

In Antigravity, add `https://mcp.figma.com/mcp` as a `serverUrl` in `mcp_config.json`. Steps: [guides for phase 2](#guides-phase-2-ui-design-and-front-end).

### Phase 3: UX and accessibility

> [!TIP]
> **Verdict:** one accessibility skill (a11y-agent-kit) plus Chrome DevTools MCP. impeccable's `critique` command covers heuristic UX review.

> [!NOTE]
> **How far automation gets you:** the zivtech/accessibility-skills README says automated checkers such as axe-core find roughly **30–40%** of WCAG issue types, while Zivtech's own services page cites **57%**. Either way, the rest needs checks beyond an automated scan.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="assets/advanced-developer-resources/wcag-dark.svg">
  <source media="(prefers-color-scheme: light)" srcset="assets/advanced-developer-resources/wcag-light.svg">
  <img alt="Automated WCAG coverage: 30 to 40 percent of issue types per the zivtech/accessibility-skills README; 57 percent per Zivtech's services page." src="assets/advanced-developer-resources/wcag-light.svg" width="100%">
</picture>

| Tool | What it does | Fit |
|:--|:--|:--|
| [**ChromeDevTools/chrome-devtools-mcp**](https://github.com/ChromeDevTools/chrome-devtools-mcp/) | MCP server plus skills for accessibility auditing and performance debugging: the best single UX check for web | 🟩 Add |
| [**mfairchild365/a11y-agent-kit**](https://github.com/mfairchild365/a11y-agent-kit) | A `building-accessible-ui` skill and a read-only `accessibility-reviewer` agent; tested in Claude Code, low risk | 🟩 Add |
| [**JuanAn-WD/a11y-skills-toolkit**](https://github.com/JuanAn-WD/a11y-skills-toolkit) | WCAG 2.2 AA audit, fix, then Playwright and axe regression tests for CI | ⬜ Alternative |
| [**xrnavigation/web-a11y-plugin**](https://github.com/xrnavigation/web-a11y-plugin) | 23 cite-backed APG and WCAG skills; native Antigravity plugin compatibility not established, so install the skills directly | ⬜ Alternative |
| [**masuP9/a11y-specialist-skills**](https://github.com/masuP9/a11y-specialist-skills/) | Accessibility specialist skills plugin for Claude Code | ⬜ Alternative |
| [**zivtech/accessibility-skills**](https://github.com/zivtech/accessibility-skills)<sup>†</sup> | Accessibility skills; source of the 30–40% estimate | ⬜ Alternative |

### Phase 4: Liquid Glass, native and web

> [!NOTE]
> **Already installed:** ECC's `liquid-glass-design` covers `.glassEffect()`, `GlassEffectContainer`, `UIGlassEffect` and WidgetKit. Add **depth** (the Apple HIG) and **web** support, not another basic Liquid Glass skill.

**Apple HIG reference: pick one**

| Skill | What it adds | Fit |
|:--|:--|:--|
| [**roshanjm/apple-hig-skill**](https://github.com/roshanjm/apple-hig-skill) | All 173 HIG pages from the Liquid Glass era. Install as a plugin or clone it as a skill folder, not both, or it loads twice | 🟩 Add |
| [**ykswang/apple-hig-skill**](https://github.com/ykswang/apple-hig-skill) | HIG as an Agent Skill, with Python scripts that refresh it when Apple updates the HIG | ⬜ Alternative |
| [**al1h3n/apple-skills**](https://github.com/al1h3n/apple-skills) | Four skills current to iOS and macOS 27 (version 26 kept); lists Antigravity: `npx skills add al1h3n/apple-skills -s liquid-glass -g` | ⬜ Alternative |

**Native SwiftUI depth**

| Skill | What it adds | Fit |
|:--|:--|:--|
| [**dpearson2699/swift-ios-skills**](https://github.com/dpearson2699/swift-ios-skills) | 86 skills for iOS 26+ and Swift 6.3; the `swiftui-skills` bundle includes `swiftui-liquid-glass` plus animation, navigation and performance | 🟨 Optional depth |
| [**openai/plugins**](https://github.com/openai/plugins) · `swiftui-liquid-glass` | Teaches `#available(iOS 26, *)` fallbacks to `.ultraThinMaterial` | 🟨 Optional |
| [haider-nawaz](https://github.com/haider-nawaz/liquid-glass-skill), [heyparsadev](https://github.com/heyparsadev/liquid-glass-skill), [romanbsd](https://github.com/romanbsd/liquid-glass-skill) | Single-purpose Liquid Glass skills (forks of forks) that duplicate ECC | 🟥 Skip |

**Web**

| Resource | What it is | Fit |
|:--|:--|:--|
| [**xenitV1/liquid-glass-skill**](https://github.com/xenitv1/liquid-glass-skill) | The only verified skill covering web tokens, rim refraction and rim light, plus Compose, Flutter and Electron; honest about where Apple publishes no numbers | 🟩 Add (web) |
| [**rdev/liquid-glass-react**](https://github.com/rdev/liquid-glass-react) | MIT · 6.9k stars · `npm install liquid-glass-react`; best known, but its displacement effect is Chromium-centric | ⬜ Library |
| [**PallavAg/liquid-glass-web-react**](https://github.com/PallavAg/liquid-glass-web-react) | 86 stars · applies the SVG displacement to the content itself; young project | ⬜ Library |

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="assets/advanced-developer-resources/browser-dark.svg">
  <source media="(prefers-color-scheme: light)" srcset="assets/advanced-developer-resources/browser-light.svg">
  <img alt="React libraries by engine, as reported: liquid-glass-react has the full effect in Chrome, Safari is not stated, and Firefox has open issues; liquid-glass-web-react works in Chrome, Safari and Firefox." src="assets/advanced-developer-resources/browser-light.svg" width="100%">
</picture>

Firefox details: [open issues on rdev/liquid-glass-react](https://github.com/rdev/liquid-glass-react/issues) report fallback and anchoring problems.

> [!TIP]
> **Xcode's built-in MCP** (Xcode 26.3+, enable at <kbd>Settings</kbd> › <kbd>Intelligence</kbd>) gives the agent Apple's documentation search and SwiftUI previews: the most authoritative Liquid Glass API source available.

<sub><b>Terminal</b></sub>

```bash
claude mcp add --transport stdio xcode -s user -- xcrun mcpbridge
```

### Phase 5: Backend, database and UI wiring

> [!TIP]
> **Verdict:** install **one** database vendor plugin that matches your stack (Supabase, Neon or Firebase), plus the Prisma **or** Drizzle skill if you use an ORM. Several database plugins at once duplicate triggers.

```mermaid
flowchart TD
    Q{"Which backend does the app use?"}:::navy
    Q -->|Supabase| SB["Supabase plugin<br/>add a read-only server yourself"]:::optional
    Q -->|Serverless Postgres| NE["Neon plugin<br/>branch-per-feature databases"]:::add
    Q -->|Firebase| FB["Firebase plugin<br/>official Antigravity plugin"]:::add
    SB --> ORM{"Using an ORM?"}:::navy
    NE --> ORM
    ORM -->|Prisma| PR["Prisma: MCP in the CLI, v6.6.0+"]:::keep
    ORM -->|Drizzle| DZ["Drizzle Kit skill: 1.0 RC"]:::keep
    classDef add fill:#0F6B50,stroke:#0B4F3B,color:#FFFFFF
    classDef keep fill:#3A6EA5,stroke:#2B5280,color:#FFFFFF
    classDef optional fill:#96690A,stroke:#6F4E07,color:#FFFFFF
    classDef skip fill:#A81E15,stroke:#7E160F,color:#FFFFFF
    classDef navy fill:#172033,stroke:#0D1422,color:#FFFFFF
    classDef accent fill:#E8772E,stroke:#B25709,color:#172033
```

| Vendor | What it gives you | Antigravity | Watch out for |
|:--|:--|:--|:--|
| [**Supabase**](https://github.com/supabase/agent-skills) | MCP plus Postgres best-practice skills; generates TypeScript types from the live schema ([supabase-plugin](https://github.com/supabase-community/supabase-plugin) 0.1.17, 16 Oct 2026) | 🔵 Plugin lists Antigravity | Connects **without** read-only mode by default |
| [**Neon**](https://github.com/neondatabase/agent-skills) | 7 skills plus MCP | 🟢 `agy plugin install https://github.com/neondatabase/agent-skills` | Install from one marketplace only: also listed as `neon@claude-plugins-official` |
| [**Firebase**](https://github.com/firebase/agent-skills) | Backend, auth and hosting skills | 🟢 `agy plugin install firebase@antigravity-plugins-official` | Raw MCP: `npx -y firebase-tools@latest mcp` |
| [**Prisma**](https://claude.com/plugins/prisma) | MCP built into the Prisma CLI (v6.6.0+), local or remote; the directory plugin sets up both | 🔵 MCP portable | [prisma/prisma-plugin](https://github.com/prisma/prisma-plugin) has only 3 stars: prefer the directory plugin |
| [**Drizzle**](https://orm.drizzle.team/docs/drizzle-kit-skills) | Official skill inside Drizzle Kit 1.0 RC; rc5 merged rc4's 8 skills into one; `drizzle-kit mcp` exposes migration commands | 🔵 The installer asks which agent | Ships in the 1.0 RC only |

> [!CAUTION]
> **Lock Supabase down.** The Supabase plugin connects to the plain MCP URL **without read-only mode**. For anything but a throwaway project, add a project-scoped, read-only server yourself. Even read-only mode can read every table, including `auth.users`, and bypasses RLS.

<sub><b>Terminal</b></sub>

```bash
claude mcp add --scope project --transport http supabase "https://mcp.supabase.com/mcp?project_ref=<ref>&read_only=true&features=database,docs"
```

**Wiring the backend to the UI.** No single verified plugin does this. Use the pattern instead:

```mermaid
sequenceDiagram
    autonumber
    participant You
    participant Agent as Coding agent
    participant DB as Database MCP, read-only
    participant Rules as CLAUDE.md or AGENTS.md
    participant E2E as Playwright or DevTools MCP
    You->>Agent: Build a feature that reads and writes data
    Agent->>DB: Inspect the schema and generate types
    DB-->>Agent: Typed contract from Supabase types, Prisma Client or Drizzle inference
    Agent->>Rules: Follow the documented data-fetching conventions
    Agent->>E2E: Run the real user flow end to end
    E2E-->>You: Evidence before the feature is called done
```

1. **Types from the source of truth:** a database vendor skill plus generated types (Supabase type generation, Prisma Client or Drizzle schema inference).
2. **Conventions in writing:** your framework's data-fetching patterns, encoded in `CLAUDE.md` or `AGENTS.md`.
3. **Proof end to end:** verification through Playwright or Chrome DevTools MCP.

> [!TIP]
> Neon's branch-per-feature databases make it the safest option for letting an agent run migrations.

### Phase 6: Testing and elevated access

> [!TIP]
> **Verdict:** one browser MCP for daily use (Chrome DevTools for debugging and performance, Playwright for cross-browser suites), MobileBuildMCP for iOS, mobile-mcp if you need Android. ECC's `e2e-testing` and `browser-qa` are workflows that call these tools: keep them.

| Browser tool | Facts | Notes | Fit |
|:--|:--|:--|:--|
| [**Chrome DevTools MCP**](https://github.com/ChromeDevTools/chrome-devtools-mcp/) | Google Chrome team · 60.5k stars · Apache-2.0 | Use the plugin route (MCP plus skills). In Antigravity, add `npx -y chrome-devtools-mcp@latest` to `mcp_config.json`. The `--autoConnect` flag attaches to your real, logged-in Chrome (144+) and exposes your sessions, so use a separate Chrome profile | 🟩 Add |
| [**Playwright MCP**](https://github.com/microsoft/playwright-mcp)<sup>†</sup> | Microsoft · ~40k stars | Chromium, Firefox and WebKit for repeatable cross-engine E2E. Its README now steers coding agents to the Playwright CLI plus skills, which are more token-efficient | 🟨 Optional |

| Mobile tool | Facts | Notes | Fit |
|:--|:--|:--|:--|
| [**getsentry/MobileBuildMCP**](https://github.com/getsentry/MobileBuildMCP)<sup>†</sup> | Sentry · MIT · 6,498 stars | Builds, tests, simulator UI automation, LLDB and devices. Renamed from XcodeBuildMCP in v2.7.1 (23 Sep 2026). `MOBILEBUILDMCP_SENTRY_DISABLED=true` turns telemetry off | 🟩 Add |
| [**mobile-next/mobile-mcp**](https://github.com/mobile-next/mobile-mcp)<sup>†</sup> | Apache-2.0 · 9,893 stars · v1.0.12 (18 Oct 2026) | iOS simulators, Android emulators and real devices: the only Android option here | 🟨 Add if Android |
| **ios-simulator-skill** | Installed | Overlaps only for simulator tapping | 🟦 Keep |

#### Elevated privileges: the safe pattern

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="assets/advanced-developer-resources/ladder-dark.svg">
  <source media="(prefers-color-scheme: light)" srcset="assets/advanced-developer-resources/ladder-light.svg">
  <img alt="Elevated access in four tiers: never run the agent as root or via sudo; everyday work uses /sandbox in auto-allow mode; system packages are baked into the dev container image; unattended runs skip prompts only in isolation. Plugin MCP servers and hooks run outside the Bash sandbox." src="assets/advanced-developer-resources/ladder-light.svg" width="100%">
</picture>

| Tier | Rule | Detail |
|:--|:--|:--|
| 🟥 Never | Agent as root or via sudo | Claude Code blocks `--dangerously-skip-permissions` as root or via sudo on Linux and macOS, because root plus no prompts can modify any file or service |
| 🟩 Everyday | `/sandbox`, auto-allow mode | OS-level filesystem and network limits on Bash; deny rules and ask rules such as `Bash(git push *)` still prompt. Strict mode: `allowUnsandboxedCommands: false` |
| 🟦 System packages | Bake into the image | Install apt or brew packages, Xcode components, the Android SDK and browsers in the dev container image, or run them yourself. Anthropic's reference dev container runs Claude as a non-root user behind a default-deny egress firewall; Trail of Bits ships a `devcontainer-setup` plugin and [claude-code-devcontainer](https://github.com/trailofbits/claude-code-devcontainer)<sup>†</sup> |
| 🟨 Unattended | Isolation only | `--dangerously-skip-permissions` only inside a container, VM, `docker sandbox run claude <dir>` or Anthropic's sandbox runtime (beta) |

> [!CAUTION]
> Anthropic's dev container documentation warns that with `--dangerously-skip-permissions`, a malicious project can still exfiltrate anything accessible inside the container, including the Claude Code credentials in `~/.claude`. Never mount `~/.ssh`, cloud credential files or `~/.config/gh`; use repository-scoped, short-lived tokens.

> [!WARNING]
> MCP servers and hooks bundled in plugins run **outside** the Bash sandbox with your user permissions. Only the sandbox runtime, a container or a VM puts them inside a boundary. Antigravity has its own Permissions and Terminal sandbox settings; the same rule applies there: privileged installs happen in the image, not by the agent.

<details>
<summary><b>Settings and commands for elevated access</b></summary>

<sub><b>In a Claude Code session</b></sub>

```text
/sandbox
```

<sub><b>Organisation policy (managed settings, JSON)</b></sub>

```json
{
  "permissions": {
    "disableBypassPermissionsMode": "disable"
  }
}
```

<sub><b>Terminal</b></sub>

```bash
# Unattended runs only inside isolation, for example a Docker sandbox
docker sandbox run claude <dir>
```

</details>

### Phase 7: Defects and bugs

> [!TIP]
> **Verdict:** code-review from the official marketplace plus Trail of Bits' specialist reviewers. Superpowers already includes systematic debugging and verification-before-completion, so don't add another general debugger.

```mermaid
flowchart LR
    R["1 · Review the diff<br/>code-review, differential-review"]:::navy --> V["2 · Verify findings<br/>fp-check"]:::keep
    V --> F["3 · Fix in a loop<br/>code-improver"]:::keep
    F --> B["4 · Catch subtle bugs<br/>dimensional-analysis, trailmark"]:::keep
    B --> D["5 · Debug at runtime<br/>DevTools MCP, MobileBuildMCP LLDB"]:::add
    D -. "new findings" .-> R
    classDef add fill:#0F6B50,stroke:#0B4F3B,color:#FFFFFF
    classDef keep fill:#3A6EA5,stroke:#2B5280,color:#FFFFFF
    classDef optional fill:#96690A,stroke:#6F4E07,color:#FFFFFF
    classDef skip fill:#A81E15,stroke:#7E160F,color:#FFFFFF
    classDef navy fill:#172033,stroke:#0D1422,color:#FFFFFF
    classDef accent fill:#E8772E,stroke:#B25709,color:#172033
```

| Tool | What it does | Notes |
|:--|:--|:--|
| **code-review** (Anthropic) | PR review from `claude-plugins-official` | Anthropic's managed multi-agent Code Review exists on Team and Enterprise plans |
| **differential-review** (Trail of Bits) | Security-focused diff review with git history | From [trailofbits/skills](https://github.com/trailofbits/skills) |
| **fp-check** (Trail of Bits) | Systematic false-positive verification with gate reviews | |
| **dimensional-analysis** (Trail of Bits) | Catches unit and formula bugs | |
| **trailmark** (Trail of Bits) | Triages mutation testing | |
| **code-improver** (Trail of Bits) | Autonomous review-and-fix loop with a scope guard | |
| **second-opinion** (Trail of Bits) | Sends diffs to Codex or Gemini/Antigravity for an independent review | Shares your code with a third party: enable deliberately |
| **Chrome DevTools MCP** / **MobileBuildMCP** | Runtime console, network and performance debugging / LLDB | See [phase 6](#phase-6-testing-and-elevated-access) |

### Phase 8: Security

> [!IMPORTANT]
> These are **defensive** tools for code you own or are authorised to test. Dual-use tooling is labelled below and belongs only on authorised targets.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="assets/advanced-developer-resources/security-dark.svg">
  <source media="(prefers-color-scheme: light)" srcset="assets/advanced-developer-resources/security-light.svg">
  <img alt="Security in five layers: 1 guidance while coding with the security-guidance plugin; 2 review on demand with native /security-review; 3 static analysis with the Semgrep plugin; 4 scan and triage with the Claude Security plugin; 5 gate in CI with the Claude Security Action, failing checks on CRITICAL or HIGH findings." src="assets/advanced-developer-resources/security-light.svg" width="100%">
</picture>

```mermaid
sequenceDiagram
    participant PR as Pull request
    participant GA as Claude Security GitHub Action
    participant Team as Reviewers
    PR->>GA: Open or update the pull request
    GA->>GA: Multi-agent scan in a no-network sandbox
    alt CRITICAL or HIGH finding, per fail_on
        GA-->>PR: Fail the required check and post fixes
    else No blocking finding
        GA-->>PR: Check passes
    end
    PR->>Team: Human review and merge decision
```

| Tool | What it does | Notes | Fit |
|:--|:--|:--|:--|
| **native `/security-review`** | Built into Claude Code; reviews pending changes | Prompt open-sourced in [anthropics/claude-code-security-review](https://github.com/anthropics/claude-code-security-review), which also provides the GitHub Action. Not the same as ECC's `security-review` skill | 🟦 Keep |
| **Claude Security plugin** | Multi-agent vulnerability scanning and triage of scanner findings | GitHub Action since 30 Nov 2026 posts fixes and can fail a required check (default CRITICAL/HIGH via `fail_on`); CI code from v0.13.0 (24 Nov 2026); no-network sandbox; does not exercise the running app; billed via API key or cloud account, not Pro/Max | 🟩 Add |
| **security-guidance** | Lightweight in-session guidance plugin | From `claude-plugins-official` | 🟨 Optional |
| [**Semgrep**](https://docs.semgrep.dev/semgrep-appsec-platform/mcp) | SAST, secrets, supply chain: plugin bundles MCP, hooks and skills; `semgrep mcp` in CLI 1.146.0+ | Hosted AppSec Platform MCP (beta) needs a Semgrep account or token. Ignore guides that use `uvx semgrep-mcp` from the archived repo | 🟩 Add |

**Trail of Bits audit kit** ([trailofbits/skills](https://github.com/trailofbits/skills))

| Skill | Purpose |
|:--|:--|
| `insecure-defaults` | Hardcoded credentials and fail-open patterns |
| `audit-context-building` | Builds context before an audit |
| `semgrep-rule-creator`, `semgrep-rule-variant-creator` | Writes custom Semgrep rules and variants |
| `agentic-actions-auditor` | Audits GitHub Actions for AI-agent vulnerabilities, relevant if you adopt the CI actions above |
| `spec-to-code-compliance` | Checks code against its specification |
| `constant-time-analysis` | Timing side channels in crypto code |
| `building-secure-contracts` | Smart-contract security |

> [!WARNING]
> The `claude-code-security-review` GitHub Action is **not hardened against prompt injection**. Use it only to review trusted PRs.

> [!CAUTION]
> **Dual-use, authorised targets only:** Trail of Bits' `testing-handbook-skills` (fuzzers, sanitizers) and `burpsuite-project-parser`, plus any Burp or pentest-style skill. Use them only on systems you own or have written authorisation to test.

> [!NOTE]
> **Threat modelling:** no dedicated, verified official threat-modelling plugin surfaced. Use `audit-context-building` plus a STRIDE prompt during planning.

<div align="right"><sub><a href="#table-of-contents">Back to contents ↑</a></sub></div>

---

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="assets/advanced-developer-resources/chapter-09-dark.svg">
  <source media="(prefers-color-scheme: light)" srcset="assets/advanced-developer-resources/chapter-09-light.svg">
  <img alt="Chapter 09: Minimal starter stack. The smallest set that complements your baseline" src="assets/advanced-developer-resources/chapter-09-light.svg" width="100%">
</picture>

## Minimal starter stack

The smallest set that complements the baseline. One skill per job keeps context lean.

| Phase | ![Add](https://img.shields.io/badge/Add-0F6B50?style=flat-square) | ![Keep (installed)](https://img.shields.io/badge/Keep_%28installed%29-3A6EA5?style=flat-square) | ![Skip (overlap)](https://img.shields.io/badge/Skip_%28overlap%29-A81E15?style=flat-square) |
|:--|:--|:--|:--|
| Orchestration | Nothing; Spec Kit only for specs Antigravity can share | Superpowers, ECC, Karpathy skills | BMAD, GSD, Compound Engineering, oh-my-claudecode |
| UI | `frontend-design@claude-plugins-official`, `figma@claude-plugins-official` | "interfaces" plugin | impeccable alongside "interfaces"; ui-ux-pro-max unless you need palette research |
| UX and a11y | `a11y-agent-kit` | - | Other a11y bundles |
| Liquid Glass | `roshanjm/apple-hig-skill`, `xenitV1/liquid-glass-skill` (web), Xcode `mcpbridge` | ECC `liquid-glass-design` | Single-purpose SwiftUI Liquid Glass skills |
| Backend | One of Supabase, Neon or Firebase, plus Prisma or Drizzle | - | Several database plugins at once |
| Testing | `chrome-devtools-mcp` plugin, MobileBuildMCP, mobile-mcp if Android | ECC `e2e-testing` and `browser-qa`, ios-simulator-skill | Playwright MCP unless you need WebKit or Firefox runs |
| Review and bugs | `code-review@claude-plugins-official`; Trail of Bits `differential-review`, `fp-check` | Superpowers debugging | Extra generic reviewer agents |
| Security | native `/security-review`; `claude-security` and `semgrep` plugins; Trail of Bits `insecure-defaults`, `agentic-actions-auditor` | ECC `security-review`, as a checklist | Archived `semgrep/mcp`; unvetted "pentest" skills |
| Environment | Anthropic or Trail of Bits dev container; `/sandbox` auto-allow | - | `--dangerously-skip-permissions` on the host |

> [!TIP]
> **Keep context lean.** Disable plugins per project (`/plugin` › Installed), prefer project scope over user scope, and check what is loaded with `/skills` and `/context`.

<div align="right"><sub><a href="#table-of-contents">Back to contents ↑</a></sub></div>

---

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="assets/advanced-developer-resources/chapter-10-dark.svg">
  <source media="(prefers-color-scheme: light)" srcset="assets/advanced-developer-resources/chapter-10-light.svg">
  <img alt="Chapter 10: Antigravity setup. Four moves to mirror the stack" src="assets/advanced-developer-resources/chapter-10-light.svg" width="100%">
</picture>

## Antigravity setup in four moves

```mermaid
flowchart LR
    A1["1 · Install natively<br/>Neon, Firebase"]:::add --> A2["2 · Copy skills<br/>HIG, Liquid Glass, a11y"]:::keep
    A2 --> A3["3 · Wire MCP servers<br/>.agents/mcp_config.json"]:::keep
    A3 --> A4["4 · Share rules<br/>AGENTS.md"]:::accent
    classDef add fill:#0F6B50,stroke:#0B4F3B,color:#FFFFFF
    classDef keep fill:#3A6EA5,stroke:#2B5280,color:#FFFFFF
    classDef optional fill:#96690A,stroke:#6F4E07,color:#FFFFFF
    classDef skip fill:#A81E15,stroke:#7E160F,color:#FFFFFF
    classDef navy fill:#172033,stroke:#0D1422,color:#FFFFFF
    classDef accent fill:#E8772E,stroke:#B25709,color:#172033
```

**1. Install natively where a real Antigravity plugin exists**

<sub><b>Terminal (Antigravity)</b></sub>

```bash
agy plugin install https://github.com/neondatabase/agent-skills
agy plugin install firebase@antigravity-plugins-official
```

**2. Copy the HIG, Liquid Glass and a11y SKILL.md folders** into `.agents/skills/` with the [porting recipe](#what-ports-from-a-claude-code-plugin), or use the installer:

<sub><b>Terminal (Antigravity)</b></sub>

```bash
npx skills add <owner/repo> -a antigravity
```

**3. Wire MCP servers** in `.agents/mcp_config.json`:

| Server | Type | What to enter |
|:--|:--|:--|
| Chrome DevTools | stdio | `npx -y chrome-devtools-mcp@latest` |
| MobileBuildMCP | stdio | `npx -y mobilebuildmcp@latest mcp`, with `MOBILEBUILDMCP_SENTRY_DISABLED=true` |
| Figma | remote | `serverUrl`: `https://mcp.figma.com/mcp` |
| Semgrep | stdio | `semgrep mcp` |
| Supabase | remote | `serverUrl`: the read-only URL from [phase 5](#phase-5-backend-database-and-ui-wiring) |

**4. Put shared project rules in `AGENTS.md`**, which both Claude Code and Antigravity can read.

<div align="right"><sub><a href="#table-of-contents">Back to contents ↑</a></sub></div>

---

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="assets/advanced-developer-resources/chapter-11-dark.svg">
  <source media="(prefers-color-scheme: light)" srcset="assets/advanced-developer-resources/chapter-11-light.svg">
  <img alt="Chapter 11: Vetting checklist. Ten checks before installing anything" src="assets/advanced-developer-resources/chapter-11-light.svg" width="100%">
</picture>

## Vetting checklist

Ten checks before installing any third-party plugin or skill. The boxes are a printable checklist; GitHub does not save ticks in a rendered file.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="assets/advanced-developer-resources/vetting-dark.svg">
  <source media="(prefers-color-scheme: light)" srcset="assets/advanced-developer-resources/vetting-light.svg">
  <img alt="Ten checks: provenance, liveness, read every file, pin versions, secrets and scope, prompt injection, sandbox boundary, duplicates, licence, dual-use." src="assets/advanced-developer-resources/vetting-light.svg" width="100%">
</picture>

- [ ] **Provenance:** an official vendor org (anthropics, figma, supabase, ChromeDevTools, getsentry, trailofbits) or a curated marketplace (`claude-plugins-official`, `claude-plugins-community`, `trailofbits/skills-curated`). Watch for look-alike forks; several Liquid Glass skills are forks of forks.
- [ ] **Liveness:** a commit or release within about 90 days, responsive issues, and not archived or renamed (semgrep/mcp, XcodeBuildMCP and GSD are cautionary examples).
- [ ] **Read every file before enabling:** `SKILL.md`, `hooks/` or `hooks.json`, `scripts/`, `.mcp.json` or `mcp_config.json`, and `allowed-tools` frontmatter. Flag `curl … | bash`, `npx …@latest` auto-updates, network calls, telemetry and broad `Bash(*)` allowances.
- [ ] **Pin versions:** a git ref or tag in marketplace sources, or a git submodule for a team; avoid `@latest` MCP packages in CI.
- [ ] **Secrets and scope:** least-privilege tokens (Supabase `project_ref` plus `read_only`, Neon branches, a read-only Semgrep token). Never put production credentials in an agent session.
- [ ] **Prompt injection surface:** PRs, web pages, Figma files and database rows can carry injected instructions. Keep human approval for writes, pushes and migrations.
- [ ] **Sandbox boundary:** plugin MCP servers and hooks run outside `/sandbox`. Trial new plugins in a dev container first.
- [ ] **Duplicates:** one skill per job. Check against ECC and Superpowers before installing; duplicate triggers degrade skill selection and waste context.
- [ ] **Licence:** confirm a LICENSE file exists. Several HIG skills redistribute Apple's text, and `anthropics/skills` has no repo-wide licence.
- [ ] **Dual-use:** label offensive or fuzzing tooling and restrict it to authorised targets.

```mermaid
flowchart LR
    D["Discover<br/>vendor org or curated marketplace"]:::navy --> R["Read every file<br/>skills, hooks, scripts, MCP config"]:::keep
    R --> T["Trial in a dev container<br/>least-privilege tokens"]:::keep
    T --> P["Pin a git ref or tag"]:::add
    P --> U["Use: one skill per job"]:::add
    U --> L{"Still alive?<br/>release within about 90 days"}:::navy
    L -->|yes| U
    L -->|"archived or renamed"| D
    classDef add fill:#0F6B50,stroke:#0B4F3B,color:#FFFFFF
    classDef keep fill:#3A6EA5,stroke:#2B5280,color:#FFFFFF
    classDef optional fill:#96690A,stroke:#6F4E07,color:#FFFFFF
    classDef skip fill:#A81E15,stroke:#7E160F,color:#FFFFFF
    classDef navy fill:#172033,stroke:#0D1422,color:#FFFFFF
    classDef accent fill:#E8772E,stroke:#B25709,color:#172033
```

<div align="right"><sub><a href="#table-of-contents">Back to contents ↑</a></sub></div>

---

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="assets/advanced-developer-resources/chapter-12-dark.svg">
  <source media="(prefers-color-scheme: light)" srcset="assets/advanced-developer-resources/chapter-12-light.svg">
  <img alt="Chapter 12: Release and deprecation timeline. Releases, renames and retirements" src="assets/advanced-developer-resources/chapter-12-light.svg" width="100%">
</picture>

## Release and deprecation timeline

Dated changes that make older recommendations wrong.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="assets/advanced-developer-resources/timeline-dark.svg">
  <source media="(prefers-color-scheme: light)" srcset="assets/advanced-developer-resources/timeline-light.svg">
  <img alt="Releases, renames and retirements: semgrep/mcp archived 28 Oct 2025; Antigravity adds Agent Skills 13 Jan 2026; GSD archived 26 Jun 2026; XcodeBuildMCP becomes MobileBuildMCP 23 Sep 2026; BMAD v6.12.4 14 Oct 2026; supabase-plugin 0.1.17 16 Oct 2026; mobile-mcp 1.0.12 18 Oct 2026; Antigravity Workflows stop 19 Oct 2026; Claude Security CI in v0.13.0 24 Nov 2026; Claude Security GitHub Action and Compound Engineering v3.40.0 30 Nov 2026." src="assets/advanced-developer-resources/timeline-light.svg" width="100%">
</picture>

| Date | Change | What it means |
|:--|:--|:--|
| 28 Oct 2025 | `semgrep/mcp` archived | Use the Semgrep plugin or `semgrep mcp`; ignore `uvx semgrep-mcp` guides |
| 13 Jan 2026 | Antigravity v1.14.2 adds Agent Skills | SKILL.md folders became the portable unit |
| 26 Jun 2026 | `gsd-build/get-shit-done` archived | Work continues in `open-gsd/gsd-core` |
| 23 Sep 2026 | XcodeBuildMCP renamed MobileBuildMCP (v2.7.1) | Older install lines use the old name |
| 14 Oct 2026 | BMAD v6.12.4 stable; V7 in alpha | Still overlaps Superpowers |
| 16 Oct 2026 | supabase-plugin 0.1.17 | Still connects without read-only mode by default |
| 18 Oct 2026 | mobile-mcp 1.0.12 | Covers Android |
| 19 Oct 2026 | Antigravity Workflows stop working | Migrate `.agents/workflows/` to skills |
| 24 Nov 2026 | Claude Security CI code in v0.13.0 | Groundwork for the GitHub Action |
| 30 Nov 2026 | Claude Security GitHub Action; Compound Engineering v3.40.0 | CI can block merges on CRITICAL/HIGH findings |

<div align="right"><sub><a href="#table-of-contents">Back to contents ↑</a></sub></div>

---

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="assets/advanced-developer-resources/chapter-13-dark.svg">
  <source media="(prefers-color-scheme: light)" srcset="assets/advanced-developer-resources/chapter-13-light.svg">
  <img alt="Chapter 13: Step-by-step guides. Install, configure and verify every tool" src="assets/advanced-developer-resources/chapter-13-light.svg" width="100%">
</picture>

## Step-by-step guides

A guide for every tool in the research, grouped in guide order. Open a guide to follow it; every guide uses the same five steps.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="assets/advanced-developer-resources/journey-dark.svg">
  <source media="(prefers-color-scheme: light)" srcset="assets/advanced-developer-resources/journey-light.svg">
  <img alt="Every guide follows five steps: 1 Vet, read its skills, hooks, scripts and MCP config; 2 Install, run the documented command in Claude Code; 3 Configure, tokens, read-only modes, telemetry and OAuth; 4 Verify, check /plugin, /skills or /mcp; 5 Antigravity, native plugin, ported skills or MCP config." src="assets/advanced-developer-resources/journey-light.svg" width="100%">
</picture>

> [!NOTE]
> These commands are transcribed from the research sources and were **not executed** while writing this guide. A step is left out when the research documents nothing for it. The install name `claude-security@claude-plugins-official` is inferred from the plugin's path in the official repo: confirm it under `/plugin` › Discover.

### Guides: Discovery and marketplaces

<sub>6 guides · open one to follow its steps</sub>

<details>
<summary><b>anthropics/claude-plugins-official</b> &nbsp;·&nbsp; 🟩 Start here &nbsp;·&nbsp; ⚪ Not an Antigravity marketplace</summary>

<br>

[Open the repository](https://github.com/anthropics/claude-plugins-official)<sup>†</sup> &nbsp;·&nbsp; Stars: ~32k &nbsp;·&nbsp; Licence: Per plugin

**What it is.** Anthropic's curated marketplace. Hosts frontend-design, code-review, security-guidance, claude-security, figma, semgrep, supabase, prisma and neon. The older claude-code-plugins marketplace in anthropics/claude-code is deprecated.

**Before you start:** Claude Code.

**① Vet.** Read its SKILL.md files, hooks, scripts and MCP config before you enable it, and run the [vetting checklist](#vetting-checklist).

**② Install in Claude Code.** It is added automatically when Claude Code starts; install individual plugins from it.

<sub><b>In a Claude Code session</b></sub>

```text
/plugin install <name>@claude-plugins-official
```

**④ Verify.** Run `/plugin` and confirm it is listed under Installed. Disable it per project where you do not need it.

**⑤ Antigravity.**

- No Antigravity marketplace: port individual skills or MCP servers instead

**Watch out:**

- The older claude-code-plugins marketplace in anthropics/claude-code is deprecated.

</details>

<details>
<summary><b>anthropics/skills</b> &nbsp;·&nbsp; ⬜ Portable source &nbsp;·&nbsp; 🔵 SKILL.md folders port</summary>

<br>

[Open the repository](https://github.com/anthropics/skills) &nbsp;·&nbsp; Stars: ~204k &nbsp;·&nbsp; Licence: Per skill, many Apache-2.0

**What it is.** No repo-wide licence; many skills are Apache-2.0. One third-party source disputes the licence status of the document skills.

**Before you start:** Node.js, for `npx`.

**① Vet.** Read its SKILL.md files, hooks, scripts and MCP config before you enable it, and run the [vetting checklist](#vetting-checklist).

**② Install in Claude Code.**

<sub><b>Terminal</b></sub>

```bash
npx skills add anthropics/skills --skill frontend-design
```

**④ Verify.** Start a new session and check it with `/skills`; `/context` shows everything the session has loaded.

**⑤ Antigravity.**

- Copy the SKILL.md folder into .agents/skills/, or use npx skills add &lt;owner/repo&gt; -a antigravity

**Watch out:**

- There is no repo-wide licence; one third-party source disputes the licence of the document skills.

</details>

<details>
<summary><b>anthropics/knowledge-work-plugins</b> &nbsp;·&nbsp; ⬜ Low priority &nbsp;·&nbsp; ⚪ Claude Code and Cowork only</summary>

<br>

[Open the repository](https://github.com/anthropics/knowledge-work-plugins) &nbsp;·&nbsp; Stars: 37.6k &nbsp;·&nbsp; Licence: Apache-2.0

**What it is.** Mostly non-coding knowledge work, so low priority for app development.

**Before you start:** Claude Code or Claude Cowork.

**① Vet.** Read its SKILL.md files, hooks, scripts and MCP config before you enable it, and run the [vetting checklist](#vetting-checklist).

**② Install in Claude Code.**

<sub><b>In a Claude Code session</b></sub>

```text
/plugin marketplace add anthropics/knowledge-work-plugins
```

**④ Verify.** Run `/plugin` and confirm it is listed under Installed. Disable it per project where you do not need it.

**⑤ Antigravity.** No Antigravity route: use it from Claude Code.

**Watch out:**

- Mostly non-coding knowledge work, so a low priority for app development.

</details>

<details>
<summary><b>trailofbits/skills</b> &nbsp;·&nbsp; 🟩 Add selected skills &nbsp;·&nbsp; 🔵 Skills port</summary>

<br>

[Open the repository](https://github.com/trailofbits/skills) &nbsp;·&nbsp; Stars: ~47 plugins &nbsp;·&nbsp; Licence: Open (check LICENSE)

**What it is.** From the security firm Trail of Bits; a Claude Code and Codex marketplace. Some plugins are dual-use.

**① Vet.** Read its SKILL.md files, hooks, scripts and MCP config before you enable it, and run the [vetting checklist](#vetting-checklist).

**② Install in Claude Code.**

<sub><b>In a Claude Code session</b></sub>

```text
/plugin marketplace add trailofbits/skills
```

**③ Configure.** Pick only what you need. Review: `differential-review`, `fp-check`, `dimensional-analysis`, `trailmark`, `code-improver`, `second-opinion`. Security: `insecure-defaults`, `audit-context-building`, `semgrep-rule-creator`, `semgrep-rule-variant-creator`, `agentic-actions-auditor`, `spec-to-code-compliance`, `constant-time-analysis`, `building-secure-contracts`.

**④ Verify.** Run `/plugin` and confirm it is listed under Installed. Disable it per project where you do not need it.

**⑤ Antigravity.**

- Copy chosen skill folders into .agents/skills/

**Watch out:**

- Dual-use: `testing-handbook-skills` and `burpsuite-project-parser` belong only on systems you own or are authorised to test.
- `second-opinion` sends diffs to Codex or Gemini/Antigravity, so it shares your code with a third party.

</details>

<details>
<summary><b>trailofbits/skills-curated</b> &nbsp;·&nbsp; ⬜ Browse &nbsp;·&nbsp; ⚪ Claude Code</summary>

<br>

[Open the repository](https://github.com/trailofbits/skills-curated) &nbsp;·&nbsp; Stars: - &nbsp;·&nbsp; Licence: Mixed

**What it is.** A curated, community-vetted marketplace reviewed by Trail of Bits staff.

**① Vet.** Read its SKILL.md files, hooks, scripts and MCP config before you enable it, and run the [vetting checklist](#vetting-checklist).

**② Install in Claude Code.**

<sub><b>In a Claude Code session</b></sub>

```text
/plugin marketplace add trailofbits/skills-curated
```

**④ Verify.** Run `/plugin` and confirm it is listed under Installed. Disable it per project where you do not need it.

**⑤ Antigravity.** No Antigravity route: use it from Claude Code.

**Watch out:**

- Licences are mixed: check each skill.

</details>

<details>
<summary><b>anthropics/claude-plugins-community</b> &nbsp;·&nbsp; ⬜ Community tier &nbsp;·&nbsp; ⚪ Claude Code only</summary>

<br>

[Open the repository](https://github.com/anthropics/claude-plugins-community)<sup>†</sup>

**What it is.** Security-scanned community tier of Anthropic's marketplace.

**① Vet.** Read its SKILL.md files, hooks, scripts and MCP config before you enable it, and run the [vetting checklist](#vetting-checklist).

**② Install in Claude Code.**

- Install from it with &lt;name&gt;@claude-community

**④ Verify.** Run `/plugin` and confirm it is listed under Installed. Disable it per project where you do not need it.

**⑤ Antigravity.** No Antigravity route: use it from Claude Code.

**Watch out:**

- Security-scanned, but run the vetting checklist on anything you install.

</details>

<sub><b>Also covered, with no install command in the research</b></sub>

- [**rdmgator12/awesome-claude-plugins**](https://github.com/rdmgator12/awesome-claude-plugins): Community-maintained directory of the official plugin catalogue.
- [**shanraisshan/claude-code-best-practice**](https://github.com/shanraisshan/claude-code-best-practice): Community collection of Claude Code practices.
- [**rmyndharis/antigravity-skills**](https://github.com/rmyndharis/antigravity-skills): Curated collection of Agent Skills for Google Antigravity.

### Guides: Phase 1, orchestration

<sub>4 guides · open one to follow its steps</sub>

<details>
<summary><b>github/spec-kit</b> &nbsp;·&nbsp; 🟨 Optional &nbsp;·&nbsp; 🔵 Agent-neutral CLI</summary>

<br>

[Open the repository](https://github.com/github/spec-kit)<sup>†</sup> &nbsp;·&nbsp; Stars: ~152k &nbsp;·&nbsp; Licence: MIT

**What it is.** Flow: /speckit.constitution, specify, plan, tasks, implement. Spec artifacts live in the repo and can be shared between Claude Code and Antigravity. Overlaps Superpowers: if you adopt it, disable the overlapping Superpowers planning skills.

**Before you start:** The `specify` CLI, installed as its README describes.

**① Vet.** Read its SKILL.md files, hooks, scripts and MCP config before you enable it, and run the [vetting checklist](#vetting-checklist).

**② Install in Claude Code.**

- Install the specify CLI as described in the README

**④ Verify.** Follow the checks in its README; the research documents no command for this step.

**⑤ Antigravity.**

- Agent-neutral: the same spec artifacts work from Antigravity

**Watch out:**

- Overlaps Superpowers: if you adopt it, disable the overlapping Superpowers planning skills.

</details>

<details>
<summary><b>bmad-code-org/BMAD-METHOD</b> &nbsp;·&nbsp; 🟥 Skip: overlap &nbsp;·&nbsp; 🔵 Multi-agent installer</summary>

<br>

[Open the repository](https://github.com/bmad-code-org/BMAD-METHOD)<sup>†</sup> &nbsp;·&nbsp; Stars: 55,842 &nbsp;·&nbsp; Licence: MIT

**What it is.** Stable v6.12.4 (14 Oct 2026); V7 in alpha. Reviewers call it ceremony-heavy. In a 2026 benchmark of 50 production Python tickets, spec creation consumed 43.9% of its tokens (median 227,212 spec-phase vs 290,429 build-phase tokens), though it still merged 41 of 50 tickets. Overlaps Superpowers and ECC.

**Before you start:** Node.js, for `npx`.

**① Vet.** Read its SKILL.md files, hooks, scripts and MCP config before you enable it, and run the [vetting checklist](#vetting-checklist).

**② Install in Claude Code.**

<sub><b>Terminal</b></sub>

```bash
npx bmad-method install
```

**④ Verify.** Review the files it adds to your repository before you commit them.

**⑤ Antigravity.** Copy its SKILL.md folders into `.agents/skills/` with the [porting recipe](#what-ports-from-a-claude-code-plugin), or use `npx skills add <owner/repo> -a antigravity`.

**Watch out:**

- Ceremony-heavy: spec creation took 43.9% of its tokens in a 2026 benchmark.
- Overlaps Superpowers and ECC.

</details>

<details>
<summary><b>EveryInc/compound-engineering-plugin</b> &nbsp;·&nbsp; 🟥 Skip: overlap &nbsp;·&nbsp; ⚪ Claude Code, Codex, Cursor</summary>

<br>

[Open the repository](https://github.com/everyinc/compound-engineering-plugin) &nbsp;·&nbsp; Stars: 26.3k &nbsp;·&nbsp; Licence: Check

**What it is.** v3.40.0 released 30 Nov 2026 and actively maintained. Overlaps Superpowers.

**Before you start:** Claude Code, Codex or Cursor.

**① Vet.** Read its SKILL.md files, hooks, scripts and MCP config before you enable it, and run the [vetting checklist](#vetting-checklist).

**② Install in Claude Code.**

- Add the marketplace as described in the README

**④ Verify.** Run `/plugin` and confirm it is listed under Installed. Disable it per project where you do not need it.

**⑤ Antigravity.** No Antigravity route: use it from Claude Code.

**Watch out:**

- Overlaps Superpowers.

</details>

<details>
<summary><b>open-gsd/gsd-core</b> &nbsp;·&nbsp; 🟥 Skip: overlap &nbsp;·&nbsp; ⚪ Antigravity route not covered</summary>

<br>

[Open the repository](https://github.com/open-gsd/gsd-core)<sup>†</sup>

**What it is.** Where Get-Shit-Done development moved after gsd-build/get-shit-done (64,696 stars) was archived on 26 Jun 2026. About 10.4k stars. Overlaps Superpowers.

**① Vet.** Read its SKILL.md files, hooks, scripts and MCP config before you enable it, and run the [vetting checklist](#vetting-checklist).

**② Install in Claude Code.**

<sub><b>Terminal</b></sub>

```bash
npx @opengsd/gsd-core@latest
```

**④ Verify.** Review the files it adds to your repository before you commit them.

**⑤ Antigravity.** The research does not cover an Antigravity route for it.

**Watch out:**

- gsd-build/get-shit-done was archived on 26 Jun 2026; work moved here according to third-party sources.
- Overlaps Superpowers.

</details>

### Guides: Phase 2, UI design and front end

<sub>5 guides · open one to follow its steps</sub>

<details>
<summary><b>Figma plugin (figma/mcp-server-guide)</b> &nbsp;·&nbsp; 🟩 Add &nbsp;·&nbsp; 🔵 Remote MCP via serverUrl</summary>

<br>

[Open the repository](https://github.com/figma/mcp-server-guide/) &nbsp;·&nbsp; Stars: - &nbsp;·&nbsp; Licence: Vendor

**What it is.** The plugin adds Figma's skills for implementing designs, Code Connect and design-system rules. Needs OAuth access to your Figma account, and an MCP server delivered inside a plugin runs outside the Claude Code sandbox.

**Before you start:** A Figma account (the server uses OAuth).

**① Vet.** Read its SKILL.md files, hooks, scripts and MCP config before you enable it, and run the [vetting checklist](#vetting-checklist).

**② Install in Claude Code.**

<sub><b>Terminal</b></sub>

```bash
claude plugin install figma@claude-plugins-official
```

**Or, instead:**

<sub><b>Terminal</b></sub>

```bash
claude mcp add --transport http figma https://mcp.figma.com/mcp
```

**③ Configure.** Run `/mcp` and choose **Authenticate** for the Figma server.

**④ Verify.** Open `/mcp` and confirm the server is listed; authenticate there if it uses OAuth.

**⑤ Antigravity.**

- Add https://mcp.figma.com/mcp as a serverUrl in mcp_config.json

**Watch out:**

- It needs OAuth access to your Figma account.
- An MCP server delivered inside a plugin runs outside the Claude Code sandbox.

</details>

<details>
<summary><b>pbakaus/impeccable</b> &nbsp;·&nbsp; 🟨 Pick one vs 'interfaces' &nbsp;·&nbsp; 🔵 Lists Antigravity support</summary>

<br>

[Open the repository](https://github.com/pbakaus/impeccable) &nbsp;·&nbsp; Stars: ~61k-110k (conflicting) &nbsp;·&nbsp; Licence: Apache-2.0

**What it is.** One skill with about 23 commands (/impeccable critique, audit, polish, shape and more) plus a design hook that scans every UI file the agent edits. Runs Node scripts (scripts/context.mjs) and installs a hook. Almost certainly duplicates your 'interfaces' plugin and parts of ECC: keep one.

**Before you start:** Node.js (it runs Node scripts).

**① Vet.** Read its SKILL.md files, hooks, scripts and MCP config before you enable it, and run the [vetting checklist](#vetting-checklist).

**② Install in Claude Code.**

<sub><b>In a Claude Code session</b></sub>

```text
/plugin marketplace add pbakaus/impeccable
/plugin install impeccable@impeccable
```

**④ Verify.** Run `/plugin` and confirm it is listed under Installed. Disable it per project where you do not need it.

**⑤ Antigravity.** Copy its SKILL.md folders into `.agents/skills/` with the [porting recipe](#what-ports-from-a-claude-code-plugin), or use `npx skills add <owner/repo> -a antigravity`.

**Watch out:**

- It runs `scripts/context.mjs` and installs a hook that scans every UI file the agent edits.
- Keep impeccable or your "interfaces" plugin, not both.

</details>

<details>
<summary><b>nextlevelbuilder/ui-ux-pro-max-skill</b> &nbsp;·&nbsp; 🟨 Optional &nbsp;·&nbsp; 🔵 Skill folder ports</summary>

<br>

[Open the repository](https://github.com/nextlevelbuilder/ui-ux-pro-max-skill)<sup>†</sup> &nbsp;·&nbsp; Stars: Conflicting &nbsp;·&nbsp; Licence: Check

**What it is.** A searchable database of styles, palettes and font pairings for picking a design system. Runs Python scripts. Overlaps impeccable.

**Before you start:** Python (it runs Python scripts).

**① Vet.** Read its SKILL.md files, hooks, scripts and MCP config before you enable it, and run the [vetting checklist](#vetting-checklist).

**② Install in Claude Code.**

<sub><b>In a Claude Code session</b></sub>

```text
/plugin marketplace add nextlevelbuilder/ui-ux-pro-max-skill
/plugin install ui-ux-pro-max@ui-ux-pro-max-skill
```

**④ Verify.** Run `/plugin` and confirm it is listed under Installed. Disable it per project where you do not need it.

**⑤ Antigravity.** Copy its SKILL.md folders into `.agents/skills/` with the [porting recipe](#what-ports-from-a-claude-code-plugin), or use `npx skills add <owner/repo> -a antigravity`.

**Watch out:**

- Overlaps impeccable.

</details>

<details>
<summary><b>frontend-design (Anthropic)</b> &nbsp;·&nbsp; 🟩 Add &nbsp;·&nbsp; 🔵 Ports as skills</summary>

<br>

[Open the repository](https://github.com/anthropics/skills)

**What it is.** Official baseline 'taste' skill for front-end work. Low risk.

**① Vet.** Read its SKILL.md files, hooks, scripts and MCP config before you enable it, and run the [vetting checklist](#vetting-checklist).

**② Install in Claude Code.**

<sub><b>In a Claude Code session</b></sub>

```text
/plugin install frontend-design@claude-plugins-official
```

<sub><b>Terminal</b></sub>

```bash
npx skills add anthropics/skills --skill frontend-design
```

**④ Verify.** Run `/plugin` and confirm it is listed under Installed. Disable it per project where you do not need it.

**⑤ Antigravity.** Copy its SKILL.md folders into `.agents/skills/` with the [porting recipe](#what-ports-from-a-claude-code-plugin), or use `npx skills add <owner/repo> -a antigravity`.

**Watch out:**

- Low risk.

</details>

<details>
<summary><b>shadcn MCP</b> &nbsp;·&nbsp; ⬜ If React &nbsp;·&nbsp; ⚪ Antigravity route not covered</summary>

<br>

**What it is.** Worth adding if your stack is React with shadcn/ui. No link was captured during research.

**Before you start:** A React project using shadcn/ui.

**① Vet.** Read its SKILL.md files, hooks, scripts and MCP config before you enable it, and run the [vetting checklist](#vetting-checklist).

**② Install in Claude Code.**

<sub><b>Terminal</b></sub>

```bash
npx shadcn@latest mcp init --client claude
```

**④ Verify.** Open `/mcp` and confirm the server is listed; authenticate there if it uses OAuth.

**⑤ Antigravity.** The research does not cover an Antigravity route for it.

</details>

<sub><b>Also covered, with no install command in the research</b></sub>

- [**wilwaldon/Claude-Code-Frontend-Design-Toolkit**](https://github.com/wilwaldon/Claude-Code-Frontend-Design-Toolkit): Community round-up of skills, plugins and MCP servers for better-looking front ends.

### Guides: Phase 3, UX and accessibility

<sub>1 guide · open one to follow its steps</sub>

<details>
<summary><b>mfairchild365/a11y-agent-kit</b> &nbsp;·&nbsp; 🟩 Add &nbsp;·&nbsp; 🔵 Via npx skills</summary>

<br>

[Open the repository](https://github.com/mfairchild365/a11y-agent-kit) &nbsp;·&nbsp; Stars: Small &nbsp;·&nbsp; Licence: Check

**What it is.** A building-accessible-ui skill and a read-only accessibility-reviewer agent; tested in Claude Code and also packaged for Codex and Cursor. Low risk.

**① Vet.** Read its SKILL.md files, hooks, scripts and MCP config before you enable it, and run the [vetting checklist](#vetting-checklist).

**② Install in Claude Code.**

<sub><b>In a Claude Code session</b></sub>

```text
/plugin marketplace add mfairchild365/a11y-agent-kit
/plugin install a11y-agent-kit@a11y-agent-kit
```

**④ Verify.** Run `/plugin` and confirm it is listed under Installed. Disable it per project where you do not need it.

**⑤ Antigravity.**

<sub><b>Terminal (Antigravity)</b></sub>

```bash
npx skills add mfairchild365/a11y-agent-kit
```

**Watch out:**

- Low risk: the reviewer agent is read-only.

</details>

<sub><b>Also covered, with no install command in the research</b></sub>

- [**JuanAn-WD/a11y-skills-toolkit**](https://github.com/JuanAn-WD/a11y-skills-toolkit): WCAG 2.2 AA audit, fix, then Playwright plus axe regression tests for CI.
- [**xrnavigation/web-a11y-plugin**](https://github.com/xrnavigation/web-a11y-plugin): 23 cite-backed APG and WCAG skills. Its README says native Antigravity plugin compatibility has not been established, so install the skills directly.
- [**masuP9/a11y-specialist-skills**](https://github.com/masuP9/a11y-specialist-skills/): Accessibility specialist skills plugin for Claude Code.
- [**zivtech/accessibility-skills**](https://github.com/zivtech/accessibility-skills)<sup>†</sup>: README estimates automated checkers like axe-core find roughly 30-40% of WCAG issue types; Zivtech's services page cites 57%.

### Guides: Phase 4, Liquid Glass

<sub>7 guides · open one to follow its steps</sub>

<details>
<summary><b>roshanjm/apple-hig-skill</b> &nbsp;·&nbsp; 🟩 Add &nbsp;·&nbsp; 🔵 Skill folder ports</summary>

<br>

[Open the repository](https://github.com/roshanjm/apple-hig-skill) &nbsp;·&nbsp; Stars: Small &nbsp;·&nbsp; Licence: Check (HIG text (c) Apple)

**What it is.** Install it as a plugin or clone it as a skill folder, not both, or the skill loads twice.

**① Vet.** Read its SKILL.md files, hooks, scripts and MCP config before you enable it, and run the [vetting checklist](#vetting-checklist).

**② Install in Claude Code.**

<sub><b>In a Claude Code session</b></sub>

```text
/plugin marketplace add roshanjm/apple-hig-skill
/plugin install apple-hig@apple-hig-skill
```

**④ Verify.** Run `/plugin` and confirm it is listed under Installed. Disable it per project where you do not need it.

**⑤ Antigravity.**

- Clone the repo and copy the skill folder into .agents/skills/

**Watch out:**

- Install it as a plugin or as a skill folder, not both, or it loads twice.
- It redistributes Apple's HIG text: check the licence.

</details>

<details>
<summary><b>dpearson2699/swift-ios-skills</b> &nbsp;·&nbsp; 🟨 Optional depth &nbsp;·&nbsp; 🔵 Agent Skills standard</summary>

<br>

[Open the repository](https://github.com/dpearson2699/swift-ios-skills) &nbsp;·&nbsp; Stars: - &nbsp;·&nbsp; Licence: Check

**What it is.** The swiftui-skills bundle includes swiftui-liquid-glass plus animation, navigation and performance skills. Partial overlap with ECC.

**① Vet.** Read its SKILL.md files, hooks, scripts and MCP config before you enable it, and run the [vetting checklist](#vetting-checklist).

**② Install in Claude Code.**

- Install the swiftui-skills bundle from the repo's marketplace

**④ Verify.** Run `/plugin` and confirm it is listed under Installed. Disable it per project where you do not need it.

**⑤ Antigravity.** Copy its SKILL.md folders into `.agents/skills/` with the [porting recipe](#what-ports-from-a-claude-code-plugin), or use `npx skills add <owner/repo> -a antigravity`.

**Watch out:**

- Partial overlap with ECC.

</details>

<details>
<summary><b>xenitV1/liquid-glass-skill</b> &nbsp;·&nbsp; 🟩 Add (web) &nbsp;·&nbsp; 🔵 Plain skill, portable</summary>

<br>

[Open the repository](https://github.com/xenitv1/liquid-glass-skill) &nbsp;·&nbsp; Stars: Small &nbsp;·&nbsp; Licence: Check

**What it is.** The only verified skill covering web tokens, rim refraction and rim light, plus Compose, Flutter and Electron. Honest about where Apple publishes no numbers.

**Before you start:** git.

**① Vet.** Read its SKILL.md files, hooks, scripts and MCP config before you enable it, and run the [vetting checklist](#vetting-checklist).

**② Install in Claude Code.**

<sub><b>Terminal</b></sub>

```bash
git clone https://github.com/xenitV1/liquid-glass-skill ~/.claude/skills/apple-liquid-glass
```

**④ Verify.** Start a new session and check it with `/skills`; `/context` shows everything the session has loaded.

**⑤ Antigravity.**

- Clone into .agents/skills/ instead of ~/.claude/skills/

</details>

<details>
<summary><b>rdev/liquid-glass-react</b> &nbsp;·&nbsp; ⬜ Library &nbsp;·&nbsp; ⚪ npm library (n/a)</summary>

<br>

[Open the repository](https://github.com/rdev/liquid-glass-react) &nbsp;·&nbsp; Stars: 6.9k &nbsp;·&nbsp; Licence: MIT

**What it is.** The best-known implementation, but its displacement effect is Chromium-centric, and open issues report Firefox fallback and anchoring problems.

**Before you start:** A React project.

**① Vet.** Read its SKILL.md files, hooks, scripts and MCP config before you enable it, and run the [vetting checklist](#vetting-checklist).

**② Install in Claude Code.**

<sub><b>Terminal</b></sub>

```bash
npm install liquid-glass-react
```

**④ Verify.** Import it in your app and check the effect in each browser you support.

**⑤ Antigravity.** Nothing to install in Antigravity: it is not an agent plugin.

**Watch out:**

- Its displacement effect is Chromium-centric; open issues report Firefox fallback and anchoring problems.

</details>

<details>
<summary><b>al1h3n/apple-skills</b> &nbsp;·&nbsp; ⬜ Alternative &nbsp;·&nbsp; 🔵 Ports as skills</summary>

<br>

[Open the repository](https://github.com/al1h3n/apple-skills)

**What it is.** Four skills current to iOS and macOS 27 (version 26 kept); lists Antigravity.

**① Vet.** Read its SKILL.md files, hooks, scripts and MCP config before you enable it, and run the [vetting checklist](#vetting-checklist).

**② Install in Claude Code.**

<sub><b>Terminal</b></sub>

```bash
npx skills add al1h3n/apple-skills -s liquid-glass -g
```

**④ Verify.** Start a new session and check it with `/skills`; `/context` shows everything the session has loaded.

**⑤ Antigravity.** Copy its SKILL.md folders into `.agents/skills/` with the [porting recipe](#what-ports-from-a-claude-code-plugin), or use `npx skills add <owner/repo> -a antigravity`.

**Watch out:**

- Pick one HIG skill: this is an alternative to roshanjm/apple-hig-skill.

</details>

<details>
<summary><b>openai/plugins: swiftui-liquid-glass</b> &nbsp;·&nbsp; 🟨 Optional &nbsp;·&nbsp; 🔵 Ports as skills</summary>

<br>

[Open the repository](https://github.com/openai/plugins)

**What it is.** Teaches #available(iOS 26, *) fallbacks to .ultraThinMaterial.

**① Vet.** Read its SKILL.md files, hooks, scripts and MCP config before you enable it, and run the [vetting checklist](#vetting-checklist).

**② Install in Claude Code.**

<sub><b>Terminal</b></sub>

```bash
npx skills add https://github.com/openai/plugins --skill swiftui-liquid-glass
```

**④ Verify.** Start a new session and check it with `/skills`; `/context` shows everything the session has loaded.

**⑤ Antigravity.** Copy its SKILL.md folders into `.agents/skills/` with the [porting recipe](#what-ports-from-a-claude-code-plugin), or use `npx skills add <owner/repo> -a antigravity`.

</details>

<details>
<summary><b>Xcode built-in MCP (mcpbridge)</b> &nbsp;·&nbsp; 🟩 Add &nbsp;·&nbsp; 🔵 Ports as an MCP server</summary>

<br>

**What it is.** Xcode 26.3+, enabled at Settings &gt; Intelligence. Gives the agent Apple's documentation search and SwiftUI previews: the most authoritative Liquid Glass API source available.

**Before you start:** Xcode 26.3+, with its MCP enabled at Settings › Intelligence.

**① Vet.** Read its SKILL.md files, hooks, scripts and MCP config before you enable it, and run the [vetting checklist](#vetting-checklist).

**② Install in Claude Code.**

<sub><b>Terminal</b></sub>

```bash
claude mcp add --transport stdio xcode -s user -- xcrun mcpbridge
```

**④ Verify.** Open `/mcp` and confirm the server is listed; authenticate there if it uses OAuth.

**⑤ Antigravity.** Add the server to `.agents/mcp_config.json`: the command and args for a stdio server, or the URL as `serverUrl` for a remote one.

</details>

<sub><b>Also covered, with no install command in the research</b></sub>

- [**ECC liquid-glass-design (already installed)**](https://github.com/JOHNadonis/claude-code-skills/blob/main/skills/liquid-glass-design/SKILL.md): Covers .glassEffect(), GlassEffectContainer, UIGlassEffect and WidgetKit. Link is a public copy of the same skill.
- [**ykswang/apple-hig-skill**](https://github.com/ykswang/apple-hig-skill): HIG as an Agent Skill, with Python scripts to refresh it when Apple updates the HIG.
- [**PallavAg/liquid-glass-web-react**](https://github.com/PallavAg/liquid-glass-web-react): 86 stars. Applies the SVG displacement to the content itself, so it works in Chrome, Safari and Firefox. Young project.
- [**Skip: single-purpose Liquid Glass skills**](https://github.com/haider-nawaz/liquid-glass-skill): haider-nawaz, heyparsadev and romanbsd variants (forks of forks) duplicate ECC's skill.
- [**dickwu/apple-design-skill**](https://github.com/dickwu/apple-design-skill): Cross-platform UI/UX design reviewer based on Apple HIG; like other HIG skills it redistributes Apple text, so check the licence.

### Guides: Phase 5, backend and database

<sub>5 guides · open one to follow its steps</sub>

<details>
<summary><b>Supabase (agent-skills + supabase-plugin)</b> &nbsp;·&nbsp; 🟨 Pick one database &nbsp;·&nbsp; 🔵 Plugin lists Antigravity</summary>

<br>

[Open the repository](https://github.com/supabase/agent-skills) &nbsp;·&nbsp; Stars: ~2.9k (agent-skills) &nbsp;·&nbsp; Licence: Check

**What it is.** Plugin repo supabase-community/supabase-plugin, release 0.1.17 (16 Oct 2026). The plugin connects to the plain MCP URL without read-only mode, so add the server yourself for anything but a throwaway project. Even read-only mode can read every table, including auth.users, and bypasses RLS. The MCP server can generate TypeScript types from the live schema.

**Before you start:** A Supabase project and its `project_ref`.

**① Vet.** Read its SKILL.md files, hooks, scripts and MCP config before you enable it, and run the [vetting checklist](#vetting-checklist).

**② Install in Claude Code.**

<sub><b>Terminal</b></sub>

```bash
claude plugin install supabase@claude-plugins-official
```

**Or, instead:**

<sub><b>Terminal</b></sub>

```bash
claude plugin marketplace add supabase/agent-skills
claude plugin install supabase@supabase-agent-skills
claude plugin install postgres-best-practices@supabase-agent-skills
```

**③ Configure.**

<sub><b>Terminal</b></sub>

```bash
# Read-only server (recommended)
claude mcp add --scope project --transport http supabase "https://mcp.supabase.com/mcp?project_ref=<ref>&read_only=true&features=database,docs"
```

**④ Verify.** Open `/mcp` and confirm the server is listed; authenticate there if it uses OAuth.

**⑤ Antigravity.**

<sub><b>Terminal (Antigravity)</b></sub>

```bash
# installs to every agent it finds
npx plugins add supabase-community/supabase-plugin
```

**Watch out:**

- The plugin connects without read-only mode by default.
- Even read-only mode can read every table, including `auth.users`, and bypasses RLS.

</details>

<details>
<summary><b>Prisma (CLI MCP + plugin)</b> &nbsp;·&nbsp; 🟨 Pick one ORM &nbsp;·&nbsp; 🔵 MCP portable</summary>

<br>

[Open the documentation](https://claude.com/plugins/prisma) &nbsp;·&nbsp; Stars: - &nbsp;·&nbsp; Licence: Check

**What it is.** The directory plugin sets up both servers. prisma/prisma-plugin (npx plugins add prisma/prisma-plugin) adds ORM, migration and Postgres skills but has only 3 stars, so prefer the directory plugin.

**Before you start:** Prisma CLI v6.6.0+ for the local MCP server.

**① Vet.** Read its SKILL.md files, hooks, scripts and MCP config before you enable it, and run the [vetting checklist](#vetting-checklist).

**② Install in Claude Code.**

<sub><b>Terminal</b></sub>

```bash
claude plugin install prisma@claude-plugins-official
```

**Or, instead:**

<sub><b>Terminal</b></sub>

```bash
# local, Prisma CLI v6.6.0+
claude mcp add prisma npx prisma mcp
# remote
npx mcp-remote https://mcp.prisma.io/mcp
```

**④ Verify.** Open `/mcp` and confirm the server is listed; authenticate there if it uses OAuth.

**⑤ Antigravity.**

- Copy the MCP command or URL into mcp_config.json

**Watch out:**

- prisma/prisma-plugin has only 3 stars: prefer the directory plugin.

</details>

<details>
<summary><b>neondatabase/agent-skills</b> &nbsp;·&nbsp; 🟨 Pick one database &nbsp;·&nbsp; 🟢 Native Antigravity plugin</summary>

<br>

[Open the repository](https://github.com/neondatabase/agent-skills) &nbsp;·&nbsp; Stars: - &nbsp;·&nbsp; Licence: Check

**What it is.** Install from one marketplace only: the same plugin is also listed as neon@claude-plugins-official. Branch-per-feature databases make it the safest option for letting an agent run migrations.

**Before you start:** A Neon account (the standalone MCP uses OAuth).

**① Vet.** Read its SKILL.md files, hooks, scripts and MCP config before you enable it, and run the [vetting checklist](#vetting-checklist).

**② Install in Claude Code.**

<sub><b>In a Claude Code session</b></sub>

```text
/plugin marketplace add neondatabase/agent-skills
/plugin install neon-postgres@neon
```

**Or, instead:**

<sub><b>Terminal</b></sub>

```bash
# Standalone MCP; OAuth
claude mcp add --transport http neon https://mcp.neon.tech/mcp
```

**④ Verify.** Run `/plugin` and confirm it is listed under Installed. Disable it per project where you do not need it.

**⑤ Antigravity.**

<sub><b>Terminal (Antigravity)</b></sub>

```bash
agy plugin install https://github.com/neondatabase/agent-skills
```

**Watch out:**

- Install from one marketplace only: it is also listed as `neon@claude-plugins-official`.

</details>

<details>
<summary><b>firebase/agent-skills</b> &nbsp;·&nbsp; 🟨 Pick one database &nbsp;·&nbsp; 🟢 Official Antigravity plugin</summary>

<br>

[Open the repository](https://github.com/firebase/agent-skills) &nbsp;·&nbsp; Stars: - &nbsp;·&nbsp; Licence: Apache-2.0 (2nd source)

**What it is.** Antigravity has first-party support. Raw MCP: npx -y firebase-tools@latest mcp.

**Before you start:** The Firebase CLI, `firebase-tools`, for the raw MCP server.

**① Vet.** Read its SKILL.md files, hooks, scripts and MCP config before you enable it, and run the [vetting checklist](#vetting-checklist).

**② Install in Claude Code.**

<sub><b>Terminal</b></sub>

```bash
claude plugin marketplace add firebase/agent-skills
claude plugin install firebase@firebase
```

**③ Configure.** Raw MCP server, if you want it without the plugin: `npx -y firebase-tools@latest mcp`.

**④ Verify.** Run `/plugin` and confirm it is listed under Installed. Disable it per project where you do not need it.

**⑤ Antigravity.**

<sub><b>Terminal (Antigravity)</b></sub>

```bash
agy plugin install firebase@antigravity-plugins-official
npx skills add firebase/agent-skills --agent=antigravity
```

- Or: Agent pane &gt; MCP Servers &gt; Firebase &gt; Install

</details>

<details>
<summary><b>Drizzle Kit skill (drizzle-team)</b> &nbsp;·&nbsp; 🟨 Pick one ORM &nbsp;·&nbsp; 🔵 Installer asks which agent</summary>

<br>

[Open the documentation](https://orm.drizzle.team/docs/drizzle-kit-skills) &nbsp;·&nbsp; Stars: n/a &nbsp;·&nbsp; Licence: Apache-2.0 (project)

**What it is.** Ships in Drizzle Kit 1.0 RC only. rc5 consolidated rc4's 8 skills into a single drizzle skill. drizzle-kit mcp exposes migration commands.

**Before you start:** A project that can move to Drizzle Kit 1.0 RC.

**① Vet.** Read its SKILL.md files, hooks, scripts and MCP config before you enable it, and run the [vetting checklist](#vetting-checklist).

**② Install in Claude Code.**

<sub><b>Terminal</b></sub>

```bash
npm i drizzle-orm@rc
npm i -D drizzle-kit@rc
# prompts for agent and scope
npx --no-install drizzle-kit skills
```

**④ Verify.** Start a new session and check it with `/skills`; `/context` shows everything the session has loaded.

**⑤ Antigravity.**

- Choose Antigravity when the installer prompts for the agent

**Watch out:**

- The skill ships in the 1.0 RC only; rc5 merged rc4's eight skills into one.

</details>

### Guides: Phase 6, testing and elevated access

<sub>5 guides · open one to follow its steps</sub>

<details>
<summary><b>ChromeDevTools/chrome-devtools-mcp</b> &nbsp;·&nbsp; 🟩 Add &nbsp;·&nbsp; 🔵 MCP via mcp_config.json</summary>

<br>

[Open the repository](https://github.com/ChromeDevTools/chrome-devtools-mcp/) &nbsp;·&nbsp; Stars: 60.5k &nbsp;·&nbsp; Licence: Apache-2.0

**What it is.** Built by the Google Chrome team. Use the plugin route (MCP plus skills) rather than claude mcp add. --autoConnect attaches to your real, logged-in Chrome (144+), which exposes your sessions: use a separate Chrome profile. Overlaps ECC browser-qa (a workflow that calls tools like this one).

**Before you start:** Chrome; `--autoConnect` needs Chrome 144+.

**① Vet.** Read its SKILL.md files, hooks, scripts and MCP config before you enable it, and run the [vetting checklist](#vetting-checklist).

**② Install in Claude Code.**

<sub><b>In a Claude Code session</b></sub>

```text
/plugin marketplace add ChromeDevTools/chrome-devtools-mcp
/plugin install chrome-devtools-mcp@chrome-devtools-plugins
```

**④ Verify.** Run `/plugin` and confirm it is listed under Installed. Disable it per project where you do not need it.

**⑤ Antigravity.**

- Add npx -y chrome-devtools-mcp@latest to mcp_config.json

**Watch out:**

- `--autoConnect` attaches to your real, logged-in Chrome and exposes your sessions: use a separate profile.

</details>

<details>
<summary><b>microsoft/playwright-mcp</b> &nbsp;·&nbsp; 🟨 Optional &nbsp;·&nbsp; 🔵 MCP (both tools)</summary>

<br>

[Open the repository](https://github.com/microsoft/playwright-mcp)<sup>†</sup> &nbsp;·&nbsp; Stars: ~40k &nbsp;·&nbsp; Licence: Microsoft OSS

**What it is.** The README now steers coding agents to the Playwright CLI plus skills, which avoid loading large tool schemas and accessibility trees into context. Overlaps ECC e2e-testing. Skip it unless you need WebKit or Firefox runs.

**Before you start:** Node.js, for `npx`.

**① Vet.** Read its SKILL.md files, hooks, scripts and MCP config before you enable it, and run the [vetting checklist](#vetting-checklist).

**② Install in Claude Code.**

<sub><b>Terminal</b></sub>

```bash
claude mcp add playwright npx @playwright/mcp@latest
```

**④ Verify.** Open `/mcp` and confirm the server is listed; authenticate there if it uses OAuth.

**⑤ Antigravity.**

- Copy the same command and args into mcp_config.json

**Watch out:**

- Its README now steers coding agents to the Playwright CLI plus skills, which are more token-efficient.
- Skip it unless you need WebKit or Firefox runs.

</details>

<details>
<summary><b>getsentry/MobileBuildMCP</b> &nbsp;·&nbsp; 🟩 Add &nbsp;·&nbsp; 🔵 MCP (both tools)</summary>

<br>

[Open the repository](https://github.com/getsentry/MobileBuildMCP)<sup>†</sup> &nbsp;·&nbsp; Stars: 6,498 &nbsp;·&nbsp; Licence: MIT

**What it is.** Renamed from XcodeBuildMCP in v2.7.1 (23 Sep 2026). The environment variable turns off Sentry telemetry. Complements your ios-simulator-skill by adding builds and LLDB debugging.

**Before you start:** A Mac with Xcode, for iOS builds.

**① Vet.** Read its SKILL.md files, hooks, scripts and MCP config before you enable it, and run the [vetting checklist](#vetting-checklist).

**② Install in Claude Code.**

<sub><b>Terminal</b></sub>

```bash
claude mcp add MobileBuildMCP -s user -e MOBILEBUILDMCP_SENTRY_DISABLED=true -- npx -y mobilebuildmcp@latest mcp
```

**③ Configure.** `MOBILEBUILDMCP_SENTRY_DISABLED=true` in the install command turns Sentry telemetry off.

**④ Verify.** Open `/mcp` and confirm the server is listed; authenticate there if it uses OAuth.

**⑤ Antigravity.**

- Copy the command, args and env into mcp_config.json

**Watch out:**

- It was XcodeBuildMCP until v2.7.1 (23 Sep 2026): older guides use the old name.

</details>

<details>
<summary><b>mobile-next/mobile-mcp</b> &nbsp;·&nbsp; 🟨 Add if Android &nbsp;·&nbsp; 🔵 MCP (both tools)</summary>

<br>

[Open the repository](https://github.com/mobile-next/mobile-mcp)<sup>†</sup> &nbsp;·&nbsp; Stars: 9,893 &nbsp;·&nbsp; Licence: Apache-2.0

**What it is.** Version 1.0.12 (18 Oct 2026). The only pick here that covers Android.

**Before you start:** iOS simulators, Android emulators or real devices.

**① Vet.** Read its SKILL.md files, hooks, scripts and MCP config before you enable it, and run the [vetting checklist](#vetting-checklist).

**② Install in Claude Code.**

<sub><b>Terminal</b></sub>

```bash
claude mcp add mobile-mcp -- npx -y @mobilenext/mobile-mcp@latest
```

**④ Verify.** Open `/mcp` and confirm the server is listed; authenticate there if it uses OAuth.

**⑤ Antigravity.**

- Copy the command and args into mcp_config.json

</details>

<details>
<summary><b>Docker sandbox</b> &nbsp;·&nbsp; ⬜ For unattended runs &nbsp;·&nbsp; ⚪ Antigravity route not covered</summary>

<br>

**What it is.** One of the places where --dangerously-skip-permissions is acceptable.

**Before you start:** Docker.

**① Vet.** Read its SKILL.md files, hooks, scripts and MCP config before you enable it, and run the [vetting checklist](#vetting-checklist).

**② Install in Claude Code.**

<sub><b>Terminal</b></sub>

```bash
docker sandbox run claude <dir>
```

**④ Verify.** Start unattended sessions inside it, never on the host.

**⑤ Antigravity.** The research does not cover an Antigravity route for it.

</details>

<sub><b>Also covered, with no install command in the research</b></sub>

- [**Anthropic reference dev container**](https://code.claude.com/docs/en/devcontainer): Runs Claude as a non-root user behind a default-deny egress firewall.
- [**trailofbits/claude-code-devcontainer**](https://github.com/trailofbits/claude-code-devcontainer)<sup>†</sup>: Trail of Bits' published dev container for Claude Code. The devcontainer-setup plugin lives in trailofbits/skills.

### Guides: Phase 7, defects and bugs

<sub>1 guide · open one to follow its steps</sub>

<details>
<summary><b>code-review (Anthropic)</b> &nbsp;·&nbsp; 🟩 Add &nbsp;·&nbsp; ⚪ Claude Code only</summary>

<br>

**What it is.** PR review from the official marketplace. Anthropic's managed multi-agent Code Review is available on Team and Enterprise plans.

**① Vet.** Read its SKILL.md files, hooks, scripts and MCP config before you enable it, and run the [vetting checklist](#vetting-checklist).

**② Install in Claude Code.**

<sub><b>In a Claude Code session</b></sub>

```text
/plugin install code-review@claude-plugins-official
```

**④ Verify.** Run `/plugin` and confirm it is listed under Installed. Disable it per project where you do not need it.

**⑤ Antigravity.** No Antigravity route: use it from Claude Code.

**Watch out:**

- Anthropic's managed multi-agent Code Review is available on Team and Enterprise plans.

</details>

Trail of Bits' review skills install through the [trailofbits/skills guide](#guides-discovery-and-marketplaces).

### Guides: Phase 8, security

<sub>4 guides · open one to follow its steps</sub>

<details>
<summary><b>Claude Security plugin</b> &nbsp;·&nbsp; 🟩 Add (verify name) &nbsp;·&nbsp; ⚪ Claude Code + GitHub Action</summary>

<br>

[Open the repository](https://github.com/anthropics/claude-plugins-official/tree/main/plugins/claude-security)<sup>†</sup> &nbsp;·&nbsp; Stars: n/a &nbsp;·&nbsp; Licence: Anthropic

**What it is.** Scans for vulnerabilities and triages scanner findings. Since 30 Nov 2026 it also runs as a GitHub Action that posts fixes and can fail a required check (by default on CRITICAL/HIGH via fail_on). CI code first appeared in v0.13.0 (24 Nov 2026). Runs in a no-network sandbox and does not exercise the running app. Billed through an API key or cloud account, not a Pro/Max subscription.

**Before you start:** An API key or cloud account for billing; a Pro/Max subscription does not cover it.

**① Vet.** Read its SKILL.md files, hooks, scripts and MCP config before you enable it, and run the [vetting checklist](#vetting-checklist).

**② Install in Claude Code.**

<sub><b>In a Claude Code session</b></sub>

```text
/plugin install claude-security@claude-plugins-official
```

- Note: name inferred: confirm in /plugin &gt; Discover

**③ Configure.** Optional CI gate: its GitHub Action (since 30 Nov 2026) posts fixes and can fail a required check, by default on CRITICAL/HIGH findings via `fail_on`.

**④ Verify.** Run `/plugin` and confirm it is listed under Installed. Disable it per project where you do not need it.

**⑤ Antigravity.** No Antigravity route: use it from Claude Code.

**Watch out:**

- The install name is inferred: confirm it under `/plugin` › Discover.
- It runs in a no-network sandbox and does not exercise the running app.

</details>

<details>
<summary><b>anthropics/claude-code-security-review</b> &nbsp;·&nbsp; 🟦 Built in (trusted PRs) &nbsp;·&nbsp; ⚪ GitHub Action (n/a)</summary>

<br>

[Open the repository](https://github.com/anthropics/claude-code-security-review) &nbsp;·&nbsp; Stars: ~4.3k &nbsp;·&nbsp; Licence: MIT

**What it is.** The README warns the action is not hardened against prompt injection: use it only on trusted PRs. Not the same thing as ECC's security-review skill.

**Before you start:** Claude Code; GitHub Actions for the CI route.

**① Vet.** Read its SKILL.md files, hooks, scripts and MCP config before you enable it, and run the [vetting checklist](#vetting-checklist).

**② Install in Claude Code.**

<sub><b>In a Claude Code session</b></sub>

```text
/security-review
```

- Note: built into Claude Code

**③ Configure.**

<sub><b>GitHub Actions step (fragment)</b></sub>

```yaml
# GitHub Action
uses: anthropics/claude-code-security-review@main
```

**④ Verify.** Run `/security-review` on a branch with pending changes.

**⑤ Antigravity.** Nothing to install in Antigravity: it is not an agent plugin.

**Watch out:**

- The GitHub Action is not hardened against prompt injection: review trusted PRs only.
- It is not the same thing as ECC's security-review skill.

</details>

<details>
<summary><b>Semgrep plugin (semgrep mcp)</b> &nbsp;·&nbsp; 🟩 Add &nbsp;·&nbsp; 🔵 MCP portable (semgrep mcp)</summary>

<br>

[Open the documentation](https://docs.semgrep.dev/semgrep-appsec-platform/mcp) &nbsp;·&nbsp; Stars: ~683 (archived repo) &nbsp;·&nbsp; Licence: LGPL-2.1

**What it is.** The standalone semgrep/mcp repo was archived on 28 Oct 2025; ignore guides that use uvx semgrep-mcp. Platform features need a Semgrep account or token.

**Before you start:** Semgrep CLI 1.146.0+ for `semgrep mcp`; a Semgrep account or token for the hosted platform.

**① Vet.** Read its SKILL.md files, hooks, scripts and MCP config before you enable it, and run the [vetting checklist](#vetting-checklist).

**② Install in Claude Code.**

<sub><b>Terminal</b></sub>

```bash
claude plugin install semgrep@claude-plugins-official
```

**Or, instead:**

<sub><b>Terminal</b></sub>

```bash
# Semgrep CLI 1.146.0+
semgrep mcp
# Hosted AppSec Platform MCP (beta)
claude mcp add --transport http --scope user semgrep https://semgrep.dev/api/mcp
```

**④ Verify.** Open `/mcp` and confirm the server is listed; authenticate there if it uses OAuth.

**⑤ Antigravity.**

- Add semgrep mcp as a stdio server in mcp_config.json

**Watch out:**

- Ignore guides that use `uvx semgrep-mcp` from the archived semgrep/mcp repo.

</details>

<details>
<summary><b>security-guidance (Anthropic)</b> &nbsp;·&nbsp; 🟨 Optional &nbsp;·&nbsp; ⚪ Claude Code only</summary>

<br>

**What it is.** Lightweight in-session security guidance plugin.

**① Vet.** Read its SKILL.md files, hooks, scripts and MCP config before you enable it, and run the [vetting checklist](#vetting-checklist).

**② Install in Claude Code.**

<sub><b>In a Claude Code session</b></sub>

```text
/plugin install security-guidance@claude-plugins-official
```

**④ Verify.** Run `/plugin` and confirm it is listed under Installed. Disable it per project where you do not need it.

**⑤ Antigravity.** No Antigravity route: use it from Claude Code.

</details>

Trail of Bits' security skills install through the [trailofbits/skills guide](#guides-discovery-and-marketplaces).

<div align="right"><sub><a href="#table-of-contents">Back to contents ↑</a></sub></div>

---

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="assets/advanced-developer-resources/chapter-14-dark.svg">
  <source media="(prefers-color-scheme: light)" srcset="assets/advanced-developer-resources/chapter-14-light.svg">
  <img alt="Chapter 14: Caveats. What could not be verified" src="assets/advanced-developer-resources/chapter-14-light.svg" width="100%">
</picture>

## Caveats and open questions

> [!WARNING]
> - **Numbers are approximate.** Star counts come from GitHub pages and third-party trackers dated September to December 2026, and some conflict sharply (impeccable, ui-ux-pro-max, anthropics/skills). Licences marked "Check" were not confirmed from the repository's LICENSE file.
> - **One install name is inferred.** `claude-security@claude-plugins-official` comes from the plugin's path in the official repo. Confirm it under `/plugin` › Discover.
> - **Antigravity is moving fast.** Third-party guides disagree on the legacy global skills path (`~/.gemini/antigravity/skills/` versus `~/.gemini/config/skills/`). Prefer workspace `.agents/skills/` and Google's documentation.
> - **Two gaps have no product.** No verified official threat-modelling plugin and no backend-to-UI wiring plugin surfaced; the recommendations there are patterns, not products.
> - **Links marked † were built from the repository name** rather than captured from a cited page.

<div align="right"><sub><a href="#table-of-contents">Back to contents ↑</a></sub></div>

---

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="assets/advanced-developer-resources/chapter-15-dark.svg">
  <source media="(prefers-color-scheme: light)" srcset="assets/advanced-developer-resources/chapter-15-light.svg">
  <img alt="Chapter 15: FAQ. Short answers to common questions" src="assets/advanced-developer-resources/chapter-15-light.svg" width="100%">
</picture>

## Frequently asked questions

<details>
<summary><b>Can I install a Claude Code plugin directly in Antigravity?</b></summary>

<br>

Not as-is. Only its SKILL.md folders port; slash commands, Claude Code hooks and `.mcp.json` do not. Antigravity reads `mcp_config.json`, so re-enter MCP servers there. Neon and Firebase are the exceptions in this guide: they ship native Antigravity plugins. See [what ports](#what-ports-from-a-claude-code-plugin).

</details>

<details>
<summary><b>Do I need BMAD, Spec Kit, GSD or Compound Engineering?</b></summary>

<br>

Not if you keep Superpowers and ECC: they overlap heavily. Choose Spec Kit only if you want agent-neutral spec artifacts that Antigravity can read too, and then disable the overlapping Superpowers planning skills. See [phase 1](#phase-1-orchestration).

</details>

<details>
<summary><b>How should an agent install software that needs sudo for automated tests?</b></summary>

<br>

It shouldn't. Bake system packages into the dev container image or run the installs yourself, use `/sandbox` auto-allow for everyday work, and reserve `--dangerously-skip-permissions` for a container, VM, Docker sandbox or the sandbox runtime. See [elevated privileges](#elevated-privileges-the-safe-pattern).

</details>

<details>
<summary><b>Is the Supabase plugin safe on a real project?</b></summary>

<br>

Not by default: it connects without read-only mode. Add a project-scoped, read-only server yourself, and remember that even read-only mode can read every table, including `auth.users`, and bypasses RLS. See [phase 5](#phase-5-backend-database-and-ui-wiring).

</details>

<details>
<summary><b>Which security tools should I start with?</b></summary>

<br>

Native `/security-review`, the `claude-security` and `semgrep` plugins, and Trail of Bits' `insecure-defaults` and `agentic-actions-auditor`. Keep dual-use tools for authorised targets only. See [phase 8](#phase-8-security).

</details>

<details>
<summary><b>Why don't the star counts match what I see on GitHub?</b></summary>

<br>

They come from pages dated September to December 2026 and some sources conflict sharply, so every figure is approximate. Check the live repository.

</details>

<div align="right"><sub><a href="#table-of-contents">Back to contents ↑</a></sub></div>

---

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="assets/advanced-developer-resources/chapter-16-dark.svg">
  <source media="(prefers-color-scheme: light)" srcset="assets/advanced-developer-resources/chapter-16-light.svg">
  <img alt="Chapter 16: Sources and references. 118 linked sources and 9 named references" src="assets/advanced-developer-resources/chapter-16-light.svg" width="100%">
</picture>

## Sources and references

118 linked sources, each listed once under the chapter it primarily supports, plus 9 references cited by name only. Expand a chapter to open its sources.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="assets/advanced-developer-resources/sources-dark.svg">
  <source media="(prefers-color-scheme: light)" srcset="assets/advanced-developer-resources/sources-light.svg">
  <img alt="118 linked sources by type: guide 45, GitHub 38, official docs 20, directory 13, vendor blog 2; by primary chapter: repository catalogue 40, phase 5 backend 16, key findings 13, phase 4 Liquid Glass 11, Google Antigravity 8, phase 6 testing 8, eight other chapters 22." src="assets/advanced-developer-resources/sources-light.svg" width="100%">
</picture>

<details>
<summary><b>At a glance</b> · 4 sources</summary>

Supports [At a glance](#at-a-glance).

| ID | Source | Type |
|:--|:--|:--|
| S001 | [Choose a sandbox environment - Claude Code Docs](https://code.claude.com/docs/en/sandbox-environments) | Official docs |
| S006 | [Configure the sandboxed Bash tool (docs mirror)](https://doc.jarvisuni.com/claude/code/en/sandboxing) | Official docs |
| S061 | [Claude Code Sandboxing: What It Blocks and How to Enable It](https://strideaiacademy.com/blog/claude-code-sandboxing) | Guide |
| S062 | [Figma MCP Server: Setup for Claude, Cursor, VS Code](https://godofprompt.ai/best-ai-mcps/figma) | Guide |

</details>

<details>
<summary><b>Key findings</b> · 13 sources</summary>

Supports [Key findings](#key-findings).

| ID | Source | Type |
|:--|:--|:--|
| S005 | [Anthropic's marketplaces - Claude Code Docs](https://code.claude.com/docs/en/plugins/anthropic-marketplaces) | Official docs |
| S014 | [Claude Code and Figma: Set up the MCP server](https://help.figma.com/hc/en-us/articles/39888612464151-Claude-Code-and-Figma-Set-up-the-MCP-server) | Official docs |
| S042 | [semgrep/mcp (archived)](https://github.com/semgrep/mcp) | GitHub |
| S043 | [rdmgator12/awesome-claude-plugins](https://github.com/rdmgator12/awesome-claude-plugins) | GitHub |
| S063 | [Claude Code's Official Plugin Marketplace Is Here](https://www.developersdigest.tech/blog/github-trending-claude-plugins-official-2026-05-22) | Guide |
| S064 | [Semgrep MCP server: Setup for Claude Code and Codex (2026)](https://www.developersdigest.tech/mcp-servers/semgrep) | Guide |
| S065 | [How to Set Up Chrome DevTools MCP for Claude Code](https://samwize.com/2026/03/26/how-to-set-up-chrome-devtools-mcp-for-claude-code/) | Guide |
| S066 | [If you're making Supabase MCP read-only, also stop the claude.ai connector](https://dev.classmethod.jp/en/articles/claude-code-supabase-mcp-read-only-connector/) | Guide |
| S067 | [Xcode MCP Servers Compared (2026): MobileBuildMCP, Apple's mcpbridge and more](https://macbox.build/guides/xcode-mcp-servers/) | Guide |
| S068 | [Google Antigravity Rules, Skills, and Workflows Explained](https://iceberglakehouse.com/posts/2026-03-context-google-antigravity/) | Guide |
| S069 | [/security-review command: security audits in Claude Code](https://claude-codex.fr/en/advanced/security-review/) | Guide |
| S070 | [Best Claude Skills for UI/UX, Website and Frontend Design: 8 Tested](https://agentcraft.dev/en/blog/claude-design-skills-tested/) | Guide |
| S071 | [impeccable Plugin for Claude Code by pbakaus](https://claudeskills.info/plugins/pbakaus/impeccable/impeccable/) | Directory |

</details>

<details>
<summary><b>Repository catalogue</b> · 40 sources</summary>

Supports [Repository catalogue](#repository-catalogue).

| ID | Source | Type |
|:--|:--|:--|
| S012 | [Firebase agent skills](https://firebase.google.com/docs/ai-assistance/agent-skills) | Official docs |
| S019 | [Drizzle agent skills (SingleStore docs path)](https://orm.drizzle.team/docs/singlestore/drizzle-kit-skills) | Official docs |
| S023 | [anthropics/skills](https://github.com/anthropics/skills) | GitHub |
| S024 | [anthropics/knowledge-work-plugins](https://github.com/anthropics/knowledge-work-plugins) | GitHub |
| S025 | [anthropics/claude-code-security-review](https://github.com/anthropics/claude-code-security-review) | GitHub |
| S028 | [trailofbits/skills-curated](https://github.com/trailofbits/skills-curated) | GitHub |
| S029 | [ChromeDevTools/chrome-devtools-mcp](https://github.com/ChromeDevTools/chrome-devtools-mcp/) | GitHub |
| S030 | [figma/mcp-server-guide](https://github.com/figma/mcp-server-guide/) | GitHub |
| S031 | [pbakaus/impeccable](https://github.com/pbakaus/impeccable) | GitHub |
| S032 | [mfairchild365/a11y-agent-kit](https://github.com/mfairchild365/a11y-agent-kit) | GitHub |
| S033 | [roshanjm/apple-hig-skill](https://github.com/roshanjm/apple-hig-skill) | GitHub |
| S034 | [dpearson2699/swift-ios-skills](https://github.com/dpearson2699/swift-ios-skills) | GitHub |
| S035 | [xenitV1/liquid-glass-skill](https://github.com/xenitv1/liquid-glass-skill) | GitHub |
| S036 | [supabase/agent-skills](https://github.com/supabase/agent-skills) | GitHub |
| S038 | [neondatabase/agent-skills](https://github.com/neondatabase/agent-skills) | GitHub |
| S041 | [EveryInc/compound-engineering-plugin](https://github.com/everyinc/compound-engineering-plugin) | GitHub |
| S072 | [Claude Plugins Official - Claude Code Plugin](https://www.aitmpl.com/plugins/claude-plugins-official/) | Directory |
| S073 | [skills (anthropics): Claude Skills Repo](https://claudeskillsgithub.com/repositories/anthropic-skills) | Directory |
| S074 | [Claude Skills GitHub: 9 Best Repos (2026) and Safety Checks](https://www.epifive.com/blog/best-claude-skills-github-repos) | Guide |
| S075 | [Claude Skills GitHub Repositories: Public References and Community Resources](https://www.verdent.ai/guides/claude-skills-github-repository) | Guide |
| S076 | [trailofbits/skills Plugins](https://claudemarketplaces.com/plugins/trailofbits-skills) | Directory |
| S077 | [Claude Code Security Review in GitHub Actions: Setup Guide](https://www.testmuai.com/blog/claude-code-security-review-github-action/) | Guide |
| S078 | [Claude Code Security Review GitHub Action: 2026 Setup Guide](https://avinashsangle.com/blog/claude-code-security-review-github-actions) | Guide |
| S079 | [Code Security MCP Servers: Snyk, SonarQube, Semgrep, Trivy, CodeQL and beyond](https://chatforest.com/reviews/code-security-mcp-servers/) | Guide |
| S080 | [Semgrep MCP Server - Setup, Use Cases & Examples](https://growthengineer.ai/mcp-servers/semgrep) | Guide |
| S081 | [Chrome DevTools MCP Complete Guide](https://dashen-tech.com/en/dev-tools/chrome-devtools-mcp-guide/) | Guide |
| S082 | [55 Things to Install in Claude Before 2027](https://shwetacreates.substack.com/p/55-things-to-install-in-claude-before) | Guide |
| S083 | [Chrome DevTools MCP: Uses, Setup and Alternatives](https://houtini.com/articles/chrome-devtools-mcp-ai-powered-website-debugging/) | Guide |
| S084 | [Building iOS Apps with AI Agents: The Practitioner's Guide](https://blakecrosley.com/guides/ios-agent-development) | Guide |
| S085 | [Native iOS and Android Recipes](https://developertoolkit.ai/en/cookbook/mobile-development/native-ios-android/) | Guide |
| S086 | [How to set up the Figma MCP server with Claude Code](https://dev.to/elmamoune7/how-to-set-up-the-figma-mcp-server-with-claude-code-and-get-code-that-matches-your-design-52mm) | Guide |
| S087 | [impeccable Skill for Claude Code & Codex: Design Review](https://open-design.ai/skills/impeccable/) | Directory |
| S088 | [9 Best UI Skills for Claude Code in 2026 (I Tested Them All)](https://medium.com/@hii_mohit/9-best-ui-skills-for-claude-code-in-2026-i-tested-them-all-58fe42809376) | Guide |
| S089 | [Liquid Glass React libraries compared (2026)](https://liquidglassdesign.com/blog/liquid-glass-react-libraries) | Guide |
| S090 | [Supabase MCP Server: Setup, and What Read-Only Mode Doesn't Stop (2026)](https://fastero.com/blog/supabase-mcp-server) | Guide |
| S091 | [Google teaches AI coding agents to wire Analytics into iOS and Android apps](https://ppc.land/google-teaches-ai-coding-agents-to-wire-analytics-into-ios-and-android-apps/) | Guide |
| S092 | [Spec-Driven Development with Claude Code: A Guided Tutorial](https://www.datacamp.com/tutorial/spec-driven-development-with-claude-code) | Guide |
| S093 | [BMAD Method with Claude Code, the complete guide to v6 and V7](https://pasqualepillitteri.it/en/news/171/bmad-framework-claude-code-agile-development) | Guide |
| S094 | [BMAD vs Spec Kit vs OpenSpec: Choosing Your AI Framework](https://reenbit.com/bmad-vs-spec-kit-vs-openspec-choosing-your-spec-driven-ai-framework/) | Guide |
| S095 | [BMAD vs Spec Kit vs OpenSpec: Which Fits Your Project Size](https://www.stephanmiller.com/bmad-spec-kit-superpowers-openspec-which-agent-skill-framework-fits-your-project-size/) | Guide |

</details>

<details>
<summary><b>Google Antigravity</b> · 8 sources</summary>

Supports [Google Antigravity](#google-antigravity-how-plugins-load).

| ID | Source | Type |
|:--|:--|:--|
| S008 | [Plugins \| Google Antigravity Docs](https://antigravity.google/docs/plugins?tab=cli) | Official docs |
| S009 | [Features - Antigravity CLI](https://antigravity.google/docs/cli/features/?authuser=46&hl=it) | Official docs |
| S010 | [Build plugins \| Google Antigravity Docs](https://antigravity.google/docs/build-plugins/) | Official docs |
| S011 | [Integrate Firebase services using AI assistance](https://firebase.google.com/docs/ai-assistance/build-with-ai) | Official docs |
| S058 | [rmyndharis/antigravity-skills](https://github.com/rmyndharis/antigravity-skills) | GitHub |
| S096 | [Which Antigravity skills are worth installing in 2026?](https://www.firecrawl.dev/blog/antigravity-skills) | Guide |
| S097 | [How to install SKILL.md skills in Google Antigravity](https://dev.to/sazerfenor/how-to-install-skillmd-skills-in-google-antigravity-and-5-worth-trying-first-5ei0) | Guide |
| S098 | [The Ultimate Guide to AI Agent Skills - Antigravity Skills](https://antigravityskills.com/docs/what-is-antigravity-skills) | Directory |

</details>

<details>
<summary><b>Phase 1 · Orchestration</b> · 1 source</summary>

Supports [Phase 1 · Orchestration](#phase-1-orchestration).

| ID | Source | Type |
|:--|:--|:--|
| S044 | [shanraisshan/claude-code-best-practice](https://github.com/shanraisshan/claude-code-best-practice) | GitHub |

</details>

<details>
<summary><b>Phase 2 · UI design</b> · 3 sources</summary>

Supports [Phase 2 · UI design](#phase-2-ui-design-and-front-end).

| ID | Source | Type |
|:--|:--|:--|
| S045 | [wilwaldon/Claude-Code-Frontend-Design-Toolkit](https://github.com/wilwaldon/Claude-Code-Frontend-Design-Toolkit) | GitHub |
| S099 | [How to set up the Figma MCP server (Claude Code, Cursor, VS Code, Codex)](https://dev.to/pluginstackai/how-to-set-up-the-figma-mcp-server-claude-code-cursor-vs-code-codex-4d3h) | Guide |
| S100 | [impeccable - Claude Code Skill](https://vibehackers.io/claude-code/skills/impeccable-pbakaus-9) | Directory |

</details>

<details>
<summary><b>Phase 3 · UX and accessibility</b> · 3 sources</summary>

Supports [Phase 3 · UX and accessibility](#phase-3-ux-and-accessibility).

| ID | Source | Type |
|:--|:--|:--|
| S046 | [JuanAn-WD/a11y-skills-toolkit](https://github.com/JuanAn-WD/a11y-skills-toolkit) | GitHub |
| S047 | [xrnavigation/web-a11y-plugin](https://github.com/xrnavigation/web-a11y-plugin) | GitHub |
| S048 | [masuP9/a11y-specialist-skills](https://github.com/masuP9/a11y-specialist-skills/) | GitHub |

</details>

<details>
<summary><b>Phase 4 · Liquid Glass</b> · 11 sources</summary>

Supports [Phase 4 · Liquid Glass](#phase-4-liquid-glass-native-and-web).

| ID | Source | Type |
|:--|:--|:--|
| S049 | [JOHNadonis/claude-code-skills: liquid-glass-design SKILL.md](https://github.com/JOHNadonis/claude-code-skills/blob/main/skills/liquid-glass-design/SKILL.md) | GitHub |
| S050 | [ykswang/apple-hig-skill](https://github.com/ykswang/apple-hig-skill) | GitHub |
| S051 | [al1h3n/apple-skills](https://github.com/al1h3n/apple-skills) | GitHub |
| S052 | [haider-nawaz/liquid-glass-skill](https://github.com/haider-nawaz/liquid-glass-skill) | GitHub |
| S053 | [heyparsadev/liquid-glass-skill](https://github.com/heyparsadev/liquid-glass-skill) | GitHub |
| S054 | [romanbsd/liquid-glass-skill](https://github.com/romanbsd/liquid-glass-skill) | GitHub |
| S055 | [rdev/liquid-glass-react](https://github.com/rdev/liquid-glass-react) | GitHub |
| S056 | [rdev/liquid-glass-react: open issues](https://github.com/rdev/liquid-glass-react/issues) | GitHub |
| S057 | [PallavAg/liquid-glass-web-react](https://github.com/PallavAg/liquid-glass-web-react) | GitHub |
| S101 | [swiftui-liquid-glass (agent skill listing)](https://mcpservers.org/agent-skills/openai/swiftui-liquid-glass) | Directory |
| S102 | [Xcode MCP: Let AI Agents Build Your iOS App](https://icommunity.com.tr/en/blog/xcode-mcp) | Guide |

</details>

<details>
<summary><b>Phase 5 · Backend and wiring</b> · 16 sources</summary>

Supports [Phase 5 · Backend and wiring](#phase-5-backend-database-and-ui-wiring).

| ID | Source | Type |
|:--|:--|:--|
| S007 | [Prisma - Claude plugin directory](https://claude.com/plugins/prisma) | Official docs |
| S013 | [Firebase MCP server](https://firebase.google.com/docs/ai-assistance/mcp-server) | Official docs |
| S016 | [Set up Neon in Claude Code - Neon Docs](https://neon.com/docs/ai/agent-setup/claude-code) | Official docs |
| S017 | [Supabase Plugin for AI Coding Agents](https://supabase.com/docs/guides/ai-tools/plugins) | Official docs |
| S018 | [Drizzle agent skills](https://orm.drizzle.team/docs/drizzle-kit-skills) | Official docs |
| S020 | [Drizzle ORM - next gen TypeScript ORM](https://orm.drizzle.team/) | Official docs |
| S021 | [AI Agents Know About Supabase. They Don't Always Use It Right.](https://supabase.com/blog/supabase-agent-skills) | Vendor blog |
| S022 | [Announcing Prisma's MCP Server: Vibe Code with Prisma Postgres](https://www.prisma.io/blog/announcing-prisma-s-mcp-server-vibe-code-with-prisma-postgres) | Vendor blog |
| S037 | [supabase-community/supabase-plugin](https://github.com/supabase-community/supabase-plugin) | GitHub |
| S039 | [prisma/prisma-plugin](https://github.com/prisma/prisma-plugin) | GitHub |
| S040 | [firebase/agent-skills: Antigravity setup reference](https://github.com/firebase/agent-skills/blob/main/skills/firebase-basics/references/setup/antigravity.md) | GitHub |
| S060 | [Neon guide: Claude Code MCP with Neon](https://raw.githubusercontent.com/neondatabase/website/refs/heads/main/content/guides/claude-code-mcp-neon.md) | GitHub |
| S103 | [How to set up the Supabase MCP server safely](https://dev.to/pluginstackai/how-to-set-up-the-supabase-mcp-server-safely-claude-code-cursor-codex-vs-code-16hh) | Guide |
| S104 | [How to connect Supabase MCP to Claude Code](https://mcp1.com/blog/supabase-mcp-claude-code) | Guide |
| S105 | [Supabase MCP for Claude Code: A Read-Only, One-Project Setup](https://dev.to/juholee/supabase-mcp-for-claude-code-a-read-only-one-project-setup-in-2-minutes-3ha) | Guide |
| S106 | [Prisma MCP](https://lobehub.com/mcp/prisma-mcp) | Directory |

</details>

<details>
<summary><b>Phase 6 · Testing and elevated access</b> · 8 sources</summary>

Supports [Phase 6 · Testing and elevated access](#phase-6-testing-and-elevated-access).

| ID | Source | Type |
|:--|:--|:--|
| S002 | [Configure the sandboxed Bash tool - Claude Code Docs](https://code.claude.com/docs/en/sandboxing) | Official docs |
| S003 | [Choose a permission mode - Claude Code Docs](https://code.claude.com/docs/en/permission-modes) | Official docs |
| S004 | [Development containers - Claude Code Docs](https://code.claude.com/docs/en/devcontainer) | Official docs |
| S026 | [trailofbits/skills](https://github.com/trailofbits/skills) | GitHub |
| S027 | [trailofbits/skills (README)](https://github.com/trailofbits/skills?tab=readme-ov-file) | GitHub |
| S107 | [Mobile MCP servers compared: iOS, Android and TV](https://vibeview.io/compare/mobile-mcp-servers/) | Guide |
| S108 | [Claude Code Sandbox: /sandbox, Docker and Cloud VMs](https://opencomputer.dev/blog/claude-code-sandbox/) | Guide |
| S109 | [Claude Code Sandbox: Run --dangerously-skip-permissions Safely](https://replicas.dev/resources/claude-code-sandbox) | Guide |

</details>

<details>
<summary><b>Phase 7 · Defects</b> · 2 sources</summary>

Supports [Phase 7 · Defects](#phase-7-defects-and-bugs).

| ID | Source | Type |
|:--|:--|:--|
| S110 | [Trail of Bits Skills Marketplace](https://www.mintlify.com/trailofbits/skills/introduction) | Directory |
| S111 | [trailofbits marketplace](https://www.claudepluginhub.com/marketplaces/trailofbits-trailofbits) | Directory |

</details>

<details>
<summary><b>Phase 8 · Security</b> · 6 sources</summary>

Supports [Phase 8 · Security](#phase-8-security).

| ID | Source | Type |
|:--|:--|:--|
| S015 | [Connect AI agents to Semgrep AppSec Platform (beta)](https://docs.semgrep.dev/semgrep-appsec-platform/mcp) | Official docs |
| S112 | [Using Claude's Security Review Skill In Claude Code](https://asecurityguru.com/using-claudes-security-review-skill-in-claude-code/) | Guide |
| S113 | [Claude Security GitHub Action 2026: Scan Every Pull Request](https://ailearningguides.com/claude-security-github-action-pull-request-scanning/) | Guide |
| S114 | [Secure Vibe Coding is Possible](https://charlesjones.dev/blog/semgrep-ai-assisted-development-security-scanning) | Guide |
| S115 | [Semgrep MCP Server: 7 Tools Inside the Scanner (2026)](https://www.oodle.ai/guides/mcp/semgrep) | Guide |
| S116 | [Semgrep MCP: Complete Guide (2026)](https://mcp.directory/blog/semgrep-mcp-complete-guide-2026) | Directory |

</details>

<details>
<summary><b>Vetting checklist</b> · 2 sources</summary>

Supports [Vetting checklist](#vetting-checklist).

| ID | Source | Type |
|:--|:--|:--|
| S059 | [dickwu/apple-design-skill](https://github.com/dickwu/apple-design-skill) | GitHub |
| S117 | [How to Use Claude x Supabase MCP](https://www.clauder-navi.com/en/claude-supabase-mcp) | Guide |

</details>

<details>
<summary><b>Caveats</b> · 1 source</summary>

Supports [Caveats](#caveats-and-open-questions).

| ID | Source | Type |
|:--|:--|:--|
| S118 | [How to Install Skills for Google Antigravity](https://agentskill.sh/antigravity) | Directory |

</details>

#### Named without a link

The research cited these by name without capturing a page. Search for them by name if you need the original.

| Reference | What it supports | Chapter |
|:--|:--|:--|
| aftergradient.com | GSD archive and move to open-gsd/gsd-core | [Phase 1 · Orchestration](#phase-1-orchestration) |
| skillstested.com | GSD archive date and 64,696-star count | [Phase 1 · Orchestration](#phase-1-orchestration) |
| SDD Observatory | open-gsd/gsd-core at about 10.4k stars | [Phase 1 · Orchestration](#phase-1-orchestration) |
| Uvik Software, SDD Benchmark 2026 | BMAD token split on 50 production Python tickets | [Phase 1 · Orchestration](#phase-1-orchestration) |
| zivtech/accessibility-skills README | Automated checkers find roughly 30-40% of WCAG issue types | [Phase 3 · UX and accessibility](#phase-3-ux-and-accessibility) |
| Zivtech services page | 57% axe-core detection rate | [Phase 3 · UX and accessibility](#phase-3-ux-and-accessibility) |
| microsoft/playwright-mcp README | Recommends the CLI plus skills for coding agents | [Phase 6 · Testing and elevated access](#phase-6-testing-and-elevated-access) |
| Semgrep release notes, September 2025 | semgrep mcp subcommand added to the CLI | [Key findings](#key-findings) |
| Google 'workflows to skills' migration guide | Replacing retired Antigravity Workflows | [Google Antigravity](#google-antigravity-how-plugins-load) |

<div align="right"><sub><a href="#table-of-contents">Back to contents ↑</a></sub></div>

---

<div align="center">

<sub>Research snapshot 4 December 2026 &nbsp;·&nbsp; Star counts approximate &nbsp;·&nbsp; Verify links marked † before relying on them</sub>

<br>

<a href="#advanced-developer-resources">Back to top ↑</a>

</div>
