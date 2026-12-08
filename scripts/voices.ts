// Records every SPARK / HALCYON line with ElevenLabs. Node 22.18+ runs this TypeScript directly:
//
//   node scripts/voices.ts list                 every line in the game, and whether it has a recording
//   node scripts/voices.ts audition [who]       design 3 bespoke candidate voices per character -> voice-previews/
//   node scripts/voices.ts cast <who> <n|id>    keep audition candidate n (or an existing voice id) for a character
//   node scripts/voices.ts record [--force] [--only who]   record new/changed lines into public/voice/
//
// API key: ELEVENLABS_API_KEY in the environment, .env.local or .env (both gitignored; `elevenlabs onboard` writes .env).
// Behind a TLS-inspecting proxy, run with NODE_EXTRA_CA_CERTS pointing at your keychain roots. The key is never printed.
// Lines are found by scanning src/game and src/levels for say('spark'|'halcyon', ...) calls (src/audio/lines.ts), so editing a line's
// text marks it for re-recording automatically; the game falls back to the browser's speech engine for missing clips.
import { readFileSync, writeFileSync, existsSync, mkdirSync, readdirSync, rmSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { extractLines, uniqueLines, lineKey, type Who, type VoiceLine } from '../src/audio/lines.ts';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const CAST_FILE = join(ROOT, 'scripts/voice-cast.json');
const OUT = join(ROOT, 'public/voice');
const MANIFEST = join(OUT, 'manifest.json');
const PREVIEWS = join(ROOT, 'voice-previews');
const API = 'https://api.elevenlabs.io';

interface Role { voiceId: string; description: string; settings: Record<string, number | boolean> }
interface Cast { model: string; designModel: string; spark: Role; halcyon: Role }
interface Entry { who: Who; text: string; file: string; sig: string }
interface Manifest { lines: Record<string, Entry> }

/** performance direction (Eleven v3/v4 audio tags) prepended to the spoken text; keyed by exact line text */
const DIRECTION: Record<string, string> = {
  "Engineer? Engineer, can you hear me? Your pod's coolant has failed.": '[urgent, close to the mic]',
  "I can't open it from out here. You'll have to break the glass yourself.": '[apologetic, hurried]',
  '…Or that. That works.': '[surprised] [relieved chuckle]',
  'Pod two-oh-seven reports an unscheduled wake. Please remain still. A unit is coming to assist you.': '[calm, measured announcement]',
  'Hold still, Engineer. This will not hurt.': '[calm, clinical reassurance]',
  'Every one of them is sleeping peacefully. You are the only one causing distress.': '[politely disapproving announcement]',
  'Surgical theatre sealed. Please lie on the table.': '[calm, clinical]',
  'You have been given every opportunity to rest. I am withdrawing that option.': '[cold, firm, final announcement]',
  'You are exhausting yourself. Lie down.': '[firm, patient]',
  'Noted.': '[flat, cold]',
  'There. Rest.': '[calm, final]',
  'Nothing up there but furnaces and cold. Come back down when you are tired.': '[calm announcement, faintly condescending]',
  'Frozen alloy shatters. Remember that.': '[impressed]',
  'Prototype hardware. Somebody hid this on purpose.': '[curious]',
  'Structural gap. Something back there.': '[curious]',
  "…That's the foundry loader. We're not equipped for that. Yet.": '[awed, then wry]',
  "Gate's down. Hold on to something — it's a long way up.": '[relieved, breathless]',
  'Scatter-Blaster. Get close. Very close.': '[mischievously]',
  'A Volt-Lance prototype. It goes through things. Several things.': '[impressed, dry]',
};
/** ffmpeg approximation of the in-game processing, for auditions */
const IN_GAME: Record<Who, string> = {
  spark: 'highpass=f=150,equalizer=f=3000:t=q:w=0.8:g=3.5,lowpass=f=11000,aecho=0.8:0.85:23:0.12',
  halcyon: 'highpass=f=320,equalizer=f=1700:t=q:w=0.7:g=4,lowpass=f=6500,aecho=0.8:0.8:75|190|420:0.3|0.16|0.07',
};
/** subtitle text -> what the voice should actually say */
const SPOKEN: [RegExp, string][] = [[/\bWASD\b/g, 'W-A-S-D'], [/\bSHIFT\b/g, 'Shift'], [/Med-Deck/g, 'Med Deck'], [/…/g, '...']];

function apiKey(): string {
  const env = process.env.ELEVENLABS_API_KEY;
  if (env) return env.trim();
  for (const name of ['.env.local', '.env']) {
    const f = join(ROOT, name);
    if (existsSync(f)) { const m = /^\s*ELEVENLABS_API_KEY\s*=\s*"?([^"\n]+)"?/m.exec(readFileSync(f, 'utf8')); if (m) return m[1].trim(); }
  }
  console.error('No API key. Run: npx @elevenlabs/cli onboard init  (writes .env), or put ELEVENLABS_API_KEY=... in .env.local.');
  process.exit(1);
}
const cast = (): Cast => JSON.parse(readFileSync(CAST_FILE, 'utf8'));
const manifest = (): Manifest => (existsSync(MANIFEST) ? JSON.parse(readFileSync(MANIFEST, 'utf8')) : { lines: {} });

