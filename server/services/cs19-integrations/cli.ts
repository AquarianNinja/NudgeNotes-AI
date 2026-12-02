import 'server-only';
import type { NextRequest } from 'next/server';
import { ApiError } from '@/server/lib/http';
import { log } from '@/server/lib/log';
import { requireCliUser, type CliAuth, type CliScope } from '@/server/services/cs11-knowledge/cli-auth';
import { createMeeting } from '@/server/services/cs02-core/meetings';
import { storeTranscript } from '@/server/services/cs07-transcription/store';

/**
 * APP01-F076 command-line tool — server side. Every route authenticates with the CLI bearer token
 * (`requireCliUser` → `userFromCliToken`, CS-11) and is refused while the user's `cliEnabled`
 * setting is off. Tokens arrive only in the Authorization header; nothing here logs them.
 */
export function cliRoute<P = Record<string, string>>(scope: CliScope, fn: (a: { req: NextRequest; params: P; auth: CliAuth }) => Promise<Response | unknown>) {
  return async (req: NextRequest, ctx: { params: Promise<P> }) => {
    try {
      const auth = requireCliUser(req, scope);
      const params = ctx?.params ? await ctx.params : ({} as P);
      const result = await fn({ req, params, auth });
      return result instanceof Response ? result : Response.json(result ?? { ok: true }, { headers: { 'Cache-Control': 'no-store' } });
    } catch (err) {
      if (err instanceof ApiError) {
        return Response.json({ error: { code: err.code, message: err.message, ...(err.details ?? {}) } }, { status: err.status, headers: { 'Cache-Control': 'no-store' } });
      }
      log.errorOf('cli.unhandled', err);
      return Response.json({ error: { code: 'internal', message: 'Something went wrong. Please try again.' } }, { status: 500 });
    }
  };
}

export interface ParsedLine {
  speaker: string | null;
  startMs: number;
  endMs: number;
  text: string;
}

function ts(v: string): number {
  const m = /^(?:(\d+):)?(\d{1,2}):(\d{2})[.,](\d{1,3})$/.exec(v.trim());
  if (!m) return NaN;
  return ((Number(m[1] ?? 0) * 60 + Number(m[2])) * 60 + Number(m[3])) * 1000 + Number(m[4].padEnd(3, '0'));
}

/** Parse WebVTT / SRT cues, or plain text / Markdown ("Name: words" lines; timestamps estimated). */
export function parseTranscriptText(filename: string, text: string): { lines: ParsedLine[]; estimated: boolean } {
  const src = text.replace(/^﻿/, '').replace(/\r\n/g, '\n');
  const timed = /-->/.test(src);
  if (timed) {
    const lines: ParsedLine[] = [];
    for (const block of src.split(/\n{2,}/)) {
      const rows = block.split('\n').filter(Boolean);
      const i = rows.findIndex((r) => r.includes('-->'));
      if (i < 0) continue;
      const [a, b] = rows[i].split('-->').map((s) => s.trim().split(/\s+/)[0]);
      const start = ts(a);
      const end = ts(b);
      if (!Number.isFinite(start) || !Number.isFinite(end)) continue;
      let body = rows.slice(i + 1).join(' ').trim();
      let speaker: string | null = null;
      const v = /^<v(?:\.[^\s>]+)?\s+([^>]+)>/.exec(body);
      if (v) {
        speaker = v[1].trim();
        body = body.replace(/<[^>]+>/g, '').trim();
      } else {
        body = body.replace(/<[^>]+>/g, '').trim();
        const s = /^([A-Z][\w .'-]{0,40}):\s+(.+)$/.exec(body);
        if (s) {
          speaker = s[1].trim();
          body = s[2];
        }
      }
      if (body) lines.push({ speaker, startMs: start, endMs: Math.max(end, start), text: body });
    }
    return { lines, estimated: false };
  }
  // Plain text: ~150 words per minute, labelled as estimated.
  const lines: ParsedLine[] = [];
  let t = 0;
  for (const raw of src.split(/\n+/)) {
    const line = raw.replace(/^#+\s*/, '').trim();
    if (!line) continue;
    const s = /^\**([A-Z][\w .'-]{0,40})\**:\s+(.+)$/.exec(line);
    const body = s ? s[2] : line;
    const words = body.split(/\s+/).length;
    const dur = Math.max(1000, Math.round((words / 150) * 60_000));
    lines.push({ speaker: s ? s[1].trim() : null, startMs: t, endMs: t + dur, text: body });
    t += dur;
  }
  void filename;
  return { lines, estimated: true };
}

export function importTranscriptFile(userId: string, input: { filename: string; text: string; title?: string | null; language?: string | null }) {
  if (input.text.length > 5_000_000) throw new ApiError(413, 'too_large', 'Transcript files can be up to 5 MB.');
  const { lines, estimated } = parseTranscriptText(input.filename, input.text);
  if (!lines.length) throw new ApiError(422, 'no_content', 'No transcript lines were found in this file.');
  const title = (input.title?.trim() || input.filename.replace(/\.[^.]+$/, '')).slice(0, 200) || 'Imported transcript';
  const meeting = createMeeting({ ownerId: userId, source: 'imported', title, titleSource: 'user', sourceDetail: 'cli', status: 'ready', language: input.language ?? 'en' });
  const speakerKeys = new Map<string, string>();
  const segments = lines.map((l, i) => {
    let key: string | null = null;
    if (l.speaker) {
      const norm = l.speaker.toLowerCase();
      if (!speakerKeys.has(norm)) speakerKeys.set(norm, `cli:${speakerKeys.size + 1}`);
      key = speakerKeys.get(norm)!;
    }
    return { segKey: `s${String(i + 1).padStart(4, '0')}`, channelId: null, speakerKey: key, startMs: l.startMs, endMs: l.endMs, text: l.text.slice(0, 10_000) };
  });
  const durationMs = segments[segments.length - 1].endMs;
  const version = storeTranscript({
    meetingId: meeting.id,
    ownerId: userId,
    engine: 'import:cli-text',
    kind: 'import',
    origin: 'import',
    language: input.language ?? 'en',
    durationMs,
    segments,
    createdBy: userId,
    sources: [],
    label: 'Imported from the command line',
    notes: estimated ? ['Timestamps are estimated from text length (the file had none).'] : [],
  });
  log.info('cli.imported', { userId, meetingId: meeting.id, segments: segments.length });
  return { meetingId: meeting.id, transcriptVersionId: version.id, segments: segments.length, speakers: speakerKeys.size, estimatedTimestamps: estimated };
}
