// Composes the recorded score with ElevenLabs Music. Node 22.18+ runs this TypeScript directly:
//
//   node scripts/music.ts list                     tracks and whether each is composed / stale
//   node scripts/music.ts compose [ids…] [--force]  compose new or changed tracks into public/music/
//   node scripts/music.ts master [ids…]           re-master from the raw takes (trim silence, level to each track's loudness)
//   node scripts/music.ts audition                 write music-previews/index.html to listen to every track
//
// The brief (style, key, tempo, per-zone prompts) is scripts/music-score.json. Editing a prompt marks that track stale.
// Key: ELEVENLABS_API_KEY from the environment, .env.local or .env (never printed). Behind a TLS-inspecting proxy,
// run with NODE_EXTRA_CA_CERTS pointing at your keychain roots.
import { readFileSync, writeFileSync, existsSync, mkdirSync, copyFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { lineKey } from '../src/audio/lines.ts';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const SCORE = join(ROOT, 'scripts/music-score.json');
const OUT = join(ROOT, 'public/music');
const MANIFEST = join(OUT, 'manifest.json');
const RAW = join(ROOT, 'music-raw'); // untouched takes from the API (gitignored), so re-mastering costs nothing
const LUFS = -18; // default; each track may set its own (calm zones sit lower than combat)

/** One stretch of a track with its own key, riff and drums. A long prompt alone gives four minutes of one idea. */
interface Section { name: string; seconds: number; styles: string[]; hold?: 'low' | 'medium' | 'high';
  /** Build this section on a stretch of another of our tracks (`like`), in seconds of its raw take: same tune, new arrangement. */
  from?: { start: number; end: number; strength?: 'low' | 'medium' | 'high' | 'xhigh' } }
/** `sections` replaces the prompt when composing: `base` is said at the start and end of every section, `avoid` is ruled out in all of them */
interface Track { seconds: number; bpm: number; lufs?: number; prompt: string; style?: 'global' | 'global2'; startAt?: number; /** s cut off a take that fades out, so the loop meets it at full level */ cutEnd?: number; /** s cut off the front for good: an opening nobody wants to hear (`startAt` only skips it) */ cutStart?: number; base?: string[]; avoid?: string[]; sections?: Section[]; /** the track its sections' `from` points into */ like?: string }
interface Score { model: string; global: string; global2: string; tracks: Record<string, Track> }
interface Manifest { tracks: Record<string, { file: string; sig: string; bpm: number; seconds: number; body?: number; /** where each section starts, seconds */ marks?: number[] }> }

function apiKey(): string {
  if (process.env.ELEVENLABS_API_KEY) return process.env.ELEVENLABS_API_KEY.trim();
  for (const name of ['.env.local', '.env']) {
    const f = join(ROOT, name);
    if (existsSync(f)) { const m = /^\s*ELEVENLABS_API_KEY\s*=\s*"?([^"\n]+)"?/m.exec(readFileSync(f, 'utf8')); if (m) return m[1].trim(); }
  }
  console.error('No API key. Run: npx @elevenlabs/cli onboard init  (writes .env)'); process.exit(1);
}
const score = (): Score => JSON.parse(readFileSync(SCORE, 'utf8'));
const manifest = (): Manifest => (existsSync(MANIFEST) ? JSON.parse(readFileSync(MANIFEST, 'utf8')) : { tracks: {} });
const prompt = (s: Score, t: Track) => `${t.prompt}\n\n${s[t.style ?? 'global']}`;
const plan = (t: Track, song = t.like) => t.sections && { chunks: t.sections.map((c, i) => ({
  text: `[${c.name}]\n{instrumental, no vocals}`, duration_ms: c.seconds * 1000,
  positive_styles: [...c.styles, ...(t.base ?? [])], negative_styles: ['vocals', 'singing', 'choir words', 'lyrics', ...(t.avoid ?? [])],
  context_adherence: i ? c.hold ?? 'low' : 'high',
  ...(c.from ? { conditioning_ref: { song_id: song, range: { start_ms: c.from.start * 1000, end_ms: c.from.end * 1000 } }, condition_strength: c.from.strength ?? 'high' } : {}),
})) };
const sig = (s: Score, t: Track) => lineKey('spark', [s.model, t.seconds, t.sections ? JSON.stringify(plan(t)) : prompt(s, t)].join('|'));

