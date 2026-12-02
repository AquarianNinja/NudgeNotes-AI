# Open questions — CS-15 Access Policy & Sharing

Placeholders are configurable (`server/services/cs15-access/config.ts`) and never presented as final product decisions.

| ID | Question | Placeholder default (implemented) | Where |
|---|---|---|---|
| OQ-46 | Does confirming a share while the meeting is still processing also deliver the remaining parts when they are ready? | **No — the owner re-confirms.** Only parts that are ready at confirmation are granted; the rest are saved as a *deferred* share preference (`share_drafts.reason='deferred'`). The Share tab shows "Parts you chose earlier are ready now → Review and share". Nothing is sent automatically. | `config.ts#DEFERRED_PARTS_MODE`, `grants.ts#createShares`, `SharePanel.tsx` |
| OQ-SH-01 | Wrong-password limits for public/invitation links (APP08-F002 says "limits", no numbers). | 5 wrong attempts → 15-minute lockout per link/invitation, plus 10 attempts/min per IP; min length 8. | `SHARING_LIMITS` |
| OQ-SH-02 | Turning **external sharing off** after external people were invited: revoke them or keep them? | Keep them ("stricter visibility keeps invitees", APP07-F033.1). New external invitations and widening an external grant are blocked; the Share tab offers "Remove external access". | `grants.ts#createShares/updateGrant`, `AccessList.tsx` |
| OQ-SH-03 | "Internal = same email domain": should consumer domains (gmail.com, outlook.com…) count as internal for two users on the same consumer domain? | Spec followed literally: same domain = internal. No consumer-domain list invented. | `grants.ts#resolveRecipients` |
| OQ-SH-04 | APP07-F035.1 "removed after online-confirmed revocation": what counts as confirmation on the web? | The server is the online source of truth: when revocation/expiry/meeting removal is committed and the recipient has no other live grant, their recipient notes are wiped (body cleared, tombstone kept) and the recipient sees an "access removed — your notes were removed" notice in Shared with me. Native offline clients would delete local copies on their next online sync. | `repo.ts#purgeRecipientNotesIfNoAccess` |
| OQ-SH-05 | Should the owner's email have to be confirmed before sharing? | Yes for invitations and public links (email-sending / anonymous paths; also makes the "internal domain" claim trustworthy). Not enforced for in-app chat/room shares between existing accounts. | `createShares`, `createPublicLink` |
| OQ-SH-06 | Does a public link show who shared it? | No — title, date and summary only. | `content.ts#buildPublicSummary` |
| OQ-SH-07 | How long does an unlocked public link stay unlocked in a browser? | 12 hours (bounded by link expiry); rotation or a password change invalidates it immediately. | `SHARING_LIMITS.unlockTtlMs` |
| OQ-SH-08 | Re-sharing to someone who already has access: replace or add parts? | Add (union). Narrowing is done explicitly in "Change access". The review step shows "Already has access" and the resulting parts. | `createShares` |
| OQ-SH-09 | Which audio do recipients get? | Redacted mix if one exists, otherwise the canonical mix; raw per-channel originals and enhanced copies are never served. | `content.ts#shareableAudio` |
| OQ-42 | Invitation status vocabulary | Uses the registry placeholder labels (Invited / Accepted / Revoked / Expired). | `lib/states.ts` (shared) |

## Cross-module requests
- **Identity (CS-01):** the generic `PATCH /api/settings` can toggle `publicLinksAllowed` without revoking links. The policy engine revokes them lazily the first time such a link is opened while the setting is off, but a link nobody opened during an off→on toggle via the generic route would come back. Please either reject sharing keys on the generic route or call `revokeAllPublicLinksForOwner(userId)` when `publicLinksAllowed` becomes false. The Sharing settings page itself uses `/api/shares/settings`, which already does this.
- **Lifecycle (CS-16) / closure:** call `revokeAllForMeeting(meetingId, 'meeting_discarded' | 'meeting_deleted')` on discard and permanent deletion, and `revokeAllForOwner` + `revokeAllReceivedBy` on account closure.
- **Chat / Meeting Rooms:** share via `shareMeetingParts({ source: 'chat' | 'room', sourceRef, recipients: [{ userId }] })`; call `revokeSourceShares` when a member leaves or a room is deleted.
- **Summary tab (CS-10):** mount `<AfterMeetingPrompt meetingId={id} />` (renders nothing unless the owner chose "Ask after each meeting" and the summary is published).
