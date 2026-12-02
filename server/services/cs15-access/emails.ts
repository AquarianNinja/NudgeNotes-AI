import 'server-only';
import { PRODUCT_NAME } from '@/lib/brand';
import type { SharePart } from './policy';

export const PART_LABEL: Record<SharePart, string> = {
  summary: 'Summary',
  notes: 'Detailed notes',
  actions: 'Action items',
  transcript: 'Transcript',
  audio: 'Audio',
};

export function partList(parts: SharePart[]) {
  return parts.map((p) => PART_LABEL[p]).join(', ');
}

export function maskEmail(email: string) {
  const [local, domain] = email.split('@');
  if (!domain) return '•••';
  return `${local.slice(0, 1)}•••@${domain}`;
}

function formatWhen(at: number, tz: string) {
  try {
    return new Intl.DateTimeFormat('en-GB', { dateStyle: 'long', timeStyle: 'short', timeZone: tz, timeZoneName: 'short' }).format(new Date(at));
  } catch {
    return new Date(at).toUTCString();
  }
}

/**
 * Invitation email (APP07-F033). Contains the meeting title, what is shared and the personal link —
 * never meeting content. Only queued after the owner explicitly confirmed the share.
 */
export function invitationEmail(input: {
  to: string;
  ownerName: string;
  title: string;
  parts: SharePart[];
  url: string;
  expiresAt: number | null;
  hasPassword: boolean;
  timezone: string;
  resent?: boolean;
}) {
  const lines = [
    `${input.ownerName} shared meeting notes with you on ${PRODUCT_NAME}.`,
    '',
    `Meeting: ${input.title}`,
    `You can see: ${partList(input.parts)}`,
  ];
  if (input.expiresAt) lines.push(`Access ends: ${formatWhen(input.expiresAt, input.timezone)}`);
  if (input.hasPassword) lines.push('', `${input.ownerName} protected this invitation with a password. They will give it to you separately.`);
  lines.push(
    '',
    'Open the invitation:',
    input.url,
    '',
    `To view it, sign in — or create a free account — with this email address (${input.to}). The link only works for that address.`,
  );
  if (input.resent) lines.push('', 'This replaces any earlier invitation link for this meeting.');
  lines.push('', "If you weren't expecting this, you can ignore this email.");
  return {
    to: input.to,
    subject: `${input.ownerName} shared “${input.title}” with you`,
    text: lines.join('\n'),
  };
}