function list() {
  const s = score(), m = manifest();
  let total = 0;
  for (const [id, t] of Object.entries(s.tracks)) {
    const e = m.tracks[id]; total += t.seconds;
    console.log(`${!e ? 'MISSING' : e.sig !== sig(s, t) ? 'STALE  ' : 'ok     '} ${id.padEnd(10)} ${t.seconds}s @ ${t.bpm} BPM`);
  }
  console.log(`total ${(total / 60).toFixed(1)} min`);
}

/** The id ElevenLabs knows one of our raw takes by. Uploaded once, then remembered beside the takes. */
async function songId(id: string, key: string): Promise<string> {
  const known = join(RAW, 'songs.json'), take = readFileSync(join(RAW, `${id}.mp3`));
  const ids: Record<string, string> = existsSync(known) ? JSON.parse(readFileSync(known, 'utf8')) : {};
  const at = `${id}-${createHash('sha1').update(take).digest('hex').slice(0, 10)}`;
  if (ids[at]) return ids[at];
  const form = new FormData(); form.append('file', new Blob([take], { type: 'audio/mpeg' }), 'track.mp3');
  const res = await fetch('https://api.elevenlabs.io/v1/music/upload', { method: 'POST', headers: { 'xi-api-key': key }, body: form });
  if (!res.ok) throw new Error(`upload of ${id}: HTTP ${res.status} ${(await res.text()).slice(0, 400)}`);
  ids[at] = ((await res.json()) as { song_id: string }).song_id;
  writeFileSync(known, JSON.stringify(ids, null, 1) + '\n');
  return ids[at];
}
/** where each section that is left starts in the mastered file */
const marks = (t: Track) => t.sections && [...new Set(t.sections.flatMap((c, i, all) => {
  const from = all.slice(0, i).reduce((n, o) => n + o.seconds, 0), cut = t.cutStart ?? 0;
  return from + c.seconds <= cut + 1 ? [] : [+Math.max(t.startAt ?? 0, from - cut).toFixed(2)];
}))];

