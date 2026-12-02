import { describe, expect, it, vi } from 'vitest';

vi.mock('@/server/services/cs10-ai/gateway', async (importOriginal) => {
  const mod = await importOriginal<typeof import('@/server/services/cs10-ai/gateway')>();
  return { ...mod, generateStructured: vi.fn() };
});

import { db } from '@/server/db';
import { makeMeeting, makeUser } from '../helpers/factories';
import { createVersion, ensureArtifact } from '@/server/services/cs02-core/versioning';
import { insertSegments } from '@/server/services/cs02-core/segments';
import { ensureSpeaker, listSpeakers, speakerMap } from '@/server/services/cs02-core/speakers';
import { updateSettings, getSettings } from '@/server/services/cs01-identity/settings';
import { generateStructured } from '@/server/services/cs10-ai/gateway';
import type { TranscriptContent } from '@/lib/contracts';
import {
  addContacts,
  assignContact,
  contactOnlyLabels,
  deleteAllContacts,
  deleteContact,
  exportSpeakerLabels,
  listContacts,
  matchContactName,
  speakerMapForAi,
  suggestContactMatches,
  unlinkContact,
} from '@/server/services/cs08-speakers/contacts';
import { insertClaim } from '@/server/services/cs08-speakers/identity';
import { mergeSpeakers } from '@/server/services/cs08-speakers/merge-split';
import { renameSpeaker } from '@/server/services/cs08-speakers/rename';
import { runClueSuggestions } from '@/server/services/cs08-speakers/clues';
import { identityReminder } from '@/server/services/cs08-speakers/warnings';
import { speakersOverview } from '@/server/services/cs08-speakers/overview';

const owner = makeUser({ name: 'Owner' });
const PRIVATE = 'Rosalind Okonkwo-Private';

function setup() {
  const m = makeMeeting(owner.id);
  const art = ensureArtifact({ meetingId: m.id, ownerId: owner.id, kind: 'transcript' });
  const v = createVersion<TranscriptContent>({
    artifactId: art.id,
    origin: 'engine',
    content: { engine: 'test', language: 'en', segmentCount: 3, durationMs: 6000, channels: [], kind: 'post' },
    createdBy: null,
  });
  const [a, b] = [ensureSpeaker(m.id, 'A'), ensureSpeaker(m.id, 'B')];
  insertSegments(v.id, [
    { segKey: 's0', channelId: null, speakerId: a.id, startMs: 0, endMs: 1000, text: 'Morning all, Rosalind here.' },
    { segKey: 's1', channelId: null, speakerId: b.id, startMs: 1000, endMs: 2000, text: 'Hi Rosalind.' },
    { segKey: 's2', channelId: null, speakerId: a.id, startMs: 2000, endMs: 3000, text: 'Let us begin.' },
  ]);
  addContacts(owner.id, [{ name: PRIVATE, aliases: ['Rosalind'] }]);
  const contact = listContacts(owner.id).find((c) => c.name === PRIVATE)!;
  return { m, v, a, b, contact };
}

describe('[APP07-F010] private contact names are never shared', () => {
  it('owner sees the contact name; recipients, AI and default exports see Speaker N', () => {
    const { m, a, contact } = setup();
    assignContact({ meetingId: m.id, ownerId: owner.id, actorId: owner.id, speakerId: a.id, contactId: contact.id });
    expect(listSpeakers(m.id)[0]).toMatchObject({ display_label: PRIVATE, label_visibility: 'owner_only', label_source: 'contact' });
    expect(speakerMap(m.id, 'owner').get(a.id)?.label).toBe(PRIVATE);
    expect(speakerMap(m.id, 'recipient').get(a.id)?.label).toBe('Speaker 1');
    expect(JSON.stringify([...speakerMap(m.id, 'recipient').values()])).not.toContain('Okonkwo');
    expect(JSON.stringify([...speakerMapForAi(m.id).values()])).not.toContain('Okonkwo');
    expect(contactOnlyLabels(m.id)).toEqual([{ speakerId: a.id, ownerLabel: PRIVATE, sharedLabel: 'Speaker 1' }]);
    expect(getSettings(owner.id).contactNameExportDefault).toBe('ask'); // OQ-39 placeholder default for the export prompt
    expect(exportSpeakerLabels(m.id, { includeContactNames: false }).get(a.id)?.label).toBe('Speaker 1');
    expect(exportSpeakerLabels(m.id, { includeContactNames: true }).get(a.id)?.label).toBe(PRIVATE);
    expect(identityReminder(m.id).ownerOnly).toBe(1);
  });

  it('a merged duplicate of a contact-named speaker also shows Speaker N to recipients', () => {
    const { m, a, b, contact } = setup();
    assignContact({ meetingId: m.id, ownerId: owner.id, actorId: owner.id, speakerId: a.id, contactId: contact.id });
    mergeSpeakers({ meetingId: m.id, ownerId: owner.id, actorId: owner.id, sourceId: b.id, targetId: a.id });
    expect(speakerMap(m.id, 'recipient').get(b.id)?.label).toBe('Speaker 1');
    expect(speakerMap(m.id, 'owner').get(b.id)?.label).toBe(PRIVATE);
  });

  it('never sends contact names to cloud AI (clue job uses automatic labels only)', async () => {
    const { m, v, a, contact } = setup();
    assignContact({ meetingId: m.id, ownerId: owner.id, actorId: owner.id, speakerId: a.id, contactId: contact.id });
    vi.mocked(generateStructured).mockResolvedValueOnce({ data: { speakers: [], mentioned: [] }, usage: { inputTokens: 1, outputTokens: 1 }, model: 't', removedLinks: 0 });
    await runClueSuggestions({ meetingId: m.id, transcriptVersionId: v.id });
    const call = vi.mocked(generateStructured).mock.calls.at(-1)![0];
    const sent = JSON.stringify({ task: call.task, untrusted: call.untrusted });
    expect(sent).not.toContain('Okonkwo');
    expect(sent).toContain('Speaker 1');
  });

  it('audit records contain ids only, never the contact name', () => {
    const { m, a, contact } = setup();
    assignContact({ meetingId: m.id, ownerId: owner.id, actorId: owner.id, speakerId: a.id, contactId: contact.id });
    expect(JSON.stringify(db().all('SELECT * FROM audit_log'))).not.toContain('Okonkwo');
  });

  it('a later shared manual rename replaces the owner-only label (visibility follows the winning source)', () => {
    const { m, a, contact } = setup();
    assignContact({ meetingId: m.id, ownerId: owner.id, actorId: owner.id, speakerId: a.id, contactId: contact.id });
    renameSpeaker({ meetingId: m.id, ownerId: owner.id, actorId: owner.id, speakerId: a.id, label: 'Ros' });
    expect(listSpeakers(m.id)[0]).toMatchObject({ display_label: 'Ros', label_visibility: 'shared' });
    expect(contactOnlyLabels(m.id)).toEqual([]);
  });
});

