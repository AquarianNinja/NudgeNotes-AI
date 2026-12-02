import fs from 'node:fs';
import path from 'node:path';
import { db } from '@/server/db';
import { getUserById, type SessionUser } from '@/server/services/cs01-identity/auth';
import { markVerified } from '@/server/services/cs01-identity/email-verification';
import { createVersion, ensureArtifact, publishVersion } from '@/server/services/cs02-core/versioning';
import { insertSegments } from '@/server/services/cs02-core/segments';
import { ensureSpeaker } from '@/server/services/cs02-core/speakers';
import { assetDir, registerAsset } from '@/server/services/cs03-storage/media-store';
import type { NotesContent } from '@/lib/contracts';
import { makeMeeting, makeUser } from '../helpers/factories';

/** Test helpers for CS-15 sharing tests (owned by the sharing module). */
export function verifiedUser(email: string, name?: string) {
  const u = makeUser({ email, name });
  markVerified(u.id);
  return u;
}

export function session(userId: string): SessionUser {
  const u = getUserById(userId)!;
  return {
    id: u.id,
    email: u.email,
    emailDomain: u.email_domain,
    displayName: u.display_name,
    plan: u.plan,
    status: u.status,
    emailVerified: u.email_verified_at !== null,
    sessionId: 'test-session',
  };
}

export function notesContent(summary: string, extra: Partial<NotesContent> = {}, ownerSpeakerId: string | null = null): NotesContent {
  return {
    templateId: null,
    templateVersionId: null,
    templateName: 'General',
    summary,
    sections: [
      { key: 'summary', title: 'Summary', kind: 'summary', markdown: summary },
      { key: 'discussion', title: 'Discussion', kind: 'paragraphs', markdown: 'Detailed discussion of the roadmap.' },
      {
        key: 'actions',
        title: 'Action items',
        kind: 'actions',
        markdown: '- Send the deck',
        items: [{ id: 'a1', kind: 'action', text: 'Send the deck', ownerSpeakerId, due: 'Friday', evidence: [{ segKey: 's1', startMs: 0, endMs: 1000 }] }],
      },
    ],
    sourceTranscriptVersionId: null,
    engine: 'test',
    generatedAt: Date.now(),
    ...extra,
  };
}

/** A meeting with published notes, a published transcript with one speaker, and canonical audio. */
export function seedSharedMeeting(ownerId: string, opts: { notes?: boolean; transcript?: boolean; audio?: boolean; summary?: string; privateSpeakerName?: string } = {}) {
  const m = makeMeeting(ownerId, { title: 'Roadmap review' });
  const speaker = ensureSpeaker(m.id, 'A');
  if (opts.privateSpeakerName) {
    db().run("UPDATE speakers SET display_label = ?, label_visibility = 'owner_only', label_source = 'contact' WHERE id = ?", [opts.privateSpeakerName, speaker.id]);
  }
  let notesArtifactId: string | null = null;
  let publishedNotesVersionId: string | null = null;
  if (opts.notes !== false) {
    const art = ensureArtifact({ meetingId: m.id, ownerId, kind: 'notes' });
    const v = createVersion({ artifactId: art.id, origin: 'generate', content: notesContent(opts.summary ?? 'The team agreed the roadmap.', {}, speaker.id), createdBy: ownerId });
    publishVersion(art.id, v.id);
    notesArtifactId = art.id;
    publishedNotesVersionId = v.id;
  }
  if (opts.transcript !== false) {
    const art = ensureArtifact({ meetingId: m.id, ownerId, kind: 'transcript' });
    const v = createVersion({
      artifactId: art.id,
      origin: 'engine',
      content: { engine: 'test', language: 'en', segmentCount: 1, durationMs: 1000, channels: [], kind: 'post' },
      createdBy: null,
    });
    insertSegments(v.id, [{ segKey: 's1', channelId: null, speakerId: speaker.id, startMs: 0, endMs: 1000, text: 'Hello everyone.' }]);
    publishVersion(art.id, v.id);
  }
  if (opts.audio !== false) {
    const file = path.join(assetDir(ownerId, m.id), 'canonical.wav');
    fs.writeFileSync(file, Buffer.alloc(64));
    registerAsset({ ownerId, meetingId: m.id, role: 'canonical', mime: 'audio/wav', absPath: file, durationMs: 1000 });
  }
  return { meeting: m, speaker, notesArtifactId, publishedNotesVersionId };
}

export function outboxFor(email: string) {
  return db().all<{ subject: string; text_body: string; kind: string }>('SELECT subject, text_body, kind FROM email_outbox WHERE to_email = ? ORDER BY created_at', [email]);
}

export function tokenFromEmail(body: string, kind: 'invite' | 'public' = 'invite') {
  const re = kind === 'invite' ? /\/invite\/([A-Za-z0-9_-]+)/ : /\/p\/([A-Za-z0-9_-]+)/;
  return body.match(re)?.[1] ?? null;
}
