import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { z } from 'zod';

vi.mock('@/server/services/cs10-ai/gateway', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/server/services/cs10-ai/gateway')>();
  return { ...actual, generateStructured: vi.fn() };
});

import { AiError, generateStructured, type GenerateInput } from '@/server/services/cs10-ai/gateway';
import { db } from '@/server/db';
import { ApiError } from '@/server/lib/http';
import type { NotesContent } from '@/lib/contracts';
import { drainForTests } from '@/server/services/cs05-processing/worker';
import { onTranscriptFinal } from '@/server/services/cs05-processing/pipeline';
import { getMeeting, createMeeting } from '@/server/services/cs02-core/meetings';
import { findArtifact, getVersion, listVersions, versionContent, getArtifact } from '@/server/services/cs02-core/versioning';
import {
  mergeNotesVersions,
  notesEstimate,
  notesView,
  publishNotes,
  publishedNotesFor,
  requestNotesGeneration,
  restoreNotesVersion,
  saveNotesEdit,
  titleSuggestionsFor,
  useNotesVersion,
} from '@/server/services/cs10-ai/notes';
import { requestPersonalSummary, personalSummaryView } from '@/server/services/cs10-ai/personal-summary';
import { approveWaitingJob } from '@/server/services/cs10-ai/runs';
import { createItem, deleteItem, listLibrary, resolveTemplate, setDefaultTemplate, updateItem } from '@/server/services/cs10-ai/library';
import { newId } from '@/server/lib/ids';
import { addTranscript, fakeResult, jobsOf, makeAiUser, meetingWithTranscript, SAMPLE_LINES } from './ai-helpers';

const gen = vi.mocked(generateStructured);
const notesCalls = () => gen.mock.calls.map(([i]) => i as GenerateInput<z.ZodType>).filter((i) => i.activity === 'notes');

type AnyInput = GenerateInput<z.ZodType>;
const it_ = (kind: string, text: string, evidence: string[], extra: Record<string, unknown> = {}) => ({
  kind,
  text,
  ownerSpeaker: null,
  ownerText: null,
  due: null,
  status: 'established',
  evidence,
  checklistKey: null,
  covered: null,
  ...extra,
});

function notesOutput() {
  return {
    summary: 'The team chose Acme as the billing vendor; {{S2}} will send the contract draft to legal.',
    titleSuggestions: ['Billing vendor decision', '{{S1}} vendor review', 'x'],
    sections: [
      { key: 'summary', markdown: 'The meeting chose a billing vendor.', items: [] },
      { key: 'decisions', markdown: '', items: [it_('decision', 'Go with Acme for billing', ['s0004', 's0001']), it_('decision', 'Invented decision with a fake citation', ['s9999'])] },
      { key: 'actions', markdown: '', items: [it_('action', 'Send the contract draft to legal', ['s0005'], { ownerSpeaker: 'S2', due: 'by Friday' })] },
      {
        key: 'risks',
        markdown: '',
        items: [
          it_('risk', 'Beta Corp had outages last quarter', ['s0003']),
          it_('question', 'Budget confirmation with Finance', ['s0006'], { status: 'unresolved' }),
          it_('assumption', 'No deadline was given for the budget confirmation', [], { status: 'not_established' }),
        ],
      },
      { key: 'not_in_template', markdown: 'Must be ignored', items: [] },
    ],
    notEstablished: ['No deadline was set for confirming the budget.'],
    attention: [
      { category: 'assigned_action', title: 'Send the contract draft to legal', detail: null, ownerSpeaker: 'S2', ownerText: null, due: 'by Friday', statedUrgency: null, evidence: ['s0005'] },
      { category: 'pending_decision', title: 'Confirm the budget with Finance', detail: null, ownerSpeaker: null, ownerText: 'Finance', due: null, statedUrgency: null, evidence: ['s0006'] },
      { category: 'approval_request', title: 'A mention without evidence', detail: null, ownerSpeaker: null, ownerText: null, due: null, statedUrgency: null, evidence: [] },
    ],
  };
}

function sectionOutput() {
  return { section: { key: 'risks', markdown: 'Regenerated risks.', items: [it_('risk', 'Vendor lock-in with Acme', ['s0001'])] }, notEstablished: [] };
}

