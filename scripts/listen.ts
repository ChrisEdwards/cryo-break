// Agents can't hear, so this lists what is waiting for a person's ears. Node 22.18+ runs this TypeScript directly:
//
//   npm run listen             unheard recordings (newest first) -> sound-previews/listen.html, and unrecorded lines
//   npm run listen -- --heard  you've listened: mark every current recording as heard (commit scripts/heard.json)
//
// Sounds synthesized in code (sfx.ts and music.ts fallbacks) have no file and are not listed.
import { readFileSync, writeFileSync, existsSync, mkdirSync, readdirSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { extractLines, uniqueLines, lineKey } from '../src/audio/lines.ts';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const LEDGER = join(ROOT, 'scripts/heard.json');
const PAGE = 'sound-previews/listen.html';
const FOLDERS = ['public/voice', 'public/sfx', 'public/music'];

const json = <T>(file: string, fallback: T): T => (existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')) : fallback);
const manifest = json<{ lines: Record<string, { who: string; text: string; file: string }> }>(join(ROOT, 'public/voice/manifest.json'), { lines: {} }).lines;
const spoken = new Map(Object.values(manifest).map((e) => [`public/voice/${e.file}`, `${e.who}: ${e.text}`]));

const sounds = FOLDERS.flatMap((dir) => readdirSync(join(ROOT, dir)).filter((f) => f.endsWith('.mp3')).map((f) => `${dir}/${f}`));
const hash = (file: string) => createHash('sha1').update(readFileSync(join(ROOT, file))).digest('hex').slice(0, 10);

if (process.argv.includes('--heard')) {
  writeFileSync(LEDGER, JSON.stringify(Object.fromEntries(sounds.sort().map((f) => [f, hash(f)])), null, 1) + '\n');
  console.log(`marked ${sounds.length} recordings as heard: commit scripts/heard.json`);
  process.exit(0);
}

/** the day each file last changed; a file git hasn't seen yet counts as newest */
const dates = new Map<string, string>();
let day = '';
for (const row of execFileSync('git', ['log', '--format=@%cs', '--name-only', '--', ...FOLDERS], { cwd: ROOT, encoding: 'utf8', maxBuffer: 1 << 26 }).split('\n')) {
  if (row.startsWith('@')) day = row.slice(1);
  else if (row && !dates.has(row)) dates.set(row, day);
}
const changed = new Set(execFileSync('git', ['status', '--porcelain', '-uall', '--', ...FOLDERS], { cwd: ROOT, encoding: 'utf8' }).split('\n').filter(Boolean).map((r) => r.slice(3)));
const when = (f: string) => (changed.has(f) || !dates.has(f) ? 'not committed' : dates.get(f)!);
const rank = (f: string) => (when(f) === 'not committed' ? '9999' : when(f));

const heard = json<Record<string, string>>(LEDGER, {});
const unheard = sounds.filter((f) => heard[f] !== hash(f)).sort((a, b) => rank(b).localeCompare(rank(a)) || a.localeCompare(b));
const label = (f: string) => spoken.get(f) ?? f.replace('public/', '').replace('.mp3', '');

const sources = (dir: string): string[] => readdirSync(join(ROOT, dir), { withFileTypes: true })
  .flatMap((e) => (e.isDirectory() ? sources(`${dir}/${e.name}`) : e.name.endsWith('.ts') ? [`${dir}/${e.name}`] : []));
const unrecorded = uniqueLines([...sources('src/game'), ...sources('src/levels')].flatMap((f) => extractLines(readFileSync(join(ROOT, f), 'utf8'))))
  .filter((l) => !manifest[lineKey(l.who, l.text)]);

/** renders of the game's mix, before and after a change (scripts/voice-levels.ts --save) */
const MIX = 'sound-previews/voice-mix';
const mixes = existsSync(join(ROOT, MIX)) ? readdirSync(join(ROOT, MIX)).filter((f) => f.endsWith('.mp3')).sort() : [];

const escape = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
mkdirSync(join(ROOT, dirname(PAGE)), { recursive: true });
writeFileSync(join(ROOT, PAGE), `<!doctype html><meta charset="utf-8"><title>Cryo-Break: to listen to</title>
<style>body{font:14px system-ui;margin:24px;background:#10141a;color:#dde}td{padding:3px 12px 3px 0;vertical-align:middle}audio{height:28px}</style>
<h1>${unheard.length} unheard recordings</h1><p>Newest first. When you've listened: <code>npm run listen -- --heard</code></p>
<table>${unheard.map((f) => `<tr><td>${when(f)}</td><td>${escape(label(f))}</td><td><audio controls preload="none" src="../${encodeURI(f)}"></audio></td></tr>`).join('\n')}</table>
${mixes.length ? `<h2>The Engineer in the mix</h2><table>${mixes.map((f) => `<tr><td>${escape(f.replace('.mp3', ''))}</td><td><audio controls preload="none" src="voice-mix/${encodeURI(f)}"></audio></td></tr>`).join('')}</table>` : ''}
${unrecorded.length ? `<h2>${unrecorded.length} lines with no recording</h2><ul>${unrecorded.map((l) => `<li>${l.who}: ${escape(l.text)}</li>`).join('')}</ul>` : ''}
`);

console.log(`${unheard.length} of ${sounds.length} recordings unheard -> open ${PAGE}`);
for (const f of unheard.slice(0, 10)) console.log(`  ${when(f)}  ${label(f).slice(0, 90)}`);
if (unheard.length > 10) console.log(`  …${unheard.length - 10} more on the page`);
if (mixes.length) console.log(`${mixes.length} renders of the Engineer in the mix (on the page): ${MIX}`);
if (unrecorded.length) console.log(`${unrecorded.length} lines have no recording (on the page)`);
