import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { z } from 'zod';

vi.mock('@/server/services/cs10-ai/gateway', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/server/services/cs10-ai/gateway')>();
  return { ...actual, generateStructured: vi.fn() };
});

import { AiError, generateStructured, type GenerateInput } from '@/server/services/cs10-ai/gateway';
import { db } from '@/server/db';
import { drainForTests } from '@/server/services/cs05-processing/worker';
import { findArtifact, getVersion, versionContent } from '@/server/services/cs02-core/versioning';
import {
  applyMindNoteOps,
  createAnnotation,
  createPin,
  deletePin,
  mindNoteEstimate,
  mindNoteForAudience,
  mindNoteView,
  publishMindNote,
  requestMindNote,
  resolvePinNode,
  saveMindNoteEdit,
  updatePin,
} from '@/server/services/cs10-ai/mindnote';
import type { MindNoteContent } from '@/components/mindnote/types';
import { fakeResult, makeAiUser, meetingWithTranscript, SAMPLE_LINES } from './ai-helpers';

const gen = vi.mocked(generateStructured);
type AnyInput = GenerateInput<z.ZodType>;

const n = (key: string, parentKey: string | null, kind: string, label: string, evidence: string[], speakers: string[] = []) => ({ key, parentKey, kind, label, detail: null, evidence, speakers });

function mindOutput(variant: 'a' | 'b' = 'a') {
  return {
    centralTopic: 'Billing vendor selection',
    nodes: [
      n('n1', null, 'topic', 'Vendor options', [], ['S1']),
      n('n2', 'n1', 'point', 'Acme has the most complete API', ['s0001'], ['S2']),
      n('n3', 'n1', 'risk', 'Beta Corp outages', ['s0003']),
      n('n4', 'n1', 'decision', variant === 'a' ? 'Go with Acme' : 'Go with Acme', ['s0004']),
      n('n5', null, 'topic', 'Follow-ups', []),
      n('n6', 'n5', 'action', 'Send contract draft to legal', ['s0005'], ['S2']),
      n('n7', 'n5', 'question', 'Confirm budget with Finance', ['s0006']),
      n('n8', null, 'topic', 'Invented topic with nothing under it', []),
      n('n9', 'n1', 'point', 'Fabricated point', ['s9999']),
      n('n10', 'n11', 'subtopic', 'Cycle A', ['s0002']),
      n('n11', 'n10', 'subtopic', 'Cycle B', ['s0002']),
    ],
    relationships: [
      { fromKey: 'n3', toKey: 'n4', kind: 'stated', label: 'led to', evidence: ['s0004'] },
      { fromKey: 'n2', toKey: 'n6', kind: 'stated', label: 'claimed without evidence', evidence: [] },
      { fromKey: 'n2', toKey: 'n404', kind: 'suggested', label: null, evidence: [] },
    ],
    evolutions: [
      {
        topic: 'Vendor choice',
        nodeKey: 'n4',
        steps: [
          { stage: 'proposal', text: 'Use Acme', evidence: ['s0001'], speaker: 'S2' },
          { stage: 'alternative', text: 'Beta Corp is cheaper', evidence: ['s0002'], speaker: 'S1' },
          { stage: 'objection', text: 'Beta Corp outages', evidence: ['s0003'], speaker: 'S2' },
          { stage: 'decision', text: 'Go with Acme', evidence: ['s0004'], speaker: 'S1' },
          { stage: 'clarification', text: 'Invented step', evidence: [], speaker: null },
        ],
        outcome: 'decided',
        outcomeEvidence: ['s0004'],
      },
      { topic: 'Budget', nodeKey: 'n7', steps: [{ stage: 'proposal', text: 'Confirm with Finance', evidence: ['s0006'], speaker: 'S1' }], outcome: 'unresolved', outcomeEvidence: ['s0006'] },
      { topic: 'Timeline', nodeKey: null, steps: [{ stage: 'proposal', text: 'Launch in Q3', evidence: ['s0001'], speaker: null }], outcome: 'unresolved', outcomeEvidence: [] },
      { topic: 'Claimed decision', nodeKey: null, steps: [{ stage: 'proposal', text: 'Hire', evidence: ['s0002'], speaker: null }], outcome: 'decided', outcomeEvidence: [] },
    ],
  };
}

