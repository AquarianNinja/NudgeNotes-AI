import { describe, expect, it } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';

/**
 * Product-owner decision: NanoBots are DROPPED from UF-02. This guards against any NanoBot code path
 * (routes, schema values, handlers, UI) appearing in the Team Chat module. Comments that record the
 * decision are allowed; code is not.
 */
const ROOT = path.resolve(__dirname, '..', '..');
const OWNED = ['server/services/cs18-chat', 'components/chat', 'client/chat', 'app/(app)/chat', 'app/api/chat', 'app/(auth)/connect'];

function files(dir: string): string[] {
  const abs = path.join(ROOT, dir);
  if (!fs.existsSync(abs)) return [];
  return fs.readdirSync(abs, { withFileTypes: true }).flatMap((e) => {
    const rel = path.join(dir, e.name);
    return e.isDirectory() ? files(rel) : /\.(ts|tsx)$/.test(e.name) ? [rel] : [];
  });
}

function stripComments(src: string) {
  return src.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:])\/\/.*$/gm, '$1');
}

describe('[UF-02] no NanoBot code paths exist (product-owner decision)', () => {
  it('no chat source file contains NanoBot code', () => {
    const all = OWNED.flatMap(files);
    expect(all.length).toBeGreaterThan(10);
    for (const f of all) {
      const code = stripComments(fs.readFileSync(path.join(ROOT, f), 'utf8'));
      expect(code, f).not.toMatch(/nano[\s_-]*bot|knowledgebot|summarybot|actionbot|mindnotebot|requirementsbot|decisionbot|followupbot|meetingdelegatebot|privacybot/i);
    }
  });

  it('no chat route or page path mentions bots', () => {
    for (const f of OWNED.flatMap(files)) expect(f.toLowerCase(), f).not.toMatch(/bot/);
  });

  it('the chat schema has no bot sender or bot message kind', () => {
    const sql = fs.readFileSync(path.join(ROOT, 'server/db/migrations/1200_diary_chat.sql'), 'utf8');
    const chatPart = sql.slice(sql.lastIndexOf('\n', sql.indexOf('CS-18')) + 1);
    expect(stripComments(chatPart.replace(/--.*$/gm, ''))).not.toMatch(/bot/i);
  });
});
