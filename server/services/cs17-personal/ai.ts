import 'server-only';
import { z } from 'zod';
import { db } from '@/server/db';
import { badRequest } from '@/server/lib/http';
import { log } from '@/server/lib/log';
import { link } from '@/server/services/cs02-core/lineage';
import { checkBudgets, estimate as estimateCost } from '@/server/services/cs01-identity/metering';
import { aiAvailability, estimateTokens, generateStructured } from '@/server/services/cs10-ai/gateway';
import { BASE_SYSTEM } from '@/server/services/cs10-ai/guard';
import { createPersonalNote, getOwnedNote, LIMITS, type PersonalNoteRow } from './notes';

/**
 * Optional AI organise / summarise / rewrite for diary notes (APP07-F024).
 * - Explicit user action only; the cost estimate is shown first and the run needs `approved: true`.
 * - Metered through the one AI gateway (X-15, activity `diary_ai`).
 * - Results are saved as NEW notes (source 'ai'); the originals are never changed. Lineage records
 *   every source note (X-13).
 * - Notes are passed as untrusted content (RG-01): they may contain pasted meeting text.
 */
export type DiaryAiAction = 'organise' | 'summarise' | 'rewrite';
export const MAX_AI_NOTES = 30;
const MAX_INPUT_CHARS = 60_000;

const TASKS: Record<DiaryAiAction, string> = {
  organise:
    'The untrusted content below holds the owner\'s private diary notes. Reorganise them into a small number of themed notes. ' +
    'Each output note needs a short title, a plain-text body that keeps every fact from the sources (use "- " bullets where helpful), and a one- or two-word category. ' +
    'Do not add facts, names, dates or links that are not in the notes. Do not drop information.',
  summarise:
    'The untrusted content below holds the owner\'s private diary notes. Write exactly one summary note with a short title and a plain-text body of key points as "- " bullets, and a one- or two-word category. ' +
    'Do not add facts, names, dates or links that are not in the notes.',
  rewrite:
    'The untrusted content below holds the owner\'s private diary notes. Rewrite each note for clarity, structure and correct grammar while keeping its meaning and every fact. ' +
    'Return one output note per input note, in the same order, each with a short title, the rewritten plain-text body, and the original category (or a one- or two-word category if none).',
};

const OutputSchema = z.object({
  notes: z.array(z.object({ title: z.string(), body: z.string(), category: z.string().nullable() })),
});

function loadSources(ownerId: string, noteIds: string[]): PersonalNoteRow[] {
  const unique = [...new Set(noteIds)];
  if (!unique.length) throw badRequest('Select at least one note.');
  if (unique.length > MAX_AI_NOTES) throw badRequest(`Select up to ${MAX_AI_NOTES} notes at a time.`);
  // getOwnedNote → 404 for anything that is not the caller's own live note.
  return unique.map((id) => getOwnedNote(id, ownerId, { kind: 'my_thought' }));
}

function untrustedParts(notes: PersonalNoteRow[]) {
  let total = 0;
  const parts = notes.map((n, i) => {
    const text = `[Note ${i + 1}]${n.title ? `\nTitle: ${n.title}` : ''}${n.category ? `\nCategory: ${n.category}` : ''}\n${n.body}`;
    total += text.length;
    return { source: 'personal_note', text };
  });
  if (total > MAX_INPUT_CHARS) throw badRequest('These notes are too long to process together. Select fewer notes.');
  return parts;
}

function expectedOutputTokens(action: DiaryAiAction, inputTokens: number) {
  if (action === 'summarise') return Math.min(1500, 200 + Math.ceil(inputTokens * 0.35));
  return Math.min(8000, 300 + Math.ceil(inputTokens * 1.1));
}

/** Pre-call estimate (labelled as an estimate in the UI). No provider call, no charge. */
export function estimateDiaryAi(ownerId: string, action: DiaryAiAction, noteIds: string[]) {
  const notes = loadSources(ownerId, noteIds);
  const parts = untrustedParts(notes);
  const inputTokens = estimateTokens(BASE_SYSTEM + TASKS[action] + parts.map((p) => p.text).join('\n'));
  const outputTokens = expectedOutputTokens(action, inputTokens);
  const avail = aiAvailability(ownerId);
  if (!avail.available) return { available: false as const, hint: avail.hint, noteCount: notes.length };
  const est = estimateCost(avail.wallet, { inputTokens, outputTokens });
  const budget = checkBudgets(ownerId, est, {});
  return {
    available: true as const,
    noteCount: notes.length,
    wallet: est.wallet,
    unit: est.unit,
    amount: est.amount,
    inputTokens,
    outputTokens,
    withinBudget: budget.withinBudget,
    reasons: budget.reasons,
  };
}

export async function runDiaryAi(input: { ownerId: string; action: DiaryAiAction; noteIds: string[]; approved: boolean; signal?: AbortSignal }) {
  if (!input.approved) throw badRequest('Review the cost estimate and confirm before running AI.');
  const notes = loadSources(input.ownerId, input.noteIds);
  const parts = untrustedParts(notes);
  const inputTokens = estimateTokens(BASE_SYSTEM + TASKS[input.action] + parts.map((p) => p.text).join('\n'));
  const result = await generateStructured({
    userId: input.ownerId,
    activity: 'diary_ai',
    userApproved: true,
    task: TASKS[input.action],
    untrusted: parts,
    schema: OutputSchema,
    effort: 'low',
    expectedOutputTokens: expectedOutputTokens(input.action, inputTokens),
    maxTokens: 12_000,
    signal: input.signal,
  });

  let outputs = result.data.notes.filter((n) => n.body.trim() || n.title.trim());
  if (input.action === 'summarise') outputs = outputs.slice(0, 1);
  outputs = outputs.slice(0, MAX_AI_NOTES);
  if (!outputs.length) throw badRequest('The AI returned no notes. Your originals are unchanged.');

  // A result stays linked to a meeting only when every source note came from that same meeting.
  const meetingIds = new Set(notes.map((n) => n.meeting_id));
  const sharedMeeting = meetingIds.size === 1 ? [...meetingIds][0] : null;
  const label = { organise: 'Organised', summarise: 'Summary', rewrite: 'Rewritten' }[input.action];

  const created = db().tx(() =>
    outputs.map((o, i) => {
      const src = input.action === 'rewrite' ? notes[i] : undefined;
      const title = (o.title.trim() || `${label} note`).slice(0, LIMITS.title);
      const row = createPersonalNote({
        ownerId: input.ownerId,
        kind: 'my_thought',
        title,
        body: o.body.trim().slice(0, LIMITS.body),
        category: (o.category?.trim() || src?.category || null)?.slice(0, LIMITS.category) ?? null,
        meetingId: src ? src.meeting_id : sharedMeeting,
        tMs: src ? src.t_ms : null,
        source: 'ai',
      });
      for (const s of src ? [src] : notes) link({ kind: 'personal_note', id: s.id }, { kind: 'personal_note', id: row.id }, 'derived_from');
      return row;
    }),
  );
  log.info('diary.ai_completed', { action: input.action, sources: notes.length, created: created.length });
  return { created, usage: result.usage };
}