let variant: 'a' | 'b' = 'a';
beforeEach(() => {
  variant = 'a';
  gen.mockReset();
  gen.mockImplementation((async (input: AnyInput) => {
    if (input.activity !== 'mindnote') throw new AiError('not_configured', 'test');
    return fakeResult(input.schema.parse(mindOutput(variant)));
  }) as never);
});

function current(meetingId: string) {
  const art = findArtifact(meetingId, 'mindnote')!;
  const v = getVersion(art.current_version_id!)!;
  return { art, v, c: versionContent<MindNoteContent>(v)! };
}

async function generated() {
  const u = makeAiUser();
  const { meeting, transcript } = meetingWithTranscript(u.id, SAMPLE_LINES);
  requestMindNote(u.id, meeting.id, null);
  await drainForTests();
  return { u, meeting, transcript, ...current(meeting.id) };
}

describe('[UF-01] MindNote generation never invents', () => {
  it('keeps only evidence-linked nodes, breaks cycles, labels relationships honestly', async () => {
    const { c, transcript } = await generated();
    const labels = c.nodes.map((x) => x.label);
    expect(labels).toContain('Billing vendor selection');
    expect(labels).not.toContain('Invented topic with nothing under it');
    expect(labels).not.toContain('Fabricated point');
    // Structural topic inherits evidence from its children (every node evidence-linked, T-9.5).
    const vendor = c.nodes.find((x) => x.label === 'Vendor options')!;
    expect(vendor.evidence.length).toBeGreaterThan(0);
    for (const node of c.nodes.filter((x) => x.kind !== 'root')) expect(node.evidence.length).toBeGreaterThan(0);
    // Cycle broken → both subtopics attach to an existing node.
    const ids = new Set(c.nodes.map((x) => x.id));
    for (const node of c.nodes) if (node.parentId) expect(ids.has(node.parentId)).toBe(true);
    // Speakers are stable ids from keys and evidence.
    expect(c.nodes.find((x) => x.label === 'Acme has the most complete API')!.speakerIds).toContain(transcript.speakerIds[1]);
    // Stated without evidence → downgraded to suggested; unknown target dropped.
    expect(c.relationships.map((r) => [r.label, r.kind])).toEqual([
      ['led to', 'stated'],
      ['claimed without evidence', 'suggested'],
    ]);
  });

  it('[UF-01.2] Discussion Evolution: steps need evidence; unresolved is never invented', async () => {
    const { c } = await generated();
    const byTopic = Object.fromEntries(c.evolutions.map((e) => [e.topic, e]));
    expect(byTopic['Vendor choice'].steps.map((s) => s.stage)).toEqual(['proposal', 'alternative', 'objection', 'decision']);
    expect(byTopic['Vendor choice'].outcome).toBe('decided');
    expect(byTopic['Budget'].outcome).toBe('unresolved'); // explicitly left open, with evidence
    expect(byTopic['Timeline'].outcome).toBe('not_established'); // claimed unresolved without evidence
    expect(byTopic['Claimed decision'].outcome).toBe('not_established'); // claimed decided without a decision step
  });

  it('cost transparency and honest states', async () => {
    const u = makeAiUser();
    const { meeting } = meetingWithTranscript(u.id, SAMPLE_LINES);
    const e = mindNoteEstimate(u.id, meeting.id, null);
    expect(e.available).toBe(true);
    const noKey = makeAiUser({ key: false });
    const { meeting: m2 } = meetingWithTranscript(noKey.id, SAMPLE_LINES);
    expect(mindNoteEstimate(noKey.id, m2.id, null)).toMatchObject({ available: false, reason: 'not_configured' });
    expect(() => requestMindNote(noKey.id, m2.id, null)).toThrow(/key|upgrade/i);
  });

  it('action/question nodes link to Action Center items by evidence', async () => {
    const u = makeAiUser();
    const { meeting } = meetingWithTranscript(u.id, SAMPLE_LINES);
    const now = Date.now();
    db().run(
      `INSERT INTO action_items (id, owner_id, meeting_id, category, title, status, evidence_json, created_at, updated_at) VALUES ('ai-1', ?, ?, 'assigned_action', 'Send the contract', 'needs_review', ?, ?, ?)`,
      [u.id, meeting.id, JSON.stringify([{ segKey: 's0005', startMs: 50000, endMs: 59000 }]), now, now],
    );
    requestMindNote(u.id, meeting.id, null);
    await drainForTests();
    const { c } = current(meeting.id);
    expect(c.nodes.find((x) => x.kind === 'action')!.actionItemId).toBe('ai-1');
    expect(mindNoteView(u.id, meeting.id).actionItems.map((a) => a.id)).toEqual(['ai-1']);
  });
});