function useModel(opts: { approvalNeeded?: boolean } = {}) {
  gen.mockImplementation((async (input: AnyInput) => {
    // Other modules' jobs (e.g. speaker clues) also run in the worker: they get an honest "not configured".
    if (!['notes', 'diary_ai'].includes(input.activity)) throw new AiError('not_configured', 'test: not a CS-10 call');
    if (opts.approvalNeeded && !input.userApproved) throw new AiError('needs_approval', 'Monthly BYOK budget would be exceeded.', { wallet: 'byok', unit: 'tokens', amount: 4200, quantities: {}, local: false });
    if (input.activity === 'diary_ai') {
      return fakeResult(input.schema.parse({ summary: 'You left with a clear vendor choice.', facts: [{ text: 'Acme was chosen', evidence: ['s0004'] }, { text: 'Unsupported fact', evidence: [] }], interpretations: [{ text: 'You worry the budget slips', thoughtNumbers: [1] }, { text: 'Not from a thought', thoughtNumbers: [9] }] }));
    }
    const data = input.task.includes('Regenerate ONLY this section') ? sectionOutput() : notesOutput();
    return fakeResult(input.schema.parse(data));
  }) as never);
}

beforeEach(() => {
  gen.mockReset();
  useModel();
});

function notesOf(meetingId: string) {
  const art = findArtifact(meetingId, 'notes');
  const v = art?.current_version_id ? getVersion(art.current_version_id) : undefined;
  return { art: art!, v: v!, content: versionContent<NotesContent>(v)! };
}

