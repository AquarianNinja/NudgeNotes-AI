import 'server-only';
import { db } from '@/server/db';
import { newId } from '@/server/lib/ids';
import { badRequest, forbidden, notFound } from '@/server/lib/http';
import { getOwnedMeeting } from '@/server/services/cs02-core/meetings';
import { listSpeakers, speakerMap, type SpeakerRow } from '@/server/services/cs02-core/speakers';
import { getSettings } from '@/server/services/cs01-identity/settings';
import { audit } from './audit';
import { getSpeaker, insertClaim, listClaims, notifySpeakersChanged, recomputeSpeaker, recordLabelEvent, supersedeConfirmed } from './identity';
import { validateLabel } from './rename';

/**
 * Private contacts (APP07-F003.1 contact matching, APP07-F010 private contacts stay private).
 * - Owner-maintained list (typed, or picked with the browser Contact Picker API where supported).
 *   Only names are stored. Access needs the explicit, revocable setting `contactMatchingEnabled`.
 * - Matching runs on the owner's side only and produces SUGGESTIONS: a contact match is evidence,
 *   never proof — the owner confirms it.
 * - Contact-derived labels are `label_visibility = 'owner_only'`: recipients, exports, shares,
 *   search snippets for others, notifications and AI prompts get the automatic "Speaker N" label.
 * - Contacts are never sent to cloud AI (the clue job only sends automatic labels).
 */
export interface ContactDto {
  id: string;
  name: string;
  aliases: string[];
  source: 'manual' | 'contact_picker';
}

interface ContactRow {
  id: string;
  owner_id: string;
  name: string;
  aliases_json: string;
  source: 'manual' | 'contact_picker';
}

const MAX_CONTACTS = 2000;
const toDto = (r: ContactRow): ContactDto => ({ id: r.id, name: r.name, aliases: JSON.parse(r.aliases_json) as string[], source: r.source });

export function listContacts(ownerId: string): ContactDto[] {
  return db().all<ContactRow>('SELECT * FROM speaker_contacts WHERE owner_id = ? ORDER BY name COLLATE NOCASE', [ownerId]).map(toDto);
}

function ownContact(ownerId: string, id: string) {
  const r = db().get<ContactRow>('SELECT * FROM speaker_contacts WHERE id = ? AND owner_id = ?', [id, ownerId]);
  if (!r) throw notFound('Contact not found');
  return r;
}

const cleanAliases = (a: string[] | undefined) => [...new Set((a ?? []).map((x) => x.trim()).filter(Boolean))].slice(0, 10).map((x) => validateLabel(x));

export function addContacts(ownerId: string, contacts: { name: string; aliases?: string[] }[], source: ContactDto['source'] = 'manual') {
  const count = db().get<{ n: number }>('SELECT COUNT(*) AS n FROM speaker_contacts WHERE owner_id = ?', [ownerId])?.n ?? 0;
  if (count + contacts.length > MAX_CONTACTS) throw badRequest(`You can keep up to ${MAX_CONTACTS} private contacts.`);
  const existing = new Set(listContacts(ownerId).map((c) => c.name.toLowerCase()));
  const now = Date.now();
  let added = 0;
  db().tx(() => {
    for (const c of contacts) {
      const name = validateLabel(c.name);
      if (existing.has(name.toLowerCase())) continue;
      existing.add(name.toLowerCase());
      db().run('INSERT INTO speaker_contacts (id, owner_id, name, aliases_json, source, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?)', [
        newId(),
        ownerId,
        name,
        JSON.stringify(cleanAliases(c.aliases)),
        source,
        now,
        now,
      ]);
      added++;
    }
  });
  audit({ userId: ownerId, action: 'contacts.add', targetKind: 'user', targetId: ownerId, data: { added, source } });
  return { added };
}

export function updateContact(ownerId: string, id: string, patch: { name?: string; aliases?: string[] }) {
  const cur = ownContact(ownerId, id);
  const name = patch.name !== undefined ? validateLabel(patch.name) : cur.name;
  db().run('UPDATE speaker_contacts SET name = ?, aliases_json = ?, updated_at = ? WHERE id = ?', [
    name,
    patch.aliases !== undefined ? JSON.stringify(cleanAliases(patch.aliases)) : cur.aliases_json,
    Date.now(),
    id,
  ]);
  // Keep confirmed contact labels in step with the contact's name (still owner-only).
  if (name !== cur.name) {
    const claims = db().all<{ id: string; speaker_id: string }>("SELECT id, speaker_id FROM speaker_name_claims WHERE contact_id = ? AND status IN ('confirmed','suggested')", [id]);
    for (const c of claims) db().run('UPDATE speaker_name_claims SET label = ?, updated_at = ? WHERE id = ?', [name, Date.now(), c.id]);
    for (const c of claims) recomputeSpeaker(c.speaker_id);
  }
}

