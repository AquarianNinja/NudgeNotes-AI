# Decisions log (append-only)

Format: `D-<nnn> · <date> · <decision> · <who decided> · <prompt id> · <source or reason>`. Never edit an old line. A new decision supersedes an old one by naming it.

## Decisions made before Draft 1 (P1.1 asks the owner to confirm them)

- D-001 · 2026-12-14 · Build a new AI meeting-notes mobile app from scratch, based on the speech-to-text research in `research/`. No other product's code, design or feature list is reused · owner · pre-kit · owner request
- D-002 · 2026-12-14 · Platforms: Android and iPhone, with the same features on both. Tablet layouts are decided in P1.2 · owner · pre-kit · owner request
- D-003 · 2026-12-14 · Look: Apple-style ("liquid glass") on both Android and iPhone · owner · pre-kit · owner answer
- D-004 · 2026-12-14 · Stack: Expo / React Native, TypeScript · owner · pre-kit · owner answer
- D-005 · 2026-12-14 · Delivery: Draft 1 has 5 phases (planning, UI/UX, development, testing, defects and security). Each prompt announces its plan, waits for `go`, and stops for `confirm`. Draft 2 starts only on the owner's confirmation · owner · pre-kit · owner request
- D-006 · 2026-12-14 · The agent asks which GitHub repository holds the app code when a step first needs it · owner · pre-kit · owner answer