describe('[APP01-F022] automatic AI notes after transcription', () => {
  it('generates evidence-linked notes, action items, index, alert and notes_ready status', async () => {
    const u = makeAiUser();
    const { meeting, transcript } = meetingWithTranscript(u.id, SAMPLE_LINES);
    onTranscriptFinal(meeting.id, transcript.versionId);
    await drainForTests();

    const notesJob = jobsOf(u.id).find((j) => j.kind === 'notes.generate')!;
    expect(notesJob.status).toBe('completed');
    expect(JSON.parse(notesJob.payload_json).automatic).toBe(true);
    const call = notesCalls()[0];
    expect(call.activity).toBe('notes');
    expect(call.userApproved).toBe(false); // automatic → budget-gated (APP07-F022)
    expect(call.untrusted[0].source).toBe('transcript');
    expect(call.untrusted[0].text).toContain('[s0005 0:50 S2]');

    const { art, v, content } = notesOf(meeting.id);
    expect(content.templateName).toBe('Executive Summary');
    expect(content.sourceTranscriptVersionId).toBe(transcript.versionId);
    expect(content.sections.map((s) => s.key)).toEqual(['summary', 'decisions', 'actions', 'risks']);
    // Evidence validated server-side: fabricated citation dropped, real ones mapped with times.
    const decisions = content.sections.find((s) => s.key === 'decisions')!.items!;
    expect(decisions).toHaveLength(1);
    expect(decisions[0].evidence.map((e) => e.segKey)).toEqual(['s0001', 's0004']);
    const action = content.sections.find((s) => s.key === 'actions')!.items![0];
    expect(action.ownerSpeakerId).toBe(transcript.speakerIds[1]); // stable speaker id, not a name
    expect(action.due).toBe('by Friday');
    expect(action.evidence[0]).toMatchObject({ segKey: 's0005', startMs: 50_000 });
    const risks = content.sections.find((s) => s.key === 'risks')!.items!;
    expect(risks.find((r) => r.kind === 'question')!.status).toBe('unresolved');
    expect(risks.find((r) => r.kind === 'assumption')!.status).toBe('not_established');
    expect(content.summary).toContain(`{{speaker:${transcript.speakerIds[1]}}}`);
    expect(content.notEstablished).toEqual(['No deadline was set for confirming the budget.']);

    // First generation is the published baseline (documented decision); recipients see published only.
    expect(art.published_version_id).toBe(v.id);
    expect(getMeeting(meeting.id)!.published_notes_version_id).toBe(v.id);
    expect(getMeeting(meeting.id)!.status).toBe('notes_ready');

    const actions = db().all<{ category: string; status: string; owner_speaker_id: string | null; owner_display: string | null; evidence_json: string }>('SELECT * FROM action_items WHERE meeting_id = ? ORDER BY created_at', [meeting.id]);
    expect(actions.map((a) => a.category)).toEqual(['assigned_action', 'pending_decision']); // no-evidence mention skipped
    expect(actions.every((a) => a.status === 'needs_review')).toBe(true);
    expect(actions[0].owner_speaker_id).toBe(transcript.speakerIds[1]);
    expect(actions[1].owner_display).toBe('Finance');
    expect(JSON.parse(actions[0].evidence_json)[0].segKey).toBe('s0005');

    const n = db().get<{ title: string; link: string }>("SELECT title, link FROM notifications WHERE user_id = ? AND kind = 'notes_ready'", [u.id])!;
    expect(n.title).toBe('AI notes ready');
    expect(n.link).toBe(`/meetings/${meeting.id}`);
    const indexed = db().get<{ n: number }>("SELECT COUNT(*) AS n FROM search_index WHERE doc_kind = 'notes' AND meeting_id = ?", [meeting.id]);
    expect(indexed?.n).toBe(1);
    const run = db().get<{ status: string; template_version_id: string; dropped_evidence: number }>('SELECT * FROM ai_runs WHERE job_id = ?', [notesJob.id])!;
    expect(run.status).toBe('completed');
    expect(run.dropped_evidence).toBe(1);
  });

  it('honest states: AI not configured, no transcript, Local Only', async () => {
    const noKey = makeAiUser({ key: false });
    const { meeting } = meetingWithTranscript(noKey.id, SAMPLE_LINES);
    expect(notesEstimate(noKey.id, meeting.id, {})).toMatchObject({ available: false, reason: 'not_configured' });
    expect(() => requestNotesGeneration(noKey.id, meeting.id, {})).toThrow(/key|upgrade/i);
    try {
      requestNotesGeneration(noKey.id, meeting.id, {});
    } catch (e) {
      expect((e as ApiError).code).toBe('ai_not_configured');
    }
    const u = makeAiUser();
    const bare = createMeeting({ ownerId: u.id, source: 'browser', title: 'No transcript yet' });
    expect(() => requestNotesGeneration(u.id, bare.id, {})).toThrow(/no transcript/i);
    const { meeting: local, transcript } = meetingWithTranscript(u.id, SAMPLE_LINES);
    db().run('UPDATE meetings SET local_only = 1 WHERE id = ?', [local.id]);
    expect(notesEstimate(u.id, local.id, {})).toMatchObject({ available: false, reason: 'local_only' });
    onTranscriptFinal(local.id, transcript.versionId);
    await drainForTests();
    const j = jobsOf(u.id).find((x) => x.kind === 'notes.generate')!;
    expect(j.status).toBe('failed');
    expect(j.last_error_code).toBe('local_only');
    expect(notesCalls()).toHaveLength(0);
  });

  it('estimate is shown before generation (labelled tokens for BYOK)', () => {
    const u = makeAiUser();
    const { meeting } = meetingWithTranscript(u.id, SAMPLE_LINES);
    const e = notesEstimate(u.id, meeting.id, {});
    expect(e.available).toBe(true);
    if (e.available) {
      expect(e.wallet).toBe('byok');
      expect(e.unit).toBe('tokens');
      expect(e.amount).toBeGreaterThan(1000);
      expect(e.withinBudget).toBe(true);
    }
  });
});

