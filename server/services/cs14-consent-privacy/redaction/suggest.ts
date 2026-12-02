import 'server-only';
import { z } from 'zod';
import { newId } from '@/server/lib/ids';
import { ApiError } from '@/server/lib/http';
import { getOwnedMeeting } from '@/server/services/cs02-core/meetings';
import { getSegments } from '@/server/services/cs02-core/segments';
import { currentVersion } from '@/server/services/cs02-core/versioning';
import { getSettings } from '@/server/services/cs01-identity/settings';
import { aiAvailability, AiError, generateStructured } from '@/server/services/cs10-ai/gateway';
import { detectSensitive, type SensitiveCategory } from './detect';
import { wordRangeFor } from './scrub';

/**
 * Sensitive-content suggestions (APP05-F003.1): optional and switchable (`sensitiveSuggestions`).
 * 1. Local pattern pre-pass (works without AI): cards, IBANs, emails, phone numbers, API keys.
 * 2. Optional AI pass via the metered gateway (activity `sensitive_suggestions`, within budgets):
 *    credentials, personal IDs, financial details. Every AI suggestion is checked to appear
 *    verbatim in its line — the model cannot invent targets.
 * Suggestions are ALWAYS unconfirmed and never applied automatically; the owner confirms each one.
 * Local Only meetings never go to cloud AI.
 */
export interface Suggestion {
  id: string;
  segKey: string;
  text: string;
  startMs: number;
  endMs: number;
  category: SensitiveCategory;
  kind: string;
  source: 'pattern' | 'ai';
  confirmed: false;
  why?: string;
}

const AiSchema = z.object({
  items: z
    .array(
      z.object({
        segKey: z.string().max(64),
        text: z.string().min(2).max(300),
        category: z.enum(['credential', 'personal_id', 'financial', 'contact', 'other']),
        why: z.string().max(200),
      }),
    )
    .max(60),
});

const TASK = `Find sensitive content in this meeting transcript that the owner may want to permanently redact.
Only report: credentials (passwords, passcodes, PINs, API keys, access tokens, security answers), personal identification numbers (passport, national ID, social security, tax, driving licence, employee or patient numbers), and financial details (payment card numbers, bank account numbers, sort codes, IBANs, routing numbers, exact salaries or balances tied to a person).
Do not report ordinary names, companies, dates, products or general business discussion.
For each finding return the transcript line key (segKey), the EXACT substring as it appears in that line, a category and a short reason.
These are suggestions for a human to review; never claim certainty.`;

function rangeFor(seg: { startMs: number; endMs: number; words?: { w: string; s: number; e: number }[] }, text: string) {
  return wordRangeFor(seg.words, text) ?? { startMs: seg.startMs, endMs: seg.endMs };
}

export async function suggestSensitive(userId: string, meetingId: string, opts: { useAi: boolean }) {
  const m = getOwnedMeeting(meetingId, userId, { includeDiscarded: true });
  const settings = getSettings(userId);
  if (!settings.sensitiveSuggestions) {
    return { enabled: false as const, suggestions: [] as Suggestion[], ai: { available: false, used: false, hint: 'Suggestions are switched off in Settings → Privacy & data.' } };
  }
  const vid = m.primary_transcript_version_id ?? currentVersion(m.id, 'transcript')?.version.id ?? null;
  const segs = vid ? getSegments(vid) : [];
  const out: Suggestion[] = [];
  const seen = new Set<string>();
  const push = (s: Omit<Suggestion, 'id' | 'confirmed'>) => {
    const key = `${s.segKey}:${s.text.toLowerCase()}`;
    if (seen.has(key)) return;
    seen.add(key);
    out.push({ ...s, id: newId(), confirmed: false });
  };
  for (const seg of segs) {
    for (const d of detectSensitive(seg.text)) {
      const r = rangeFor(seg, d.text);
      push({ segKey: seg.segKey, text: d.text, startMs: r.startMs, endMs: r.endMs, category: d.category, kind: d.kind, source: 'pattern' });
    }
  }

  const ai = { available: false, used: false, hint: undefined as string | undefined, truncated: false };
  if (opts.useAi) {
    if (m.local_only) {
      ai.hint = 'Local Only meetings never use cloud AI.';
    } else {
      const avail = aiAvailability(userId);
      ai.available = avail.available;
      if (!avail.available) ai.hint = avail.hint;
      else if (segs.length) {
        let budget = 60_000;
        const lines: string[] = [];
        for (const s of segs) {
          const line = `${s.segKey}: ${s.text}`;
          if (budget - line.length < 0) {
            ai.truncated = true;
            break;
          }
          budget -= line.length;
          lines.push(line);
        }
        try {
          const res = await generateStructured({
            userId,
            activity: 'sensitive_suggestions',
            meetingId: m.id,
            task: TASK,
            untrusted: [{ source: 'transcript', text: lines.join('\n') }],
            schema: AiSchema,
            effort: 'low',
            expectedOutputTokens: 1500,
            maxTokens: 8000,
          });
          ai.used = true;
          const byKey = new Map(segs.map((s) => [s.segKey, s]));
          for (const it of res.data.items) {
            const seg = byKey.get(it.segKey);
            if (!seg) continue;
            const idx = seg.text.toLowerCase().indexOf(it.text.toLowerCase());
            if (idx < 0) continue; // never trust a target that is not verbatim in the line
            const text = seg.text.slice(idx, idx + it.text.length);
            const r = rangeFor(seg, text);
            push({ segKey: seg.segKey, text, startMs: r.startMs, endMs: r.endMs, category: it.category, kind: 'ai', source: 'ai', why: it.why });
          }
        } catch (err) {
          if (err instanceof AiError) ai.hint = err.hint;
          else throw new ApiError(502, 'ai_failed', 'AI suggestions are unavailable right now. Pattern suggestions still work.');
        }
      }
    }
  }
  return { enabled: true as const, suggestions: out.sort((a, b) => a.startMs - b.startMs), ai };
}