/** Delete a contact and every mapping derived from it (APP07-F010: mappings deletable). */
export function deleteContact(ownerId: string, id: string) {
  ownContact(ownerId, id);
  removeContactMappings(ownerId, [id]);
  db().run('DELETE FROM speaker_contacts WHERE id = ? AND owner_id = ?', [id, ownerId]);
  audit({ userId: ownerId, action: 'contacts.delete', targetKind: 'contact', targetId: id });
}

/** Revoke: delete all contacts and all contact-derived names. */
export function deleteAllContacts(ownerId: string) {
  const ids = db().all<{ id: string }>('SELECT id FROM speaker_contacts WHERE owner_id = ?', [ownerId]).map((r) => r.id);
  removeContactMappings(ownerId, ids);
  db().run('DELETE FROM speaker_contacts WHERE owner_id = ?', [ownerId]);
  audit({ userId: ownerId, action: 'contacts.delete_all', targetKind: 'user', targetId: ownerId, data: { count: ids.length } });
  return { deleted: ids.length };
}

function removeContactMappings(ownerId: string, contactIds: string[]) {
  if (!contactIds.length) return;
  const touched = new Map<string, string>(); // speakerId → meetingId
  for (const cid of contactIds) {
    for (const c of db().all<{ speaker_id: string; meeting_id: string }>(
      `SELECT c.speaker_id, c.meeting_id FROM speaker_name_claims c JOIN meetings m ON m.id = c.meeting_id WHERE c.contact_id = ? AND m.owner_id = ?`,
      [cid, ownerId],
    )) {
      touched.set(c.speaker_id, c.meeting_id);
    }
    db().run(`DELETE FROM speaker_name_claims WHERE contact_id = ? AND meeting_id IN (SELECT id FROM meetings WHERE owner_id = ?)`, [cid, ownerId]);
  }
  const meetings = new Set<string>();
  for (const [speakerId, meetingId] of touched) {
    recomputeSpeaker(speakerId);
    meetings.add(meetingId);
  }
  for (const m of meetings) notifySpeakersChanged(ownerId, m);
}

/** Owner confirms that a speaker is one of their contacts → owner-only label. */
export function assignContact(input: { meetingId: string; ownerId: string; actorId: string; speakerId: string; contactId: string }) {
  getOwnedMeeting(input.meetingId, input.ownerId);
  const contact = ownContact(input.ownerId, input.contactId);
  const s = getSpeaker(input.meetingId, input.speakerId);
  if (!s) throw notFound('Speaker not found');
  if (s.merged_into) throw badRequest('This speaker was merged into another speaker.');
  const claimId = db().tx(() => {
    const id = insertClaim({ meetingId: input.meetingId, speakerId: s.id, source: 'contact', label: contact.name, status: 'confirmed', visibility: 'owner_only', contactId: contact.id, basis: 'owner_assigned', createdBy: input.actorId });
    supersedeConfirmed(s.id, id);
    return id;
  });
  recomputeSpeaker(s.id);
  recordLabelEvent({ speakerId: s.id, meetingId: input.meetingId, actorId: input.actorId, oldLabel: s.display_label, newLabel: contact.name, scope: 'everywhere', source: 'contact' });
  audit({ userId: input.ownerId, actorId: input.actorId, action: 'speaker.contact_assign', targetKind: 'speaker', targetId: s.id, data: { contactId: contact.id, claimId } });
  notifySpeakersChanged(input.ownerId, input.meetingId);
  return { speakerId: s.id };
}