describe('[APP07-F022][APP01-F022] automatic generation pauses above budget; approval re-queues', () => {
  it('waits with needs_approval, then runs with userApproved and the pinned template version', async () => {
    useModel({ approvalNeeded: true });
    const u = makeAiUser();
    const { meeting, transcript } = meetingWithTranscript(u.id, SAMPLE_LINES);
    onTranscriptFinal(meeting.id, transcript.versionId);
    await drainForTests();
    const waiting = jobsOf(u.id).find((j) => j.kind === 'notes.generate')!;
    expect(waiting.status).toBe('waiting');
    expect(waiting.wait_reason).toMatch(/^needs_approval/);
    expect(findArtifact(meeting.id, 'notes')).toBeUndefined();
    expect(getMeeting(meeting.id)!.status).toBe('transcript_ready');
    expect(db().get("SELECT 1 FROM notifications WHERE user_id = ? AND kind = 'notes_needs_approval'", [u.id])).toBeTruthy();
    const pinned = db().get<{ template_version_id: string }>('SELECT template_version_id FROM ai_runs WHERE job_id = ?', [waiting.id])!.template_version_id;

    const next = approveWaitingJob(u.id, waiting.id);
    expect(next.status).toBe('pending');
    await drainForTests();
    const after = jobsOf(u.id).filter((j) => j.kind === 'notes.generate');
    expect(after.find((j) => j.id === waiting.id)!.status).toBe('cancelled');
    const approved = after.find((j) => j.id === next.id)!;
    expect(approved.status).toBe('completed');
    expect(JSON.parse(approved.payload_json)).toMatchObject({ userApproved: true, templateVersionId: pinned, approvedFromJobId: waiting.id });
    expect(notesOf(meeting.id).content.templateVersionId).toBe(pinned);
    expect(() => approveWaitingJob(u.id, approved.id)).toThrow(/not waiting/);
  });
});

describe('[APP07-F045] intelligent titles inside the notes call', () => {
  it('auto-applies an AI title only when the title is blank (fallback); otherwise offers suggestions', async () => {
    const u = makeAiUser();
    const blank = createMeeting({ ownerId: u.id, source: 'browser' });
    expect(blank.title_source).toBe('fallback');
    const t = addTranscript(blank.id, u.id, SAMPLE_LINES);
    onTranscriptFinal(blank.id, t.versionId);
    const { meeting: titled, transcript } = meetingWithTranscript(u.id, SAMPLE_LINES, 'Vendor sync (my title)');
    onTranscriptFinal(titled.id, transcript.versionId);
    await drainForTests();
    expect(getMeeting(blank.id)).toMatchObject({ title: 'Billing vendor decision', title_source: 'ai' });
    expect(getMeeting(titled.id)).toMatchObject({ title: 'Vendor sync (my title)', title_source: 'user' });
    // Speaker keys are stripped from titles; too-short titles dropped.
    expect(titleSuggestionsFor(titled.id)).toEqual(['Billing vendor decision', 'vendor review']);
    expect(notesView(u.id, titled.id).titleSuggestions).toEqual(['Billing vendor decision', 'vendor review']);
    // No separate cloud call just for a title: one notes call per meeting, no 'title' activity.
    expect(gen.mock.calls.some(([i]) => (i as AnyInput).activity === 'title')).toBe(false);
    expect(notesCalls()).toHaveLength(2);
  });
});

describe('[APP07-F042] official notes never use My Thoughts; private personal summary', () => {
  it('excludes thoughts from official notes and builds an owner-only Office Diary summary from selected thoughts', async () => {
    const u = makeAiUser();
    const { meeting, transcript } = meetingWithTranscript(u.id, SAMPLE_LINES);
    const thoughtId = newId();
    const now = Date.now();
    db().run(
      "INSERT INTO personal_notes (id, owner_id, kind, meeting_id, body, created_at, updated_at) VALUES (?, ?, 'my_thought', ?, 'SECRET-THOUGHT-7731 the budget will slip', ?, ?)",
      [thoughtId, u.id, meeting.id, now, now],
    );
    onTranscriptFinal(meeting.id, transcript.versionId);
    await drainForTests();
    for (const [input] of gen.mock.calls) expect(JSON.stringify(input)).not.toContain('SECRET-THOUGHT-7731');
    const officialBefore = listVersions(findArtifact(meeting.id, 'notes')!.id).length;

    requestPersonalSummary(u.id, meeting.id, [thoughtId]);
    await drainForTests();
    const call = gen.mock.calls.find(([i]) => (i as AnyInput).activity === 'diary_ai')![0] as AnyInput;
    expect(call.untrusted.map((p) => p.source)).toEqual(['transcript', 'my_thoughts']);
    expect(call.untrusted[1].text).toContain('SECRET-THOUGHT-7731');
    const view = personalSummaryView(u.id, meeting.id);
    expect(view.summaries).toHaveLength(1);
    const body = view.summaries[0].body;
    expect(body).toContain('## From the meeting (facts)');
    expect(body).toContain('## My interpretations (from my thoughts — not facts)');
    expect(body).toContain('Acme was chosen');
    expect(body).not.toContain('Unsupported fact'); // facts must be evidence-linked
    expect(body).not.toContain('Not from a thought'); // interpretations must come from selected thoughts
    expect(view.summaries[0].thoughtIds).toEqual([thoughtId]);
    const row = db().get<{ kind: string; source: string }>("SELECT kind, source FROM personal_notes WHERE owner_id = ? AND kind = 'personal_summary'", [u.id])!;
    expect(row).toEqual({ kind: 'personal_summary', source: 'ai' });
    // Official notes untouched by the personal summary.
    expect(listVersions(findArtifact(meeting.id, 'notes')!.id).length).toBe(officialBefore);
    expect(JSON.stringify(notesOf(meeting.id).content)).not.toContain('SECRET-THOUGHT');
  });
});