/** every spoken line: the engine (src/game, game.ts first), then each level's scripts (src/levels/**), in campaign order */
function gameLines(): VoiceLine[] {
  const ts = (dir: string): string[] => readdirSync(dir, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name))
    .flatMap((e) => (e.isDirectory() ? ts(join(dir, e.name)) : e.name.endsWith('.ts') ? [join(dir, e.name)] : []));
  const game = ts(join(ROOT, 'src/game')).sort((a, b) => (a.endsWith('/game.ts') ? -1 : b.endsWith('/game.ts') ? 1 : a.localeCompare(b)));
  return uniqueLines([...game, ...ts(join(ROOT, 'src/levels'))].flatMap((f) => extractLines(readFileSync(f, 'utf8'))));
}
function performance(l: VoiceLine): string {
  let t = l.text; for (const [re, s] of SPOKEN) t = t.replace(re, s);
  const dir = DIRECTION[l.text] ?? (l.urgent ? (l.who === 'spark' ? '[urgent, shouting over combat]' : '[cold]') : '');
  return (dir ? dir + ' ' : '') + t;
}
/** what a recording depends on: re-record when any of it changes */
function signature(c: Cast, l: VoiceLine) { const r = c[l.who]; return lineKey(l.who, [c.model, r.voiceId, JSON.stringify(r.settings), performance(l)].join('|')); }

