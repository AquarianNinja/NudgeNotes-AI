---
description: Run the next prompt in the build sequence (reads project/STATUS.md)
---

1. Read `project/STATUS.md`. Find "Next prompt" and its file path.
2. If the previous prompt's report says "blocked", or the owner has not confirmed it, stop and say what is missing.
3. Read that prompt file, and follow it under the run protocol (`.agents/rules/00-run-protocol.md`). Start with the "What I will do and how" announcement, then wait for `go`.
