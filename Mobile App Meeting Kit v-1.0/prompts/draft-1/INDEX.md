# Draft 1: prompt sequence (26 prompts, 5 phases)

Run the prompts in order, one conversation per prompt (`/next` does this).
- Each prompt announces "what I will do and how", waits for `go`, does the work, reports, and waits for `confirm <id>`.
- **Draft 1 is complete when P5.5 is confirmed.** Draft 2 starts only when the owner says so.

| # | ID | Prompt | Delivers | Size | Owner input |
|---:|---|---|---|---|---|
| | | **Phase 1: Planning** | | | |
| 1 | P1.1 | [Kickoff and toolkit check](1-planning/P1.1-kickoff-and-toolkit.md) | Confirmed decisions, `TOOLING.md`, install plan | small | confirm decisions; approve installs |
| 2 | P1.2 | [Product brief and scope](1-planning/P1.2-product-brief-and-scope.md) | `BRIEF.md`, `FEATURES.md` | medium | answers to ≤ 8 questions |
| 3 | P1.3 | [Speech and AI decisions](1-planning/P1.3-speech-and-ai-decisions.md) | `decisions/SPEECH-AND-AI.md` | medium | pick each lane |
| 4 | P1.4 | [Architecture and stack](1-planning/P1.4-architecture-and-stack.md) | `ARCHITECTURE.md`, ADRs | medium | pick the backend |
| 5 | P1.5 | [Delivery plan and backlog](1-planning/P1.5-delivery-plan-and-backlog.md) | `PLAN.md`, `STORIES.md`, `TEST-STRATEGY.md` | medium | approve the plan and any prompt edits |
| | | **Phase 2: UI/UX** | | | |
| 6 | P2.1 | [UX flows and screen map](2-ui-ux/P2.1-ux-flows-and-screen-map.md) | `design/SCREENS.md`, `FLOWS.md` | medium | pick the navigation model |
| 7 | P2.2 | [Design system](2-ui-ux/P2.2-design-system.md) | `design/DESIGN-SYSTEM.md` | medium | pick accent, type, icons |
| 8 | P2.3 | [App scaffold and navigation](2-ui-ux/P2.3-app-scaffold-and-navigation.md) | Running app shell (first commit) | medium | **which GitHub repo** |
| 9 | P2.4 | [All screens](2-ui-ux/P2.4-screens.md) | Every screen on sample data | large | — |
| 10 | P2.5 | [UI review and preview build](2-ui-ux/P2.5-ui-review-and-preview-build.md) | Gallery, fixes, preview builds | medium | review; install |
| | | **Phase 3: Development** | | | |
| 11 | P3.1 | [Data layer and flows](3-development/P3.1-data-layer-and-flows.md) | Flows on mock data | large | — |
| 12 | P3.2 | [Audio capture and speech spike](3-development/P3.2-audio-capture-and-speech-spike.md) | Capture module, measured model numbers | large | devices; confirm model |
| 13 | P3.3 | [On-device speech and native features](3-development/P3.3-on-device-speech-and-native-features.md) | On-device features | large | — |
| 14 | P3.4 | [Backend and API](3-development/P3.4-backend-and-api.md) | Backend, OpenAPI | large | vendor keys for testing |
| 15 | P3.5 | [App–backend integration](3-development/P3.5-app-backend-integration.md) | App on the real API | medium | — |
| 16 | P3.6 | [Hosting and environments](3-development/P3.6-hosting-and-environments.md) | Staging, backups, monitoring | medium | **host, accounts, budget** |
| 17 | P3.7 | [Code push and CI/CD](3-development/P3.7-code-push-and-ci-cd.md) | Pull requests, pipelines, internal builds | medium | **approve pushes; store accounts** |
| | | **Phase 4: Testing** | | | |
| 18 | P4.1 | [Test plan, unit and component](4-testing/P4.1-test-plan-unit-and-component.md) | Traceability, filled gaps | medium | — |
| 19 | P4.2 | [Integration, contract and API](4-testing/P4.2-integration-contract-and-api.md) | Integration and V8 evidence | medium | sandbox keys (optional) |
| 20 | P4.3 | [End-to-end, device, accessibility, performance](4-testing/P4.3-end-to-end-device-accessibility-performance.md) | Maestro flows, device evidence | large | devices |
| 21 | P4.4 | [Research validation gates](4-testing/P4.4-research-validation-gates.md) | V1–V13 evidence, defaults | medium | consented test audio; approve defaults |
| | | **Phase 5: Defects and security** | | | |
| 22 | P5.1 | [Security audit](5-defects-security/P5.1-security-audit.md) | Security report, fixes | large | accept or fix risks |
| 23 | P5.2 | [UI/UX defect swarm](5-defects-security/P5.2-ui-ux-defect-swarm.md) | UI defects, fixes | medium | approve fix list |
| 24 | P5.3 | [Workflow defect swarm](5-defects-security/P5.3-workflow-defect-swarm.md) | Workflow defects, fixes | medium | approve fix list |
| 25 | P5.4 | [Cloud dependencies, cost and compliance](5-defects-security/P5.4-cloud-dependencies-cost-and-compliance.md) | Dependency, cost and compliance files | medium | counsel questions |
| 26 | P5.5 | [Draft 1 close-out and Draft 2](5-defects-security/P5.5-draft-1-closeout-and-draft-2.md) | Summary, backlog, Draft 2 prompts | medium | **start Draft 2?** |
