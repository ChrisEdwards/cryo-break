// Records the game's sound effects with ElevenLabs Sound Effects. Node 22.18+ runs this TypeScript directly:
//
//   node scripts/sfx.ts list                     every sound, takes, and the credit cost of what's missing
//   node scripts/sfx.ts record [names…] [--force]  record new/changed sounds into public/sfx/
//   node scripts/sfx.ts keep <name> <n…>          keep only those takes (1-based) as approved under the CURRENT brief;
//                                                 the next record tops the sound back up to its take count
//   node scripts/sfx.ts audition                 write sfx-previews/index.html to listen to every take
//
// The brief is scripts/sfx-brief.json. A prompt and the style together may be 450 characters at most. For a gun, ask for "no musical
// tone, no pitch sweep": without it, half the quench gun's takes held one steady pitch, the "boop" Chris disliked. Several takes per one-shot: the game picks one at random (never the same twice
// running) so repeated sounds - shots, impacts, footsteps - never machine-gun the same sample. One-shots are mono
// (the game positions them in 3D), trimmed and peak-normalised; loops are seamless WAV (no MP3 padding click).
// Key: ELEVENLABS_API_KEY from the environment, .env.local or .env (never printed). Behind a TLS-inspecting proxy, run
// with NODE_EXTRA_CA_CERTS pointing at your keychain roots.
import { readFileSync, writeFileSync, existsSync, mkdirSync, rmSync, readdirSync, renameSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import { lineKey } from '../src/audio/lines.ts';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const BRIEF = join(ROOT, 'scripts/sfx-brief.json');
const OUT = join(ROOT, 'public/sfx');
const RAW = join(ROOT, 'sfx-raw');
const MANIFEST = join(OUT, 'manifest.json');
const CREDITS_PER_SEC = 40;

type OneShot = [prompt: string, seconds: number, takes: number, gain: number];
type Loop = [prompt: string, seconds: number, gain: number];
interface Brief { model: string; style: string; oneShots: Record<string, OneShot>; loops: Record<string, Loop> }
interface Manifest { oneShots: Record<string, { files: string[]; gain: number; sig: string }>; loops: Record<string, { file: string; gain: number; sig: string }> }

function apiKey(): string {
  if (process.env.ELEVENLABS_API_KEY) return process.env.ELEVENLABS_API_KEY.trim();
  for (const name of ['.env.local', '.env']) {
    const f = join(ROOT, name);
    if (existsSync(f)) { const m = /^\s*ELEVENLABS_API_KEY\s*=\s*"?([^"\n]+)"?/m.exec(readFileSync(f, 'utf8')); if (m) return m[1].trim(); }
  }
  console.error('No API key. Run: npx @elevenlabs/cli onboard init  (writes .env)'); process.exit(1);
}
const brief = (): Brief => JSON.parse(readFileSync(BRIEF, 'utf8'));
const manifest = (): Manifest => (existsSync(MANIFEST) ? JSON.parse(readFileSync(MANIFEST, 'utf8')) : { oneShots: {}, loops: {} });
const sigOf = (b: Brief, parts: unknown[]) => lineKey('spark', JSON.stringify([b.model, b.style, ...parts]));