/** Remove the contact mapping for one speaker (label falls back by precedence). */
export function unlinkContact(input: { meetingId: string; ownerId: string; actorId: string; speakerId: string }) {
  getOwnedMeeting(input.meetingId, input.ownerId);
  const s = getSpeaker(input.meetingId, input.speakerId);
  if (!s) throw notFound('Speaker not found');
  db().run("DELETE FROM speaker_name_claims WHERE speaker_id = ? AND source = 'contact'", [s.id]);
  const r = recomputeSpeaker(s.id);
  recordLabelEvent({ speakerId: s.id, meetingId: input.meetingId, actorId: input.actorId, oldLabel: s.display_label, newLabel: r.resolution?.label ?? s.auto_label, scope: 'everywhere', source: 'contact_unlink' });
  audit({ userId: input.ownerId, actorId: input.actorId, action: 'speaker.contact_unlink', targetKind: 'speaker', targetId: s.id });
  notifySpeakersChanged(input.ownerId, input.meetingId);
}

// ───────────── Matching (owner side only; suggestions only) ─────────────
const normName = (s: string) =>
  s
    .normalize('NFKD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s'-]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();

/** Pure: a name heard in the meeting → one contact, or null when unknown or ambiguous (never guess). */
export function matchContactName(name: string, contacts: ContactDto[]): { contact: ContactDto; kind: 'exact' | 'first_name' } | null {
  const n = normName(name);
  if (!n) return null;
  const exact = contacts.filter((c) => normName(c.name) === n || c.aliases.some((a) => normName(a) === n));
  if (exact.length === 1) return { contact: exact[0], kind: 'exact' };
  if (exact.length > 1) return null;
  if (n.includes(' ')) return null;
  const first = contacts.filter((c) => normName(c.name).split(' ')[0] === n);
  return first.length === 1 ? { contact: first[0], kind: 'first_name' } : null;
}

/**
 * Suggest contact matches for a meeting's speakers from names already heard (clue suggestions,
 * meeting-window names, shared manual names). Requires the explicit permission setting.
 */
export function suggestContactMatches(ownerId: string, meetingId: string) {
  getOwnedMeeting(meetingId, ownerId);
  if (!getSettings(ownerId).contactMatchingEnabled) throw forbidden('Contact matching is off. Turn it on in Settings → Speakers to match speakers to your private contacts.');
  const contacts = listContacts(ownerId);
  if (!contacts.length) return { suggested: 0 };
  const speakers = listSpeakers(meetingId);
  const claims = listClaims(meetingId);
  let suggested = 0;
  db().tx(() => {
    for (const s of speakers) {
      const names = new Set<string>();
      for (const c of claims) {
        if (c.speaker_id !== s.id || c.source === 'contact') continue;
        if (c.status === 'rejected' || c.status === 'superseded') continue;
        names.add(c.label);
      }
      for (const name of names) {
        const m = matchContactName(name, contacts);
        if (!m) continue;
        const already = claims.some((c) => c.speaker_id === s.id && c.source === 'contact' && c.contact_id === m.contact.id);
        if (already) continue;
        insertClaim({
          meetingId,
          speakerId: s.id,
          source: 'contact',
          label: m.contact.name,
          status: 'suggested',
          visibility: 'owner_only',
          contactId: m.contact.id,
          confidence: m.kind === 'exact' ? 0.8 : 0.6,
          basis: m.kind === 'exact' ? 'contact_exact_name' : 'contact_first_name',
          createdBy: ownerId,
        });
        suggested++;
      }
    }
  });
  if (suggested) notifySpeakersChanged(ownerId, meetingId);
  return { suggested };
}

// ───────────── Interfaces for export / share / AI (APP07-F010, OQ-39) ─────────────
export interface ContactOnlyLabel {
  speakerId: string;
  /** What the owner sees (private contact name). */
  ownerLabel: string;
  /** What everyone else sees ("Speaker N"). */
  sharedLabel: string;
}

/** Speakers whose current label comes from a private contact. Export calls this to show its prompt (default: settings.contactNameExportDefault). */
export function contactOnlyLabels(meetingId: string): ContactOnlyLabel[] {
  return listSpeakers(meetingId)
    .filter((s: SpeakerRow) => s.label_visibility === 'owner_only')
    .map((s) => ({ speakerId: s.id, ownerLabel: s.display_label, sharedLabel: s.auto_label }));
}

/** Labels safe to send to cloud AI or third parties: owner-only (contact) names replaced by "Speaker N". */
export function speakerMapForAi(meetingId: string) {
  return speakerMap(meetingId, 'recipient');
}

/** Labels for an export after the owner answered the contact-name prompt. */
export function exportSpeakerLabels(meetingId: string, opts: { includeContactNames: boolean }) {
  return speakerMap(meetingId, opts.includeContactNames ? 'owner' : 'recipient');
}