describe('[UF-01][APP07-F043] non-destructive MindNote editing', () => {
  it('applies edit ops as a new version and rejects stale bases', async () => {
    const { u, meeting, v, c } = await generated();
    const topic = c.nodes.find((x) => x.label === 'Follow-ups')!;
    const risk = c.nodes.find((x) => x.kind === 'risk')!;
    const saved = saveMindNoteEdit(u.id, meeting.id, {
      baseVersionId: v.id,
      ops: [
        { op: 'rename', nodeId: topic.id, label: 'Next steps' },
        { op: 'add', parentId: topic.id, label: 'Book kickoff', kind: 'action', evidenceSegKeys: ['s0005', 'bogus'] },
        { op: 'remove', nodeId: risk.id },
      ],
    });
    const next = versionContent<MindNoteContent>(getVersion(saved.id))!;
    expect(next.nodes.find((x) => x.id === topic.id)!.label).toBe('Next steps');
    const added = next.nodes.find((x) => x.label === 'Book kickoff')!;
    expect(added.userAdded).toBe(true);
    expect(added.evidence.map((e) => e.segKey)).toEqual(['s0005']);
    expect(next.nodes.some((x) => x.id === risk.id)).toBe(false);
    expect(next.relationships.some((r) => r.fromId === risk.id || r.toId === risk.id)).toBe(false);
    expect(next.editedNodeIds).toContain(topic.id);
    expect(() => saveMindNoteEdit(u.id, meeting.id, { baseVersionId: v.id, ops: [{ op: 'rename', nodeId: topic.id, label: 'x' }] })).toThrow(/changed elsewhere/);
    // Regeneration while edited → pending, current keeps the edits.
    requestMindNote(u.id, meeting.id, null);
    await drainForTests();
    const view = mindNoteView(u.id, meeting.id);
    expect(view.mindnote!.current.meta.id).toBe(saved.id);
    expect(view.mindnote!.pending?.origin).toBe('regenerate');
  });

  it('rejects invalid ops (root removal, moving under itself)', () => {
    const content: MindNoteContent = {
      templateId: null, templateVersionId: null, templateName: 't', sourceTranscriptVersionId: null, engine: 'e', generatedAt: 0, centralTopic: 'C', rootId: 'r', layout: 'tree', theme: 'calm', relationships: [], evolutions: [],
      nodes: [
        { id: 'r', parentId: null, kind: 'root', label: 'C', detail: null, evidence: [], speakerIds: [], actionItemId: null },
        { id: 'a', parentId: 'r', kind: 'topic', label: 'A', detail: null, evidence: [], speakerIds: [], actionItemId: null },
        { id: 'b', parentId: 'a', kind: 'point', label: 'B', detail: null, evidence: [], speakerIds: [], actionItemId: null },
      ],
    };
    expect(() => applyMindNoteOps(content, [{ op: 'remove', nodeId: 'r' }], () => [])).toThrow(/central topic/);
    expect(() => applyMindNoteOps(content, [{ op: 'move', nodeId: 'a', parentId: 'b' }], () => [])).toThrow(/under itself/);
    expect(applyMindNoteOps(content, [{ op: 'move', nodeId: 'b', parentId: 'r' }], () => []).nodes.find((x) => x.id === 'b')!.parentId).toBe('r');
  });
});