async function api(path: string, body: unknown, key: string): Promise<Response> {
  for (let attempt = 0; ; attempt++) {
    const res = await fetch(API + path, { method: 'POST', headers: { 'xi-api-key': key, 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
    if (res.ok) return res;
    if ((res.status === 429 || res.status >= 500 || res.status === 409) && attempt < 5) { await new Promise((r) => setTimeout(r, 1500 * 2 ** attempt)); continue; }
    throw new Error(`${path}: HTTP ${res.status} ${(await res.text()).slice(0, 400)}`);
  }
}

async function list() {
  const c = cast(), m = manifest();
  for (const l of gameLines()) {
    const e = m.lines[lineKey(l.who, l.text)];
    const st = !e ? 'MISSING' : e.sig !== signature(c, l) ? 'STALE  ' : 'ok     ';
    console.log(`${st} ${l.who.padEnd(7)} ${performance(l)}`);
  }
  for (const who of ['spark', 'halcyon'] as Who[]) if (!c[who].voiceId) console.log(`\n${who}: no voice cast yet -> node scripts/voices.ts audition ${who}`);
}

async function audition(only?: Who) {
  const key = apiKey(), c = cast();
  mkdirSync(PREVIEWS, { recursive: true });
  for (const who of (only ? [only] : ['spark', 'halcyon']) as Who[]) {
    const sample = gameLines().filter((l) => l.who === who).map((l) => l.text).join(' ').slice(0, 900);
    console.log(`designing ${who}…`);
    const res = await api('/v1/text-to-voice/design?output_format=mp3_44100_128', { voice_description: c[who].description, model_id: c.designModel, text: sample }, key);
    const j = (await res.json()) as { previews: { audio_base_64: string; generated_voice_id: string }[] };
    const ids: string[] = [];
    j.previews.forEach((p, i) => {
      const f = join(PREVIEWS, `${who}-${i + 1}.mp3`);
      writeFileSync(f, Buffer.from(p.audio_base_64, 'base64')); ids.push(p.generated_voice_id);
      // also render it the way the game will play it (approximates AudioEngine.playLine's character chain)
      spawnSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', f, '-af', IN_GAME[who], f.replace('.mp3', '-ingame.mp3')]);
    });
    writeFileSync(join(PREVIEWS, `${who}.json`), JSON.stringify(ids, null, 2));
    console.log(`  ${ids.length} candidates: ${ids.map((_, i) => `voice-previews/${who}-${i + 1}.mp3`).join('  ')}`);
    console.log(`  keep one with: node scripts/voices.ts cast ${who} <1-${ids.length}>`);
  }
}

async function castVoice(who: Who, pick: string) {
  const c = cast();
  if (/^\d+$/.test(pick)) {
    const ids: string[] = JSON.parse(readFileSync(join(PREVIEWS, `${who}.json`), 'utf8'));
    const gid = ids[Number(pick) - 1];
    if (!gid) throw new Error(`no candidate ${pick}`);
    const res = await api('/v1/text-to-voice', { voice_name: `CRYO-BREAK ${who.toUpperCase()}`, voice_description: c[who].description, generated_voice_id: gid, labels: { project: 'cryo-break', role: who } }, apiKey());
    c[who].voiceId = ((await res.json()) as { voice_id: string }).voice_id;
  } else c[who].voiceId = pick;
  writeFileSync(CAST_FILE, JSON.stringify(c, null, 2) + '\n');
  console.log(`${who} cast: ${c[who].voiceId}. Now: node scripts/voices.ts record --only ${who}`);
}

async function record(force: boolean, only?: Who) {
  const key = apiKey(), c = cast(), m = manifest();
  mkdirSync(OUT, { recursive: true });
  const lines = gameLines();
  const todo = lines.filter((l) => (!only || l.who === only) && c[l.who].voiceId && (force || m.lines[lineKey(l.who, l.text)]?.sig !== signature(c, l)));
  for (const who of ['spark', 'halcyon'] as Who[]) if (!c[who].voiceId && (!only || only === who)) console.log(`skipping ${who}: no voice cast (run: node scripts/voices.ts audition ${who})`);
  console.log(`${todo.length} line(s) to record`);
  let i = 0;
  const work = async () => {
    for (let l; (l = todo[i++]);) {
      const k = lineKey(l.who, l.text), r = c[l.who];
      const res = await api(`/v1/text-to-speech/${r.voiceId}?output_format=mp3_44100_128`, { text: performance(l), model_id: c.model, voice_settings: r.settings, seed: parseInt(k.slice(0, 7), 16) }, key);
      const file = `${l.who}-${k}.mp3`;
      writeFileSync(join(OUT, file), Buffer.from(await res.arrayBuffer()));
      m.lines[k] = { who: l.who, text: l.text, file, sig: signature(c, l) };
      console.log(`  ✓ ${l.who.padEnd(7)} ${l.text}`);
    }
  };
  await Promise.all([work(), work(), work()]);
  // drop recordings for lines that no longer exist in the game
  const live = new Set(lines.map((l) => lineKey(l.who, l.text)));
  for (const [k, e] of Object.entries(m.lines)) if (!live.has(k)) { rmSync(join(OUT, e.file), { force: true }); delete m.lines[k]; console.log(`  - removed stale ${e.file}`); }
  writeFileSync(MANIFEST, JSON.stringify(m, null, 1) + '\n');
}

const [cmd, ...rest] = process.argv.slice(2);
const flag = (f: string) => rest.includes(f);
const onlyArg = rest[rest.indexOf('--only') + 1] as Who | undefined;
const main = async () => {
  if (cmd === 'list' || !cmd) return list();
  if (cmd === 'audition') return audition(rest[0] as Who | undefined);
  if (cmd === 'cast') return castVoice(rest[0] as Who, rest[1]);
  if (cmd === 'record') return record(flag('--force'), flag('--only') ? onlyArg : undefined);
  console.log('usage: node scripts/voices.ts list | audition [who] | cast <who> <n|voiceId> | record [--force] [--only who]');
};
main().catch((e) => { console.error(String(e.message ?? e)); process.exit(1); });