describe('[APP07-F003.1][APP07-F010] contact matching: explicit permission, suggestions only, revocable', () => {
  it('requires the permission setting and only suggests (evidence, never proof)', () => {
    const { m, a } = setup();
    insertClaim({ meetingId: m.id, speakerId: a.id, source: 'clue', label: 'Rosalind', status: 'suggested', confidence: 0.8 });
    expect(() => suggestContactMatches(owner.id, m.id)).toThrow(/Contact matching is off/);
    updateSettings(owner.id, { contactMatchingEnabled: true });
    try {
      expect(suggestContactMatches(owner.id, m.id)).toEqual({ suggested: 1 });
      expect(suggestContactMatches(owner.id, m.id)).toEqual({ suggested: 0 }); // idempotent
      expect(listSpeakers(m.id)[0].display_label).toBe('Speaker 1'); // not applied
      const sug = speakersOverview(m.id, owner.id).suggestions.find((s) => s.source === 'contact')!;
      expect(sug).toMatchObject({ label: PRIVATE, ownerOnly: true });
      expect(() => insertClaim({ meetingId: m.id, speakerId: a.id, source: 'contact', label: 'x', status: 'auto_applied' })).toThrow();
    } finally {
      updateSettings(owner.id, { contactMatchingEnabled: false });
    }
  });

  it('never guesses between contacts sharing a first name', () => {
    const contacts = [
      { id: '1', name: 'Sam Patel', aliases: [], source: 'manual' as const },
      { id: '2', name: 'Sam Jones', aliases: [], source: 'manual' as const },
      { id: '3', name: 'Zoë Adams', aliases: [], source: 'manual' as const },
    ];
    expect(matchContactName('Sam', contacts)).toBeNull();
    expect(matchContactName('sam jones', contacts)?.contact.id).toBe('2');
    expect(matchContactName('Zoe', contacts)).toMatchObject({ kind: 'first_name', contact: { id: '3' } });
  });

  it('deleting a contact (or all contacts) removes every derived name', () => {
    const { m, a, contact } = setup();
    assignContact({ meetingId: m.id, ownerId: owner.id, actorId: owner.id, speakerId: a.id, contactId: contact.id });
    deleteContact(owner.id, contact.id);
    expect(listSpeakers(m.id)[0]).toMatchObject({ display_label: 'Speaker 1', label_visibility: 'shared' });
    expect(db().get<{ n: number }>('SELECT COUNT(*) AS n FROM speaker_name_claims WHERE contact_id = ?', [contact.id])?.n).toBe(0);
    const again = setup();
    assignContact({ meetingId: again.m.id, ownerId: owner.id, actorId: owner.id, speakerId: again.a.id, contactId: again.contact.id });
    unlinkContact({ meetingId: again.m.id, ownerId: owner.id, actorId: owner.id, speakerId: again.a.id });
    expect(listSpeakers(again.m.id)[0].display_label).toBe('Speaker 1');
    assignContact({ meetingId: again.m.id, ownerId: owner.id, actorId: owner.id, speakerId: again.a.id, contactId: again.contact.id });
    deleteAllContacts(owner.id);
    expect(listContacts(owner.id)).toEqual([]);
    expect(contactOnlyLabels(again.m.id)).toEqual([]);
  });

  it('contacts are private to their owner', () => {
    const other = makeUser();
    const { m, a, contact } = setup();
    expect(listContacts(other.id).map((c) => c.id)).not.toContain(contact.id);
    expect(() => assignContact({ meetingId: m.id, ownerId: other.id, actorId: other.id, speakerId: a.id, contactId: contact.id })).toThrow();
  });
});
