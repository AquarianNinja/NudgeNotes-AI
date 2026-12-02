#!/usr/bin/env node
/**
 * Nudge Notes command-line tool (APP01-F076). Node ≥ 24, no dependencies.
 *
 *   nudge auth login [--stdin]      store a CLI token in the protected config file (hidden prompt)
 *   nudge auth status | logout
 *   nudge meetings list [--limit N] [--json]
 *   nudge meetings show <id> [--json]
 *   nudge transcript <id>
 *   nudge notes <id>
 *   nudge search <query…> [--exact] [--json]
 *   nudge export <id> [--format md|txt|html] [--out <file>]
 *   nudge import <file> [--title "…"]   (asks for confirmation — consequential action)
 *
 * Security rules:
 * - The token is read from NUDGE_TOKEN or from an OS-protected config file — never from arguments
 *   (arguments end up in shell history and process lists). Token-looking arguments are refused.
 * - On macOS/Linux the config file must be private to you (chmod 600) or it is not read. On Windows it
 *   lives in your per-user %APPDATA% profile folder.
 * - The tool never prints the token. Turn the CLI on in Settings → Developer tools; when it is off,
 *   the server refuses every request.
 */
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import readline from 'node:readline';
import { fileURLToPath } from 'node:url';

const VERSION = '0.1.0';
const EXIT = { ok: 0, error: 1, usage: 2, auth: 3, disabled: 4 };

class CliError extends Error {
  constructor(message, code = EXIT.error) {
    super(message);
    this.exitCode = code;
  }
}

// ───────────── Config (token never on the command line) ─────────────
export function configPath(env = process.env, platform = process.platform) {
  if (platform === 'win32') return path.join(env.APPDATA ?? path.join(os.homedir(), 'AppData', 'Roaming'), 'NudgeNotes', 'config.json');
  if (platform === 'darwin') return path.join(os.homedir(), 'Library', 'Application Support', 'NudgeNotes', 'config.json');
  return path.join(env.XDG_CONFIG_HOME ?? path.join(os.homedir(), '.config'), 'nudge-notes', 'config.json');
}

function readConfig() {
  const file = configPath();
  if (!fs.existsSync(file)) return {};
  if (process.platform !== 'win32') {
    const mode = fs.statSync(file).mode & 0o077;
    if (mode) throw new CliError(`Refusing to read ${file} because other users can read it. Fix with: chmod 600 "${file}"`, EXIT.auth);
  }
  try {
    return JSON.parse(fs.readFileSync(file, 'utf8'));
  } catch {
    throw new CliError(`The config file ${file} is not valid JSON.`, EXIT.error);
  }
}

function writeConfig(cfg) {
  const file = configPath();
  fs.mkdirSync(path.dirname(file), { recursive: true, mode: 0o700 });
  fs.writeFileSync(file, JSON.stringify(cfg, null, 2), { mode: 0o600 });
  if (process.platform !== 'win32') fs.chmodSync(file, 0o600);
  return file;
}

function serverUrl(cfg) {
  const url = (process.env.NUDGE_URL || cfg.url || 'http://localhost:3002').replace(/\/+$/, '');
  let u;
  try {
    u = new URL(url);
  } catch {
    throw new CliError(`Server address is not valid: ${url}`, EXIT.usage);
  }
  const local = ['localhost', '127.0.0.1', '[::1]'].includes(u.hostname);
  if (u.protocol !== 'https:' && !local) throw new CliError('Only https server addresses are allowed (except localhost).', EXIT.usage);
  return url;
}

function token(cfg) {
  const t = process.env.NUDGE_TOKEN || cfg.token;
  if (!t) throw new CliError('Not signed in. Create a token in Settings → Developer tools, then run "nudge auth login" (or set NUDGE_TOKEN).', EXIT.auth);
  return t.trim();
}

// ───────────── Arguments ─────────────
const SECRET_FLAGS = new Set(['--token', '-t', '--password', '--secret', '--api-key', '--key']);

