# Run protocol: full version with templates

The short version is always loaded from `.agents/rules/00-run-protocol.md`. This file adds the templates and the rules for parallel work and drafts.

## The cycle for every prompt

```
announce ──► owner: "go" ──► work ──► check ──► report ──► owner: "confirm <id>" ──► next prompt
   ▲                                                         │
   └──────────── owner: "change …" (re-announce) ◄───────────┘
```

## 1. Announcement template (reply before any work)

```markdown
## <id> · <title>: what I will do and how
**Goal:** <one sentence>
**Steps:** 1. … 2. … 3. …
**Tools:** <skills, frameworks, MCP servers; say which are not installed>
**Files I will create or change:** …
**How I will check it:** <commands, tests, screenshots>
**I need from you:** <decisions, accounts, devices; or "nothing">
**Size:** small | medium | large
Reply `go` to start, or tell me what to change.
```

## 2. Report template (`project/reports/<id>.md`)

```markdown
# <id> · <title>: report
Date · Draft <n> · Result: done | partly done | blocked
## Delivered (files, with one line each)
## Evidence (links to project/evidence/*)
## Not done, and why
## Decisions needed from the owner (numbered, with options and a recommendation)
## Risks and notes for later prompts
## Next: <next id>. Reply `confirm <id>` to continue.
```

## 3. `project/STATUS.md`

Update it at the end of every prompt:
- current draft;
- last prompt done;
- next prompt;
- open questions;
- the app repository, once known;
- how to resume.

A fresh conversation must be able to continue from it alone.

## 4. `project/DECISIONS.md`

Append-only. One line per decision: `D-<nnn> · <date> · <decision> · <who decided> · <prompt id> · <source or reason>`.

Never rewrite an old decision. Add a new one that supersedes it.

## 5. Evidence (`project/evidence/<id>-<topic>.md`)

Each evidence file holds:
- the command;
- the date;
- the device or emulator, and the build;
- the raw output (you may trim with `…`, but never edit it);
- the result.

Screenshots go in `project/evidence/screens/`.

## 6. Parallel work ("swarm")

Use parallel agents when a prompt says so: screen groups in P2.4, and the defect hunts in P5.2 and P5.3.

1. Split the work by file ownership. Each agent owns its own folders and nothing else.
2. Give each reviewer one lens, for example visual, accessibility, copy, states, security or performance.
3. Merge the results one at a time. Run the typecheck and tests between merges.
4. A second agent must confirm every finding before it is fixed. Drop findings it cannot reproduce.
5. If no parallel feature is available, run the same lenses one after another, and say so in the report.

## 7. Fixes

- Fix a blocker inside the current prompt, after the owner says `go` to the fix list.
- Log everything else in `project/BACKLOG.md`, with its severity and the prompt that found it.

## 8. Drafts

- Draft 1 is complete when P5.5 is confirmed.
- P5.5 writes the improved prompt set for Draft 2 into `prompts/draft-2/`.
- Draft 2 starts only when the owner says so. Every later draft works the same way.