async function compose(ids: string[], force: boolean) {
  const key = apiKey(), s = score(), m = manifest();
  mkdirSync(OUT, { recursive: true });
  const todo = Object.entries(s.tracks).filter(([id, t]) => (!ids.length || ids.includes(id)) && (force || m.tracks[id]?.sig !== sig(s, t)));
  console.log(`${todo.length} track(s), ${(todo.reduce((n, [, t]) => n + t.seconds, 0) / 60).toFixed(1)} min of music`);
  let next = 0;
  const work = async () => {
    for (let job; (job = todo[next++]);) {
      const [id, t] = job;
      const body = t.sections ? { composition_plan: plan(t, t.like && await songId(t.like, key)), model_id: s.model } : { prompt: prompt(s, t), music_length_ms: t.seconds * 1000, model_id: s.model, force_instrumental: true };
      for (let attempt = 0; ; attempt++) {
        const res = await fetch('https://api.elevenlabs.io/v1/music?output_format=mp3_44100_192', { method: 'POST', headers: { 'xi-api-key': key, 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
        if (res.ok) {
          const file = `${id}.mp3`;
          mkdirSync(RAW, { recursive: true });
          writeFileSync(join(RAW, file), Buffer.from(await res.arrayBuffer()));
          m.tracks[id] = { file, sig: sig(s, t), bpm: t.bpm, seconds: t.seconds, body: master(id), marks: marks(t) };
          writeFileSync(MANIFEST, JSON.stringify(m, null, 1) + '\n');
          console.log(`  ✓ ${id}`);
          break;
        }
        const txt = (await res.text()).slice(0, 600);
        if ((res.status === 429 || res.status >= 500) && attempt < 4) { await new Promise((r) => setTimeout(r, 4000 * 2 ** attempt)); continue; }
        console.log(`  ✗ ${id}: HTTP ${res.status} ${txt}`);
        break;
      }
    }
  };
  await Promise.all([work(), work()]);
}

/** trim leading/trailing silence and level to LUFS with a two-pass linear loudnorm (dynamics untouched) */
/** returns where the track should start playing (seconds) */
function master(id: string): number {
  const LUFS = score().tracks[id]?.lufs ?? -18;
  const raw = join(RAW, `${id}.mp3`), out = join(OUT, `${id}.mp3`);
  if (!existsSync(raw)) { if (!existsSync(out)) return 0; mkdirSync(RAW, { recursive: true }); copyFileSync(out, raw); }
  const trim = 'silenceremove=start_periods=1:start_threshold=-55dB:start_silence=0.05,areverse,silenceremove=start_periods=1:start_threshold=-55dB:start_silence=0.05,areverse';
  const cut = score().tracks[id]?.cutEnd;
  const front = score().tracks[id]?.cutStart;
  const src = [front && `atrim=start=${front},asetpts=PTS-STARTPTS,afade=t=in:d=0.01`, cut && `areverse,atrim=start=${cut},asetpts=PTS-STARTPTS,areverse`].filter(Boolean).join(',') || 'anull';
  const probe = spawnSync('ffmpeg', ['-hide_banner', '-i', raw, '-af', `${trim},${src},loudnorm=I=${LUFS}:TP=-1.5:LRA=18:print_format=json`, '-f', 'null', '-'], { encoding: 'utf8' });
  const j = JSON.parse(/\{[^{}]*"input_i"[^{}]*\}/.exec(probe.stderr)![0]);
  const ln = `loudnorm=I=${LUFS}:TP=-1.5:LRA=18:measured_I=${j.input_i}:measured_TP=${j.input_tp}:measured_LRA=${j.input_lra}:measured_thresh=${j.input_thresh}:offset=${j.target_offset}:linear=true`;
  const r = spawnSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', raw, '-af', `${trim},${src},${ln}`, '-ar', '44100', '-b:a', '192k', out], { encoding: 'utf8' });
  if (r.status !== 0) throw new Error(`ffmpeg failed for ${id}: ${r.stderr}`);
  const body = score().tracks[id]?.startAt ?? findBody(out);
  console.log(`    mastered ${id}: ${(+j.input_i).toFixed(1)} -> ${LUFS} LUFS, plays from ${body.toFixed(1)}s`);
  return body;
}

/** where the track gets going: the first moment its 3 s loudness reaches within 5 LU of the whole track's (capped at 40% in) */
function findBody(file: string): number {
  const r = spawnSync('ffmpeg', ['-hide_banner', '-i', file, '-af', 'ebur128=framelog=verbose', '-f', 'null', '-'], { encoding: 'utf8' });
  const I = +(/I:\s+(-?[\d.]+) LUFS/.exec(r.stderr.split('Summary:')[1] ?? '')?.[1] ?? -18);
  const dur = +(/Duration: (\d+):(\d+):([\d.]+)/.exec(r.stderr) ?? []).slice(1).reduce((a, v, i) => a + +v * [3600, 60, 1][i], 0);
  for (const m of r.stderr.matchAll(/t:\s*([\d.]+)\s+TARGET.*?S:\s*(-?[\d.]+)/g)) if (+m[2] >= I - 5) return Math.max(0, Math.min(+m[1] - 3, dur * 0.4));
  return 0;
}

function audition() {
  const s = score(), m = manifest(), dir = join(ROOT, 'music-previews');
  mkdirSync(dir, { recursive: true });
  const rows = Object.entries(s.tracks).map(([id, t]) => m.tracks[id] ? `<h2>${id}</h2><p style="opacity:.7">${t.prompt}</p><audio controls preload=none src="../public/music/${m.tracks[id].file}" style="width:100%"></audio>` : `<h2>${id}</h2><p>not composed yet</p>`).join('\n');
  writeFileSync(join(dir, 'index.html'), `<!doctype html><meta charset=utf-8><title>CRYO-BREAK score</title><body style="font:15px system-ui;background:#0b1118;color:#dfe8ef;padding:32px;max-width:820px;margin:auto"><h1>CRYO-BREAK — score</h1>${rows}`);
  console.log(join(dir, 'index.html'));
}

const [cmd, ...rest] = process.argv.slice(2);
const main = async () => {
  if (!cmd || cmd === 'list') return list();
  if (cmd === 'compose') return compose(rest.filter((a) => !a.startsWith('--')), rest.includes('--force'));
  if (cmd === 'audition') return audition();
  if (cmd === 'master') {
    const m = manifest();
    for (const id of rest.length ? rest : Object.keys(score().tracks)) { const b = master(id); if (m.tracks[id]) { m.tracks[id].body = b; m.tracks[id].marks = marks(score().tracks[id]); } }
    writeFileSync(MANIFEST, JSON.stringify(m, null, 1) + '\n'); return;
  }
  console.log('usage: node scripts/music.ts list | compose [ids…] [--force] | audition');
};
main().catch((e) => { console.error(String(e.message ?? e)); process.exit(1); });