export function parseArgs(argv) {
  const positional = [];
  const flags = {};
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    const [name, inline] = a.startsWith('--') ? a.split('=', 2) : [a, undefined];
    if (SECRET_FLAGS.has(name) || /^nn_(cli|mcp)_/.test(a) || /^nn_(cli|mcp)_/.test(inline ?? '')) {
      throw new CliError('Tokens are never accepted as command-line arguments (they leak into shell history). Use NUDGE_TOKEN or "nudge auth login".', EXIT.usage);
    }
    if (name.startsWith('--')) {
      const key = name.slice(2);
      if (inline !== undefined) flags[key] = inline;
      else if (['json', 'exact', 'stdin', 'help', 'version'].includes(key)) flags[key] = true;
      else {
        const next = argv[i + 1];
        if (next === undefined || next.startsWith('--')) throw new CliError(`Missing value for ${name}`, EXIT.usage);
        flags[key] = next;
        i++;
      }
    } else positional.push(a);
  }
  return { positional, flags };
}

// ───────────── HTTP ─────────────
async function call(cfg, method, p, body) {
  const res = await fetch(`${serverUrl(cfg)}${p}`, {
    method,
    headers: {
      Authorization: `Bearer ${token(cfg)}`,
      'User-Agent': `nudge-cli/${VERSION}`,
      Accept: 'application/json, text/markdown, text/plain, */*',
      ...(body ? { 'Content-Type': 'application/json' } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  }).catch(() => {
    throw new CliError(`Could not reach ${serverUrl(cfg)}. Is Nudge Notes running?`);
  });
  if (res.ok) return res;
  let err = {};
  try {
    err = (await res.json()).error ?? {};
  } catch {
    /* not JSON */
  }
  if (err.code === 'cli_disabled') throw new CliError(err.message ?? 'The command-line tool is turned off in Settings → Developer tools.', EXIT.disabled);
  if (res.status === 401) throw new CliError(err.message ?? 'Your token was not accepted. Create a new one in Settings → Developer tools.', EXIT.auth);
  throw new CliError(err.message ?? `Request failed (${res.status}).`);
}

const json = async (r) => r.json();

// ───────────── Prompts ─────────────
function confirm(question) {
  if (!process.stdin.isTTY) return Promise.reject(new CliError('This action needs your confirmation in an interactive terminal.', EXIT.usage));
  const rl = readline.createInterface({ input: process.stdin, output: process.stderr });
  return new Promise((resolve) => rl.question(`${question} [y/N] `, (a) => (rl.close(), resolve(/^y(es)?$/i.test(a.trim())))));
}

function promptHidden(question) {
  if (!process.stdin.isTTY || typeof process.stdin.setRawMode !== 'function') {
    return Promise.reject(new CliError('Run this in an interactive terminal, or pipe the token with "nudge auth login --stdin".', EXIT.usage));
  }
  return new Promise((resolve, reject) => {
    process.stderr.write(question);
    let value = '';
    const stdin = process.stdin;
    stdin.setRawMode(true);
    stdin.resume();
    stdin.setEncoding('utf8');
    const done = (fn) => {
      stdin.setRawMode(false);
      stdin.pause();
      stdin.removeListener('data', onData);
      process.stderr.write('\n');
      fn();
    };
    const onData = (chunk) => {
      for (const ch of chunk) {
        if (ch === '\r' || ch === '\n') return done(() => resolve(value));
        if (ch === '\u0003') return done(() => reject(new CliError('Cancelled.', EXIT.usage)));
        if (ch === '\u007f' || ch === '\b') value = value.slice(0, -1);
        else value += ch;
      }
    };
    stdin.on('data', onData);
  });
}

async function readStdin() {
  const chunks = [];
  for await (const c of process.stdin) chunks.push(c);
  return Buffer.concat(chunks).toString('utf8').trim();
}

// ───────────── Output helpers ─────────────
const out = (s) => process.stdout.write(s.endsWith('\n') ? s : `${s}\n`);
const when = (ms) => (ms ? new Date(ms).toLocaleString() : '—');
const dur = (ms) => {
  const m = Math.round((ms ?? 0) / 60000);
  return m < 60 ? `${m} min` : `${Math.floor(m / 60)} h ${m % 60} min`;
};

// ───────────── Commands ─────────────
async function cmdAuth(sub, flags) {
  const cfg = readConfig();
  if (sub === 'login') {
    const t = flags.stdin ? await readStdin() : await promptHidden('Paste your CLI token (input hidden): ');
    if (!/^nn_cli_[A-Za-z0-9_-]{16,}$/.test(t)) throw new CliError('That does not look like a CLI token (it starts with nn_cli_).', EXIT.usage);
    const next = { ...cfg, token: t, url: cfg.url ?? process.env.NUDGE_URL ?? 'http://localhost:3002' };
    await call(next, 'GET', '/api/cli/meetings?limit=1');
    const file = writeConfig(next);
    out(`Signed in. Token saved to ${file} (readable only by you).`);
    return;
  }
  if (sub === 'logout') {
    const { token: _t, ...rest } = cfg;
    void _t;
    writeConfig(rest);
    out('Signed out. The token was removed from this computer (revoke it in Settings → Developer tools if it may have leaked).');
    return;
  }
  if (sub === 'status') {
    const source = process.env.NUDGE_TOKEN ? 'NUDGE_TOKEN environment variable' : cfg.token ? configPath() : null;
    out(`Server: ${serverUrl(cfg)}`);
    out(source ? `Token: set (from ${source})` : 'Token: not set');
    return;
  }
  throw new CliError('Usage: nudge auth login [--stdin] | status | logout', EXIT.usage);
}

async function cmdMeetings(sub, args, flags) {
  const cfg = readConfig();
  if (sub === 'list') {
    const limit = flags.limit ? Number(flags.limit) : 20;
    const data = await json(await call(cfg, 'GET', `/api/cli/meetings?limit=${encodeURIComponent(limit)}`));
    if (flags.json) return out(JSON.stringify(data.items, null, 2));
    if (!data.items.length) return out('No meetings yet.');
    for (const m of data.items) out(`${m.id}  ${when(m.startedAt)}  ${dur(m.durationMs).padStart(9)}  ${m.title}`);
    return;
  }
  if (sub === 'show') {
    const id = args[0];
    if (!id) throw new CliError('Usage: nudge meetings show <id>', EXIT.usage);
    const { meeting: m } = await json(await call(cfg, 'GET', `/api/cli/meetings/${encodeURIComponent(id)}`));
    if (flags.json) return out(JSON.stringify(m, null, 2));
    out(`${m.title}\n  id: ${m.id}\n  when: ${when(m.startedAt)} (${dur(m.durationMs)})\n  source: ${m.source}\n  status: ${m.status}\n  transcript: ${m.hasTranscript ? 'yes' : 'no'}  notes: ${m.hasNotes ? 'yes' : 'no'}`);
    return;
  }
  throw new CliError('Usage: nudge meetings list | show <id>', EXIT.usage);
}

async function cmdText(kind, args) {
  const id = args[0];
  if (!id) throw new CliError(`Usage: nudge ${kind} <meeting id>`, EXIT.usage);
  const res = await call(readConfig(), 'GET', `/api/cli/meetings/${encodeURIComponent(id)}/${kind}`);
  out(await res.text());
}

async function cmdSearch(args, flags) {
  const q = args.join(' ').trim();
  if (!q) throw new CliError('Usage: nudge search <query>', EXIT.usage);
  const data = await json(await call(readConfig(), 'GET', `/api/cli/search?q=${encodeURIComponent(q)}${flags.exact ? '&exact=1' : ''}`));
  if (flags.json) return out(JSON.stringify(data.results, null, 2));
  if (!data.results.length) return out('No matches.');
  for (const r of data.results) {
    out(`${r.title}  (${r.meetingId ?? '—'})  ${when(r.at)}`);
    for (const h of r.hits) out(`    ${h.speaker ? `${h.speaker}: ` : ''}${h.text}`);
  }
}

async function cmdExport(args, flags) {
  const id = args[0];
  if (!id) throw new CliError('Usage: nudge export <id> [--format md|txt|html] [--out file]', EXIT.usage);
  const format = String(flags.format ?? 'md');
  if (!['md', 'txt', 'html'].includes(format)) throw new CliError('Formats: md, txt, html', EXIT.usage);
  const res = await call(readConfig(), 'GET', `/api/cli/meetings/${encodeURIComponent(id)}/export?format=${format}`);
  const buf = Buffer.from(await res.arrayBuffer());
  if (flags.out) {
    const dest = path.resolve(String(flags.out));
    if (fs.existsSync(dest) && !(await confirm(`${dest} exists. Overwrite?`))) throw new CliError('Not overwritten.', EXIT.usage);
    fs.writeFileSync(dest, buf);
    out(`Saved ${dest}`);
  } else process.stdout.write(buf);
}

async function cmdImport(args, flags) {
  const file = args[0];
  if (!file) throw new CliError('Usage: nudge import <file.vtt|.srt|.txt|.md> [--title "…"]', EXIT.usage);
  const abs = path.resolve(file);
  if (!fs.existsSync(abs) || !fs.statSync(abs).isFile()) throw new CliError(`File not found: ${abs}`, EXIT.usage);
  const size = fs.statSync(abs).size;
  if (size > 5_000_000) throw new CliError('Transcript files can be up to 5 MB. Import audio and video in the app.', EXIT.usage);
  if (!/\.(vtt|srt|txt|md)$/i.test(abs)) throw new CliError('The CLI imports transcript files (.vtt, .srt, .txt, .md). Import audio and video in the app.', EXIT.usage);
  const cfg = readConfig();
  // Consequential action: always ask (APP01-F076 approvals).
  if (!(await confirm(`Create a new meeting in ${serverUrl(cfg)} from "${path.basename(abs)}" (${Math.ceil(size / 1024)} KB)?`))) throw new CliError('Import cancelled.', EXIT.usage);
  const text = fs.readFileSync(abs, 'utf8');
  const data = await json(await call(cfg, 'POST', '/api/cli/import', { filename: path.basename(abs), text, title: flags.title ?? null, confirmed: true }));
  out(`Imported ${data.segments} lines into meeting ${data.meetingId}${data.estimatedTimestamps ? ' (timestamps estimated)' : ''}.`);
}

const HELP = `Nudge Notes CLI ${VERSION}

Usage:
  nudge auth login [--stdin] | status | logout
  nudge meetings list [--limit N] [--json]
  nudge meetings show <id> [--json]
  nudge transcript <id>
  nudge notes <id>
  nudge search <query> [--exact] [--json]
  nudge export <id> [--format md|txt|html] [--out <file>]
  nudge import <file> [--title "…"]

Environment: NUDGE_TOKEN (token), NUDGE_URL (server, default http://localhost:3002)
Tokens are never accepted as arguments. Turn the CLI on in Settings → Developer tools.`;

export async function main(argv = process.argv.slice(2)) {
  const { positional, flags } = parseArgs(argv);
  if (flags.version) return out(VERSION);
  const [cmd, sub, ...rest] = positional;
  if (!cmd || cmd === 'help' || flags.help) return out(HELP);
  switch (cmd) {
    case 'auth':
      return cmdAuth(sub, flags);
    case 'meetings':
      return cmdMeetings(sub, rest, flags);
    case 'transcript':
    case 'notes':
      return cmdText(cmd, [sub, ...rest].filter(Boolean));
    case 'search':
      return cmdSearch([sub, ...rest].filter(Boolean), flags);
    case 'export':
      return cmdExport([sub, ...rest].filter(Boolean), flags);
    case 'import':
      return cmdImport([sub, ...rest].filter(Boolean), flags);
    default:
      throw new CliError(`Unknown command "${cmd}". Run "nudge help".`, EXIT.usage);
  }
}

const invokedDirectly = !!process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (invokedDirectly) {
  main().catch((err) => {
    process.stderr.write(`nudge: ${err instanceof CliError ? err.message : 'unexpected error'}\n`);
    process.exit(err instanceof CliError ? err.exitCode : EXIT.error);
  });
}