describe('[APP07-F043] non-destructive editing, regeneration, versions, merge, restore, publish', () => {
  it('never silently overwrites edits; drafts stay separate from published', async () => {
    const u = makeAiUser();
    const { meeting, transcript } = meetingWithTranscript(u.id, SAMPLE_LINES);
    onTranscriptFinal(meeting.id, transcript.versionId);
    await drainForTests();
    const v1 = notesOf(meeting.id).v;

    const edit = saveNotesEdit(u.id, meeting.id, {
      baseVersionId: v1.id,
      summary: 'My corrected summary.',
      sections: [{ key: 'actions', markdown: 'Edited intro', items: [{ id: notesOf(meeting.id).content.sections[2].items![0].id, text: 'Send the signed contract draft to legal', due: 'Friday 5pm' }] }],
    });
    expect(edit.version.origin).toBe('edit');
    const v2 = notesOf(meeting.id);
    expect(v2.content.editedSections?.sort()).toEqual(['actions', 'summary']);
    expect(v2.content.sections[2].items![0].ownerSpeakerId).toBe(transcript.speakerIds[1]); // owners preserved
    expect(getArtifact(v2.art.id)!.published_version_id).toBe(v1.id); // edit is a draft
    expect(publishedNotesFor(meeting.id, 'recipient')!.versionId).toBe(v1.id);
    // Stale base → conflict, never an overwrite.
    expect(() => saveNotesEdit(u.id, meeting.id, { baseVersionId: v1.id, summary: 'stale', sections: [] })).toThrow(/changed elsewhere/);

    // Regeneration while the current version holds edits → pending, not current.
    requestNotesGeneration(u.id, meeting.id, {});
    await drainForTests();
    const view = notesView(u.id, meeting.id);
    expect(view.notes!.current.meta.id).toBe(edit.version.id);
    expect(view.notes!.pending?.origin).toBe('regenerate');
    const pendingId = view.notes!.pending!.id;
    expect(() => useNotesVersion(u.id, meeting.id, pendingId, 'stale-id')).toThrow(/changed elsewhere/);

    // Selective merge: summary from my edit, decisions from the regenerated version.
    const merged = mergeNotesVersions(u.id, meeting.id, { baseVersionId: edit.version.id, otherVersionId: pendingId, summaryFrom: 'base', sections: [{ key: 'decisions', from: 'other' }] });
    const mc = versionContent<NotesContent>(getVersion(merged.id))!;
    expect(mc.summary).toBe('My corrected summary.');
    expect(merged.origin).toBe('merge');

    useNotesVersion(u.id, meeting.id, pendingId, merged.id);
    expect(notesOf(meeting.id).v.id).toBe(pendingId);
    const restored = restoreNotesVersion(u.id, meeting.id, edit.version.id);
    expect(restored.origin).toBe('restore');
    expect(versionContent<NotesContent>(getVersion(restored.id))!.summary).toBe('My corrected summary.');
    expect(listVersions(v1.artifact_id).length).toBe(5);

    publishNotes(u.id, meeting.id, restored.id);
    expect(publishedNotesFor(meeting.id, 'recipient')!.versionId).toBe(restored.id);
    expect(getMeeting(meeting.id)!.published_notes_version_id).toBe(restored.id);
  });

  it('regenerates a single section and keeps the rest', async () => {
    const u = makeAiUser();
    const { meeting, transcript } = meetingWithTranscript(u.id, SAMPLE_LINES);
    onTranscriptFinal(meeting.id, transcript.versionId);
    await drainForTests();
    const before = notesOf(meeting.id).content;
    requestNotesGeneration(u.id, meeting.id, { sectionKey: 'risks' });
    await drainForTests();
    const after = notesOf(meeting.id);
    expect(after.v.origin).toBe('section_regen');
    expect(after.content.sections.find((s) => s.key === 'risks')!.items!.map((i) => i.text)).toEqual(['Vendor lock-in with Acme']);
    expect(after.content.sections.find((s) => s.key === 'decisions')).toEqual(before.sections.find((s) => s.key === 'decisions'));
    expect(() => requestNotesGeneration(u.id, meeting.id, { sectionKey: 'nope' })).toThrow(/not part/);
  });
});

