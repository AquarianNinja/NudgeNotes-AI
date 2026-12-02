import 'server-only';
import type { UserSettings } from '@/server/services/cs01-identity/settings';
import type { ExitReason, FailureCause, LeaveConfig } from './vendor';

/**
 * APP02-F008 bot leaving rules (adjustable defaults: 60 s after everyone leaves; 15 min if nobody
 * joins; 18 min in the waiting room; 10 min with only bots after 20 min). Every exit saves what was
 * recorded; reasons are shown in the Bot Center and in notifications.
 */
export function leaveConfigFromSettings(
  s: Pick<UserSettings, 'botLeaveEveryoneLeftSeconds' | 'botLeaveNoOneJoinedMinutes' | 'botLeaveWaitingRoomMinutes' | 'botLeaveOnlyBotsMinutes' | 'botLeaveOnlyBotsAfterMinutes'>,
): LeaveConfig {
  return {
    everyoneLeftSeconds: s.botLeaveEveryoneLeftSeconds,
    noOneJoinedSeconds: s.botLeaveNoOneJoinedMinutes * 60,
    waitingRoomSeconds: s.botLeaveWaitingRoomMinutes * 60,
    onlyBotsSeconds: s.botLeaveOnlyBotsMinutes * 60,
    onlyBotsAfterSeconds: s.botLeaveOnlyBotsAfterMinutes * 60,
  };
}

export const EXIT_REASON_COPY: Record<ExitReason, string> = {
  everyone_left: 'Everyone left the meeting.',
  no_one_joined: 'Nobody joined the meeting.',
  waiting_room_timeout: 'Nobody admitted the bot from the waiting room.',
  only_bots: 'Only other bots were left in the meeting.',
  host_ended: 'The host ended the meeting.',
  removed: 'A participant removed the bot from the meeting.',
  left_by_user: 'You asked the bot to leave.',
  not_admitted: 'The bot was not admitted to the meeting.',
  recording_denied: 'The host did not allow recording.',
  silence: 'The meeting was silent for a long time.',
  platform_limit: 'The meeting platform ended the call.',
  meeting_ended: 'The meeting ended.',
  error: 'The bot stopped because of an error.',
};

/** APP07-F017.4: specific causes, each with an action the user can take. */
export const FAILURE_COPY: Record<FailureCause, { title: string; body: string }> = {
  not_admitted: { title: 'Your bot was not admitted', body: 'Nobody let the bot in from the waiting room. Ask the host to admit it next time, or record on this device.' },
  org_blocks_bots: { title: 'This organisation blocks meeting bots', body: "The meeting's organisation does not allow bots. Record on your device instead." },
  invalid_link: { title: 'The meeting link did not work', body: 'The link or passcode was not accepted. Check the invite or paste the correct link.' },
  insufficient_credits: { title: 'Not enough credits for the bot', body: 'The bot did not join because the credit hold for this meeting could not be made. Check Plan & usage or your budgets.' },
  expired_calendar: { title: 'Calendar disconnected', body: 'The bot could not check this meeting because your calendar connection expired. Reconnect it in Settings.' },
  unsupported_platform: { title: 'Unsupported meeting platform', body: 'Bots join Zoom, Google Meet, Microsoft Teams, Webex and GoTo Meeting only.' },
  recording_denied: { title: 'Recording was not allowed', body: 'The host did not allow the bot to record. Nothing was recorded.' },
  concurrency_limit: { title: 'Too many bots at once', body: 'Your plan allows a limited number of bots at the same time. Cancel another bot or record on your device.' },
  not_configured: { title: 'Meeting bots are not available', body: 'The meeting-bot service is not configured for your account.' },
  vendor_error: { title: 'Your bot could not join', body: 'The meeting-bot service reported an error. You can try again or record on your device.' },
};