async function generate(key: string, b: Brief, text: string, seconds: number, loop: boolean): Promise<Buffer> {
  const body = { text: `${text}. ${b.style}`, duration_seconds: Math.max(0.5, seconds), prompt_influence: 0.55, model_id: b.model, loop };
  for (let attempt = 0; ; attempt++) {
    const res = await fetch('https://api.elevenlabs.io/v1/sound-generation?output_format=mp3_44100_192', { method: 'POST', headers: { 'xi-api-key': key, 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
    if (res.ok) return Buffer.from(await res.arrayBuffer());
    const txt = (await res.text()).slice(0, 400);
    if ((res.status === 429 || res.status >= 500) && attempt < 5) { await new Promise((r) => setTimeout(r, 2000 * 2 ** attempt)); continue; }
    throw new Error(`HTTP ${res.status} ${txt}`);
  }
}
function ff(args: string[]) { const r = spawnSync('ffmpeg', ['-y', '-loglevel', 'error', ...args], { encoding: 'utf8' }); if (r.status !== 0) throw new Error(r.stderr); }
function peakDb(file: string): number {
  const r = spawnSync('ffmpeg', ['-hide_banner', '-i', file, '-af', 'volumedetect', '-f', 'null', '-'], { encoding: 'utf8' });
  return +(/max_volume: (-?[\d.]+) dB/.exec(r.stderr)?.[1] ?? 0);
}
/** mono, leading silence trimmed, 8 ms fade-in / 40 ms fade-out, peak -1 dBFS */
function finishOneShot(raw: string, out: string) {
  const tmp = out + '.tmp.wav';
  ff(['-i', raw, '-ac', '1', '-af', 'silenceremove=start_periods=1:start_threshold=-50dB,areverse,silenceremove=start_periods=1:start_threshold=-60dB,areverse,afade=t=in:d=0.008', tmp]);
  const dur = +spawnSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', tmp], { encoding: 'utf8' }).stdout;
  const gain = -1 - peakDb(tmp);
  ff(['-i', tmp, '-af', `volume=${gain.toFixed(2)}dB,afade=t=out:st=${Math.max(0, dur - 0.04).toFixed(3)}:d=0.04`, '-ar', '44100', '-b:a', '160k', out]);
  rmSync(tmp);
}
/** loops: keep length exactly (seamless), 32 kHz WAV (no encoder padding), peak -1 dBFS; the room tone stays stereo */
function finishLoop(raw: string, out: string, stereo: boolean) {
  const gain = -1 - peakDb(raw);
  ff(['-i', raw, '-ac', stereo ? '2' : '1', '-af', `volume=${gain.toFixed(2)}dB`, '-ar', '32000', '-c:a', 'pcm_s16le', out]);
}

function list() {
  const b = brief(), m = manifest();
  let cost = 0;
  for (const [n, [, s, takes]] of Object.entries(b.oneShots)) {
    const e = m.oneShots[n], st = !e ? 'MISSING' : e.sig !== sigOf(b, b.oneShots[n]) ? 'STALE  ' : e.files.length < takes ? 'TOP-UP ' : 'ok     ';
    if (st !== 'ok     ') cost += s * (st === 'TOP-UP ' ? takes - e!.files.length : takes) * CREDITS_PER_SEC;
    console.log(`${st} ${n.padEnd(24)} ${takes} × ${s}s`);
  }
  for (const [n, [, s]] of Object.entries(b.loops)) {
    const e = m.loops[n], st = !e ? 'MISSING' : e.sig !== sigOf(b, b.loops[n]) ? 'STALE  ' : 'ok     ';
    if (st !== 'ok     ') cost += s * CREDITS_PER_SEC;
    console.log(`${st} loop:${n.padEnd(19)} ${s}s`);
  }
  console.log(`\nto record: ~${Math.round(cost).toLocaleString()} credits`);
}

async function record(only: string[], force: boolean) {
  const key = apiKey(), b = brief(), m = manifest();
  mkdirSync(OUT, { recursive: true }); mkdirSync(RAW, { recursive: true });
  type Job = () => Promise<void>;
  const jobs: Job[] = [];
  const want = (n: string) => !only.length || only.includes(n);
  for (const [n, spec] of Object.entries(b.oneShots)) {
    const sig = sigOf(b, spec);
    const have = m.oneShots[n];
    const topUp = !force && have?.sig === sig;
    if (!want(n) || (topUp && have.files.length >= spec[2])) continue;
    const [prompt, secs, takes, gain] = spec;
    jobs.push(async () => {
      // top-up keeps the approved takes and records only the missing ones
      const files: string[] = topUp ? [...have.files] : [];
      const used = new Set(files.map((f) => +/-(\d+)\.mp3$/.exec(f)![1]));
      for (let i = 1; files.length < takes; i++) {
        if (used.has(i)) continue;
        const raw = join(RAW, `${n}-${i}.mp3`), file = `${n}-${i}.mp3`;
        writeFileSync(raw, await generate(key, b, prompt, secs, false));
        finishOneShot(raw, join(OUT, file));
        files.push(file);
      }
      m.oneShots[n] = { files, gain, sig };
      save(m);
      console.log(`  ✓ ${n} (${takes}${topUp ? `, ${takes - have.files.length} new` : ''})`);
    });
  }
  for (const [n, spec] of Object.entries(b.loops)) {
    const sig = sigOf(b, spec);
    if (!want('loop:' + n) && !want(n)) continue;
    if (!force && m.loops[n]?.sig === sig) continue;
    const [prompt, secs, gain] = spec;
    jobs.push(async () => {
      const raw = join(RAW, `loop-${n}.mp3`), file = `loop-${n}.wav`;
      writeFileSync(raw, await generate(key, b, `${prompt}, seamless loop`, secs, true));
      finishLoop(raw, join(OUT, file), n === 'station');
      m.loops[n] = { file, gain, sig };
      save(m);
      console.log(`  ✓ loop:${n}`);
    });
  }
  console.log(`${jobs.length} sound(s) to record`);
  let next = 0, failed = 0;
  const worker = async () => { for (let j; (j = jobs[next++]);) { try { await j(); } catch (e) { failed++; console.log(`  ✗ ${String((e as Error).message).slice(0, 300)}`); } } };
  await Promise.all([worker(), worker(), worker(), worker()]);
  // drop sounds that are no longer in the brief
  for (const n of Object.keys(m.oneShots)) if (!b.oneShots[n]) delete m.oneShots[n];
  for (const n of Object.keys(m.loops)) if (!b.loops[n]) delete m.loops[n];
  const live = new Set([...Object.values(m.oneShots).flatMap((e) => e.files), ...Object.values(m.loops).map((e) => e.file), 'manifest.json']);
  for (const f of readdirSync(OUT)) if (!live.has(f)) rmSync(join(OUT, f));
  save(m);
  if (failed) { console.log(`${failed} failed; run again to retry them`); process.exitCode = 1; }
}
function keep(name: string, picks: number[]) {
  const b = brief(), m = manifest(), e = m.oneShots[name], spec = b.oneShots[name];
  if (!e || !spec) throw new Error(`no recorded sound '${name}' in the brief`);
  const kept = picks.map((n) => e.files[n - 1]).filter(Boolean);
  // two-step rename so keeping take 2 as take 1 can't clobber anything
  kept.forEach((f, i) => renameSync(join(OUT, f), join(OUT, `${name}-keep${i + 1}.tmp`)));
  for (const f of e.files) if (existsSync(join(OUT, f))) rmSync(join(OUT, f));
  const files = kept.map((_, i) => { const f = `${name}-${i + 1}.mp3`; renameSync(join(OUT, `${name}-keep${i + 1}.tmp`), join(OUT, f)); return f; });
  m.oneShots[name] = { files, gain: spec[3], sig: sigOf(b, spec) };
  save(m);
  console.log(`${name}: kept ${files.length}, ${Math.max(0, spec[2] - files.length)} to record`);
}
function save(m: Manifest) { writeFileSync(MANIFEST, JSON.stringify(m, null, 1) + '\n'); }

function audition() {
  const b = brief(), m = manifest(), dir = join(ROOT, 'sfx-previews');
  mkdirSync(dir, { recursive: true });
  const row = (n: string, prompt: string, files: string[]) => `<tr><td><b>${n}</b><br><small>${prompt}</small></td><td>${files.map((f) => `<audio controls preload=none src="../public/sfx/${f}"></audio>`).join(' ')}</td></tr>`;
  const html = [...Object.entries(b.oneShots).map(([n, s]) => row(n, s[0], m.oneShots[n]?.files ?? [])), ...Object.entries(b.loops).map(([n, s]) => row('loop: ' + n, s[0], m.loops[n] ? [m.loops[n].file] : []))].join('\n');
  writeFileSync(join(dir, 'index.html'), `<!doctype html><meta charset=utf-8><title>CRYO-BREAK sfx</title><body style="font:14px system-ui;background:#0b1118;color:#dfe8ef;padding:24px"><h1>CRYO-BREAK — sound effects</h1><table cellpadding=6>${html}</table>`);
  console.log(join(dir, 'index.html'));
}

const [cmd, ...rest] = process.argv.slice(2);
const main = async () => {
  if (!cmd || cmd === 'list') return list();
  if (cmd === 'record') return record(rest.filter((a) => !a.startsWith('--')), rest.includes('--force'));
  if (cmd === 'audition') return audition();
  if (cmd === 'keep') return keep(rest[0], rest.slice(1).map(Number));
  console.log('usage: node scripts/sfx.ts list | record [names…] [--force] | keep <name> <n…> | audition');
};
main().catch((e) => { console.error(String(e.message ?? e)); process.exit(1); });