describe('[APP01-F017.2] regeneration never changes action owners', () => {
  it('keeps existing action items (and any reassigned owner) untouched and adds no duplicates', async () => {
    const u = makeAiUser();
    const { meeting, transcript } = meetingWithTranscript(u.id, SAMPLE_LINES);
    onTranscriptFinal(meeting.id, transcript.versionId);
    await drainForTests();
    const first = db().all<{ id: string; updated_at: number }>('SELECT id, updated_at FROM action_items WHERE meeting_id = ?', [meeting.id]);
    // Simulate the separate, authorised reassignment workflow.
    db().run("UPDATE action_items SET owner_speaker_id = ? WHERE category = 'assigned_action' AND meeting_id = ?", [transcript.speakerIds[0], meeting.id]);
    requestNotesGeneration(u.id, meeting.id, {});
    await drainForTests();
    const rows = db().all<{ id: string; owner_speaker_id: string | null }>('SELECT id, owner_speaker_id FROM action_items WHERE meeting_id = ?', [meeting.id]);
    expect(rows.map((r) => r.id).sort()).toEqual(first.map((r) => r.id).sort());
    expect(rows.find((r) => r.owner_speaker_id !== null)!.owner_speaker_id).toBe(transcript.speakerIds[0]);
  });
});

describe('[APP01-F039.1] template change safety', () => {
  it('in-progress generation keeps its template version; edits and deletion never affect past notes', async () => {
    const u = makeAiUser();
    const { meeting, transcript } = meetingWithTranscript(u.id, SAMPLE_LINES);
    const minutes = listLibrary(u.id, { type: 'note' }).find((t) => t.builtinKey === 'detailed_minutes')!;
    gen.mockImplementation((async (input: AnyInput) => fakeResult(input.schema.parse({ ...notesOutput(), sections: [{ key: 'summary', markdown: 'S', items: [] }] }))) as never);
    requestNotesGeneration(u.id, meeting.id, { templateId: minutes.id });
    // The template is edited while the job is queued.
    updateItem(u.id, minutes.id, { config: { kind: 'note', sections: [{ key: 'summary', title: 'Summary only', kind: 'summary' }] } });
    await drainForTests();
    const c = notesOf(meeting.id).content;
    expect(c.templateVersionId).toBe(minutes.currentVersionId);
    expect(c.sections.map((s) => s.title)).toEqual(['Summary', 'Discussion', 'Decisions', 'Actions', 'Unanswered questions']);
    void transcript;
    deleteItem(u.id, minutes.id);
    expect(notesOf(meeting.id).content.templateName).toBe('Detailed Meeting Minutes');
    expect(db().get('SELECT 1 FROM library_item_versions WHERE id = ?', [c.templateVersionId])).toBeTruthy();
  });

  it('a new default applies to new meetings only', async () => {
    const u = makeAiUser();
    const before = createMeeting({ ownerId: u.id, source: 'browser', title: 'Old meeting' });
    await new Promise((r) => setTimeout(r, 5));
    const minutes = listLibrary(u.id, { type: 'note' }).find((t) => t.builtinKey === 'detailed_minutes')!;
    setDefaultTemplate(u.id, 'note', minutes.id);
    await new Promise((r) => setTimeout(r, 5));
    const after = createMeeting({ ownerId: u.id, source: 'browser', title: 'New meeting' });
    expect(resolveTemplate(u.id, 'note', { meeting: before })!.item.builtin_key).toBe('executive_summary');
    expect(resolveTemplate(u.id, 'note', { meeting: after })).toMatchObject({ source: 'default_at_creation' });
    expect(resolveTemplate(u.id, 'note', { meeting: after })!.item.id).toBe(minutes.id);
  });
});