describe('[UF-01.1] Pins and private annotations', () => {
  it('pins are owner-only anchors with Office Diary notes that survive regeneration', async () => {
    const { u, meeting, c } = await generated();
    const decision = c.nodes.find((x) => x.kind === 'decision')!;
    const pin = createPin(u.id, meeting.id, { nodeId: decision.id, label: 'Key call', category: 'Decision', note: 'Check with Finance' });
    expect(pin).toMatchObject({ label: 'Key call', category: 'Decision', resolvedNodeId: decision.id, tMs: 40_000 });
    expect(pin.note?.body).toBe('Check with Finance');
    const anchor = db().get<{ type: string; visibility: string; target_kind: string }>('SELECT type, visibility, target_kind FROM anchors WHERE id = ?', [pin.id])!;
    expect(anchor).toEqual({ type: 'pin', visibility: 'owner', target_kind: 'mindnote_node' });
    expect(db().get<{ kind: string }>("SELECT kind FROM personal_notes WHERE linked_id = ? AND kind = 'pin_note'", [pin.id])!.kind).toBe('pin_note');
    // Same node pinned twice → one pin.
    expect(createPin(u.id, meeting.id, { nodeId: decision.id }).id).toBe(pin.id);
    // Regenerate: deterministic ids keep the pin resolved.
    variant = 'b';
    requestMindNote(u.id, meeting.id, null);
    await drainForTests();
    expect(mindNoteView(u.id, meeting.id).pins[0].resolvedNodeId).toBeTruthy();
    // Resolution falls back to label, then evidence.
    const regenerated = current(meeting.id).c;
    expect(resolvePinNode({ nodeId: 'gone', nodeLabel: 'go with acme', evidenceSegKeys: [] }, regenerated)).toBe(regenerated.nodes.find((x) => x.kind === 'decision')!.id);
    expect(resolvePinNode({ nodeId: 'gone', nodeLabel: 'renamed', evidenceSegKeys: ['s0003'] }, regenerated)).toBeTruthy();
    expect(resolvePinNode({ nodeId: 'gone', nodeLabel: 'renamed', evidenceSegKeys: ['zzz'] }, regenerated)).toBeNull();
    const up = updatePin(u.id, meeting.id, pin.id, { note: '', label: 'Renamed pin' });
    expect(up.note).toBeNull();
    expect(up.label).toBe('Renamed pin');
    deletePin(u.id, meeting.id, pin.id);
    expect(mindNoteView(u.id, meeting.id).pins).toHaveLength(0);
  });

  it('annotations are private personal notes and never appear in the shared (published) view', async () => {
    const { u, meeting, v, c } = await generated();
    createAnnotation(u.id, meeting.id, c.nodes[1].id, 'My private aside');
    expect(mindNoteView(u.id, meeting.id).annotations.map((a) => a.body)).toEqual(['My private aside']);
    expect(db().get<{ kind: string }>("SELECT kind FROM personal_notes WHERE body = 'My private aside'")!.kind).toBe('mindnote_annotation');
    expect(mindNoteForAudience(meeting.id, 'recipient')).toBeNull(); // private by default
    publishMindNote(u.id, meeting.id, v.id);
    const shared = mindNoteForAudience(meeting.id, 'recipient')!;
    expect(shared.versionId).toBe(v.id);
    expect(JSON.stringify(shared)).not.toContain('My private aside');
  });
});
