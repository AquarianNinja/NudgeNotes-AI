# Open questions — CS-13 Calendar, Bot & Scheduling · CS-19 Integrations

Each item ships as a configurable placeholder. Nothing here invents the answer.

| OQ | Question | Placeholder in R1 | Where |
|---|---|---|---|
| OQ-16 | Which approvals are needed per bot platform? | All five platforms are allowed through the vendor adapter; approvals are **not** assumed. Operator checklist: **Zoom** — bots joining meetings hosted outside the operator's Zoom account may need an approved Zoom Marketplace app / signed-in or on-behalf-of (OBF/ZAK) tokens; Zoom refusals surface as `zoom_*` sub-codes (e.g. `zoom_authorized_participants_only`, `zoom_obf_or_zak_missing_or_invalid`, `zoom_bot_blocked`) and are shown to the user as "This organisation blocks meeting bots" / "Your bot could not join". **Google Meet** — orgs can restrict outside participants (`google_meet_organisation_restricted`). **Teams** — tenant may require sign-in (`microsoft_teams_bot_not_invited`, `…_sign_in_*`). **Webex / GoTo** — PIN or password required. Verify current vendor and platform policies before launch. | `server/services/cs13-bot/recall.ts#classifyRecall` |
| OQ-27 | Calendar WRITE permission | Requested only when first needed (incremental consent): the invite-notice action/default (APP07-F052) and the scheduler's Meet/Teams/add-to-calendar options (APP10-F003). Read-only scopes otherwise (`calendar.events.readonly`, `Calendars.Read`). Google Docs uses `drive.file` only. | `server/services/cs13-calendar/providers.ts`, `invite-notice.ts` |
| OQ-49 | Do BYOK users need credits or Pro to use the bot? | The metering engine's default route: the user's own `recall` key if stored (vault provider exists; no UI to add one yet), else Pro operator key with a credit hold. Free users without a key see "Meeting bots are included with the Pro plan (… OQ-49)". | `server/services/cs13-bot/credits.ts#botRoute` |
| OQ-55 | Booking payment provider and countries | Payment step hidden: flag `booking_payments` OFF; prices cannot be set while it is off, and with it on bookings are refused as "not configured" until a provider exists. `booking_types.price_json` is the data hook. | `server/services/cs13-booking/service.ts` |
| OQ-56 | Booking reminder channels | Email only (job `booking.reminder`; default 1 day + 1 hour before; owner can choose up to three). | `server/services/cs13-booking/service.ts#scheduleReminders` |
| CF-03 (legal) | Recording notice wording for invites and booking pages | `INVITE_NOTICE` (versioned placeholder, labelled "pending legal review"); the in-meeting chat notice reuses `CONSENT_WORDING.botNotice` from CS-14. | `server/services/cs13-calendar/invite-notice.ts` |
| R-11 | Bot identity (free-text names) | Name limited to 50 characters; the chat recording notice is always posted and cannot be disabled. | `server/services/cs13-bot/recall.ts` |

## Operator configuration (not secrets in code)
- `GOOGLE_OAUTH_CLIENT_ID/SECRET`, `MICROSOFT_OAUTH_CLIENT_ID/SECRET`, `ZOOM_OAUTH_CLIENT_ID/SECRET` (redirect URI: `${APP_URL}/api/integrations/oauth/<provider>/callback`).
- `RECALL_API_KEY`, `RECALL_REGION` (`us-west-2` | `us-east-1` | `eu-central-1` | `ap-northeast-1`).
- `RECALL_WEBHOOK_SECRET` (`whsec_…`, read directly from `process.env` because the shared env schema has no entry for it — please add it to `server/config/env.ts`). Without it the webhook endpoint is closed (503) and bot status is polled every minute.

## Assumptions to verify against vendor docs before launch
- Recall Retrieve Bot fields `status_changes[]` and `recordings[0].media_shortcuts.audio_mixed.data.download_url` (fallback: `GET /api/v1/audio_mixed/?recording_id=`). The adapter treats a missing download as "nothing recorded".
- Zoom plain passcodes are shown to the user but not injected into Zoom URLs (only Teams short links get `?p=`).
