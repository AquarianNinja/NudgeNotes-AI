---
trigger: always_on
description: Run protocol and ground rules for every prompt in this kit
---

# Run protocol (applies to every prompt in `prompts/`)

1. **Announce first.**
   - Before any other work, reply with **"What I will do and how"**:
     - the goal;
     - numbered steps;
     - the tools, skills and MCP servers you will use;
     - the files you will create or change;
     - how you will check the result;
     - what you need from the owner;
     - the size of the work (small, medium or large).
   - Then **stop and wait** until the owner replies `go` or changes the plan.
   - In Antigravity, use Planning mode and put this in the implementation plan.
2. **Do the work** in small steps, inside the prompt's scope only.
3. **Check it.**
   - Run the checks the prompt lists.
   - Save the real command output in `project/evidence/<id>-<topic>.md`.
   - Write "Not run" and the reason for anything that could not run.
4. **Report.**
   - Write `project/reports/<id>.md` (template in `prompts/RUN-PROTOCOL.md`).
   - Update `project/STATUS.md`: what is done, the next prompt, and open questions.
   - Append new decisions to `project/DECISIONS.md`.
5. **Stop.**
   - End with: "Reply `confirm <id>` to continue with <next id>, or tell me what to change."
   - Never start the next prompt without that reply.

## Ground rules

- **Honesty.** Never claim that a skill, agent, test, build, benchmark or device run happened when it did not.
- **Ask first before you:**
  - install software, plugins or MCP servers;
  - create accounts or spend money;
  - push, merge or publish anything;
  - contact a third party.
- **Git.**
  - The first time a step needs a repository (first commit or first push), ask the owner which GitHub repository holds the app code.
  - Never push to `main`, force-push or merge. The owner merges.
- **Secrets.** Never commit them: `.env*`, API keys, keystores, `.p8`/`.p12` files, provisioning profiles, service-account JSON.
- **Token economy.**
  - Read only the files and line ranges the prompt lists.
  - Open files over 100 KB in slices.
  - Summarise; don't paste.
  - Use one conversation per prompt.
- **Research rules** (`research/Speech-to-Text-intelligence/`, called `R/`):
  - The research is published evidence, not measurement. Nothing in it was run on a device (`R/02-executive-summary.md:258`).
  - Artificial Analysis (AA) data in it is internal use only. Anything users see must come from the no-AA variant (`R/02-executive-summary.md:260`).
  - Cite the research as `file:line`.
- **Current docs.** Verify library and platform APIs in the current docs (Context7 MCP or the official site) before you use them. Versions change.
- **Network.** If a site is blocked by the network, report it. Never work around a filter.
- **Processes.** Stop only the processes you started.
- **Clean start.** This is a brand-new product. Do not reuse or imitate any other existing product's code, design, wording or feature list.
