# Open questions — Knowledge, Actions, MCP/CLI (CS-11 / CS-12)

Placeholders are configurable; nothing below was invented as a product decision.

| # | Question | Placeholder used | Where |
|---|---|---|---|
| KA-1 | **GR-01 conflict:** APP02-F020's source list has no "Browser", but web recordings use `source = 'browser'`. | "Browser" shown as an extra source chip (additive). | `components/search/model.ts#SEARCH_SOURCES` |
| KA-2 | Personal Follow-Up Briefing default: on or off? Default time? | Off until the user turns it on; `weekdays@08:30` in the user's timezone; email off. | `SettingsSchema.followupBriefing*`, `cs12-actions/briefing.ts` |
| KA-3 | Does "Accept" also move an item out of *Needs Review*? (OQ-42 vocabulary is open.) | Accept sets `accepted_at` and moves `needs_review → pending_response`; other statuses unchanged. | `actions.ts#acceptAction` |
| KA-4 | "My Attention Required" membership. | Open items in Questions / Clarifications / Pending Decisions / Approvals / Draft Responses, items owned by me (`owner_is_me` or owner label = my name), Draft Prepared and Awaiting Clarification. | `actions.ts#toView` |
| KA-5 | "No raw audio *by default*" implies an opt-in. Should there ever be an audio scope? | No audio scope, tool or resource exists. | `mcp/scopes.ts` |
| KA-6 | Cursor's native OAuth redirect uses a custom scheme; the MCP spec requires https or localhost redirect URIs. | Strict spec rule; Cursor and Gemini CLI guides use a personal access token instead. | `mcp/oauth.ts#validRedirectUri`, `SetupGuides.tsx` |
| KA-7 | Token lifetimes. | Access 1 h, refresh 30 days (rotating), code 5 min, auth request 10 min, PAT/CLI expiry chosen by the user (30/90/365/never). | `mcp/oauth.ts`, `TokenManager.tsx` |
| KA-8 | Client ID Metadata Documents with `private_key_jwt` (confidential CIMD clients). | Only public CIMD clients (`token_endpoint_auth_method: none`) are accepted. | `mcp/oauth.ts#resolveClient` |
| KA-9 | Should MCP expose meetings *shared with me*? | Owner's own meetings only. | `mcp/data.ts` |
| KA-10 | CLI scope vocabulary has to match what the CLI routes actually do. | `meetings:read`, `actions:read`, `actions:write`, `import:write`, `export:read`. | `cli-auth.ts#CLI_SCOPES` |
| KA-11 | Org-admin "disable MCP" switch (APP01-F077.1) comes with the team release. | Not built (Later). | — |
| KA-12 | Clickjacking: the consent page only has client-side frame-busting. An app-wide `X-Frame-Options: DENY` / CSP `frame-ancestors 'none'` header needs adding in `next.config.ts` (not my file). | Frame-busting in `ConsentForm.tsx`. | platform |
| KA-13 | OQ-48 Project/Client entities are still open. Filters read the free-text `meetings.client` / `meetings.project`. | Free text. | `actions.ts#listActions` |