describe('[APP01-F039.2] checklist scorecard section', () => {
  it('counts coverage only with evidence and never adds or drops checklist items', async () => {
    const u = makeAiUser();
    const tpl = createItem(u.id, {
      type: 'note',
      name: 'Workshop notes',
      config: {
        kind: 'note',
        sections: [{ key: 'coverage', title: 'Coverage', kind: 'scorecard', checklist: [{ key: 'vendor', label: 'Vendor chosen' }, { key: 'budget', label: 'Budget agreed' }, { key: 'timeline', label: 'Timeline agreed' }] }],
      },
    });
    gen.mockImplementation((async (input: AnyInput) =>
      fakeResult(
        input.schema.parse({
          ...notesOutput(),
          sections: [
            {
              key: 'coverage',
              markdown: '',
              items: [
                it_('checklist', 'Vendor chosen', ['s0004'], { checklistKey: 'vendor', covered: true }),
                it_('checklist', 'Budget agreed', [], { checklistKey: 'budget', covered: true, status: 'not_established' }),
                it_('checklist', 'Invented extra item', ['s0001'], { checklistKey: 'extra', covered: true }),
              ],
            },
          ],
        }),
      )) as never);
    const { meeting } = meetingWithTranscript(u.id, SAMPLE_LINES);
    requestNotesGeneration(u.id, meeting.id, { templateId: tpl.id });
    await drainForTests();
    const s = notesOf(meeting.id).content.sections[0];
    expect(s.kind).toBe('scorecard');
    expect(s.score).toEqual({ covered: 1, total: 3 });
    expect(s.items!.map((i) => [i.text, i.covered, i.status])).toEqual([
      ['Vendor chosen', true, 'established'],
      ['Budget agreed', false, 'not_established'],
      ['Timeline agreed', false, 'not_established'],
    ]);
    expect(JSON.stringify(s)).not.toMatch(/ownerSpeakerId":"[^n]/); // no person attached to coverage
  });
});

describe('[APP07-F009][APP07-F010] private contact names never persist in shareable text', () => {
  it('stores speaker tokens / recipient-safe labels; owner labels resolve only at owner render time', async () => {
    const u = makeAiUser();
    const { meeting, transcript } = meetingWithTranscript(u.id, SAMPLE_LINES);
    db().run("UPDATE speakers SET display_label = 'Priya Contactname', label_source = 'contact', label_visibility = 'owner_only' WHERE id = ?", [transcript.speakerIds[1]]);
    gen.mockImplementation((async (input: AnyInput) => {
      if (input.activity !== 'notes') throw new AiError('not_configured', 'test');
      const out = notesOutput();
      out.attention[0].title = '{{S2}} sends the contract draft to legal';
      return fakeResult(input.schema.parse(out));
    }) as never);
    onTranscriptFinal(meeting.id, transcript.versionId);
    await drainForTests();
    const content = notesOf(meeting.id).content;
    expect(JSON.stringify(content)).not.toContain('Priya');
    expect(content.summary).toContain(`{{speaker:${transcript.speakerIds[1]}}}`);
    const titles = db().all<{ title: string }>('SELECT title FROM action_items WHERE meeting_id = ?', [meeting.id]).map((r) => r.title);
    expect(titles).toContain('Speaker 2 sends the contract draft to legal');
    expect(titles.join(' ')).not.toContain('Priya');
    const indexed = db().all<{ body: string }>('SELECT body FROM search_index WHERE meeting_id = ?', [meeting.id]).map((r) => r.body).join(' ');
    expect(indexed).not.toContain('Priya');
    // The owner's own view still shows the contact name (render time).
    expect(notesView(u.id, meeting.id).speakers[transcript.speakerIds[1]].label).toBe('Priya Contactname');
    expect(publishedNotesFor(meeting.id, 'recipient')!.speakers[transcript.speakerIds[1]].label).toBe('Speaker 2');
  });
});
