# Toolkit: which framework, skill or MCP server does which job

P1.1 checks what is installed and connected, and asks the owner before installing anything. Every prompt names the tools it wants. If a tool is missing, use the fallback and say so in the report.

## Frameworks (install once per machine or project, with the owner's approval)

| Framework | What it is for here | Install for Antigravity (verify on the day) |
|---|---|---|
| **Superpowers** (github.com/obra/superpowers) | Strategy and planning, and disciplined execution: `brainstorming`, `writing-plans`, `executing-plans`, `subagent-driven-development`, `dispatching-parallel-agents`, `test-driven-development`, `systematic-debugging`, `requesting-code-review`, `verification-before-completion` | `agy plugin install https://github.com/obra/superpowers` |
| **BAMA** (github.com/daveebbelaar/bama) | The UI and UX method. Plan skills: `app-brief`, `research`, `user-stories`. Design skills: `ux-design`, `design-system`, `design-kit`, `layout-grid`, `design-from-app`, `app-icon`, `mac-design` (Liquid Glass principles). Ship skills: `build-and-verify` (snapshot every page in light and dark mode), `improve-loop` (one story per commit). Its Swift code skills do not apply to a React Native app | `npx skills@latest add daveebbelaar/bama` (choose the Antigravity target if asked), or copy the needed skill folders into `.agents/skills/` |
| **ECC** (github.com/affaan-m/ECC) | Writing and updating code: `/plan`, `/tdd`, `/build-fix`, `/code-review`, `/refactor-clean`, `/update-docs`, `/security-review`, `/security-scan`; reviewer agents (for example `typescript-reviewer`); multi-agent `/multi-plan`, `/multi-execute`, `/multi-frontend`, `/multi-backend`, `/multi-workflow`. List the installed names first, because they change between releases | `npx ecc-universal@2.2.3 install --profile minimal --target antigravity`. It installs project-local rules, workflows, skills and agents into `.agents/` |
| **Expo agent skills** (already in `.agents/skills/`; source and commit in `skills-lock.json`) | Expo and React Native: `expo-overview`, `expo-project-structure`, `expo-router`, `expo-ui`, `expo-native-ui`, `expo-design-system`, `expo-animation`, `expo-module`, `expo-dev-client`, `expo-data-fetching`, `eas-workflows`, `eas-app-stores`, `eas-update`, `eas-observe`, `eas-simulator`, `eas-hosting` and more | Already present. Antigravity discovers `.agents/skills/<name>/SKILL.md` |

## Job map

| Job | First choice | Also useful | Fallback |
|---|---|---|---|
| Strategy and planning (Phase 1) | Superpowers `brainstorming` and `writing-plans` | ECC `/plan` and `/multi-plan`; BAMA `app-brief`, `research`, `user-stories` | Write the plan by hand in the same structure |
| UI and UX (Phase 2) | BAMA design skills | Expo `expo-ui`, `expo-native-ui`, `expo-design-system`, `expo-router`, `expo-animation`; any ECC frontend, accessibility, motion or Liquid Glass skills that are installed | Apple Human Interface Guidelines and Material guidance |
| Writing and updating code (Phase 3) | ECC `/tdd`, `/build-fix`, `/code-review`, `/refactor-clean` | Superpowers `subagent-driven-development` and `systematic-debugging`; Expo `expo-module`, `expo-dev-client`, `expo-data-fetching` | Plain test-first work |
| Writing tests (Phase 4) | Superpowers `test-driven-development`; ECC TDD workflow and `/eval` | Jest with React Native Testing Library; Maestro for mobile end-to-end tests; mobile-mcp; Playwright MCP for any web parts | Hand-written test plans |
| Bug and defect hunting, as a swarm (Phase 5) | Antigravity Agent Manager: several agents in parallel, one lens each | ECC `/multi-workflow` and `/multi-execute`; Superpowers `dispatching-parallel-agents`; custom subagents in `.agents/agents/` | Run the lenses one after another |
| Security (Phase 5) | ECC `/security-review` and `/security-scan` | Semgrep MCP; the OWASP MASVS and MASTG checklists; dependency audit; secret scan | Manual checklist |
| Current library docs (all phases) | Context7 MCP | An Expo MCP server, if one is offered; the official docs | Official docs |
| GitHub (Phase 3 onward) | GitHub MCP | `git` and the `gh` CLI | — |

## MCP servers to look for (P1.1 lists what is connected)

| Server | Use | Needed by |
|---|---|---|
| GitHub | Repository, branches, pull requests, issues | P2.3 (first commit), P3.7 |
| Context7 | Current docs for Expo, React Native and libraries | All phases |
| Expo (if available) | EAS builds and docs | P2.5, P3.7 |
| Maestro, or mobile-mcp | Driving emulators and devices for end-to-end tests | P2.5, P4.3, P5.2–P5.3 |
| Playwright | Any web pages (privacy policy, admin) | P4.3 (optional) |
| Semgrep | Static security scan | P5.1 |
| Sequential Thinking, Memory | Long planning, and carrying context between conversations | Phase 1 (optional) |
| Figma (optional) | Design handoff, if the owner uses Figma | Phase 2 (optional) |

Never install or connect a server without the owner's `go`. Record what is available in `project/TOOLING.md`.
