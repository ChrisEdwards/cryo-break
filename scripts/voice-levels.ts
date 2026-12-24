// Can you hear everyone? Plays each speaker's lines through the game's own audio engine, in headless Chrome, and measures
// what comes out. Node 22.18+ runs this TypeScript directly:
//
//   npm run voice-levels                    every line on its own, then a few per speaker over music, ambience and a firefight
//   npm run voice-levels -- --lines         every line on its own only (fast)
//   npm run voice-levels -- --save after    also keep the fight and a quiet talk in sound-previews/voice-mix/, for a person's
//                                           ears (npm run listen puts them on its page)
//
// Fails when the Engineer is quieter or duller than SPARK, when he is buried in the fight, or when anything reaches the ceiling.
import { chromium, type Page } from 'playwright-core';
import { createServer } from 'vite';
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';
import { loudness } from '../src/audio/loudness.ts';

type Who = 'player' | 'spark' | 'halcyon';
const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const { values: opt } = parseArgs({ options: { lines: { type: 'boolean' }, save: { type: 'string' }, root: { type: 'string', default: ROOT } } });
const WHO: Who[] = ['player', 'spark', 'halcyon'];
/** said over the fight: ordinary lines, not whispers */
const IN_FIGHT: Record<Who, string[]> = {
  player: ['So if we run hot again, it could come back.', "The reactor. Aren't we trying to avoid heat?", '…Get us there. We decide when we see it.'],
  spark: ["That's both. Back to the tower hall.", 'Brine pipe, right above them. Hit the joint.'],
  halcyon: ['There is no rest for you up there, Engineer.', 'I have stopped the lift. It is cold where you are, Engineer. Rest there.'],
};
/** a quiet talk with only the station's hum under it */
const TALK: [Who, string][] = [['player', 'SPARK… HALCYON said our fire was seen.'], ['spark', 'Seen by who?'], ['player', 'Not who. What. It looks for heat.'], ['spark', 'How do you know?'], ['player', '…I just do.'],
  ['spark', '…And I lit a fireball.'], ['player', 'We both did.']];
/** what must hold (dB, against SPARK unless said) */
const LIMITS = { quieter: 1, duller: 3, overBed: 6, ceiling: -0.9 };

const manifest = JSON.parse(readFileSync(join(ROOT, 'public/voice/manifest.json'), 'utf8')).lines as Record<string, { who: Who; text: string; file: string }>;
const lines = Object.values(manifest);
const clip = (who: Who, text: string) => { const e = lines.find((l) => l.who === who && l.text === text); if (!e) throw new Error(`no recording of ${who}: ${text}`); return e; };

interface Take { who: Who; text: string; from: number; to: number }
interface Recording { rate: number; left: Float32Array; right: Float32Array; takes: Take[] }
type Pass = 'voice' | 'bed' | 'mix';
type Under = 'nothing' | 'fight' | 'hum';

const server = await createServer({ root: opt.root, logLevel: 'silent', cacheDir: join(ROOT, 'node_modules/.vite-voice-levels'), server: { port: 5400, hmr: false, watch: null } });
await server.listen();
const base = server.resolvedUrls!.local[0]!;
const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--mute-audio', '--autoplay-policy=no-user-gesture-required'] });

/** plays the takes one after another and records the engine's output, in real time */
async function record(page: Page, list: { who: Who; text: string; file: string }[], pass: Pass, under: Under): Promise<Recording> {
  await page.goto(`${base}voice/manifest.json`);
  const { rate, pcm, takes } = await page.evaluate(async ({ list, pass, under }) => {
    let a = 7;
    Math.random = () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
    // listen in on whatever the engine sends to the speakers
    const chunks: Float32Array[] = [], code = `registerProcessor('tap', class extends AudioWorkletProcessor { process([i]) { if (i[0]) { const n = i[0].length, o = new Float32Array(n * 2); o.set(i[0]); o.set(i[1] ?? i[0], n); this.port.postMessage(o, [o.buffer]); } return true; } })`;
    let last: AudioNode | undefined;
    const { connect } = AudioNode.prototype;
    AudioNode.prototype.connect = function (this: AudioNode, to: any, ...rest: any[]) { if (to instanceof AudioDestinationNode) last = this; return (connect as any).call(this, to, ...rest); } as any;
    // @ts-ignore: served by Vite
    const { audio } = await import('/src/audio/index.ts');
    await audio.init();
    const ctx = audio.ctx as AudioContext;
    await ctx.audioWorklet.addModule(URL.createObjectURL(new Blob([code], { type: 'text/javascript' })));
    const tap = new AudioWorkletNode(ctx, 'tap', { numberOfOutputs: 1, channelCount: 2, channelCountMode: 'explicit' });
    tap.port.onmessage = (e) => chunks.push(e.data);
    const wait = (s: number) => new Promise((r) => setTimeout(r, s * 1000));
    audio.setListener({ x: 0, y: 1.6, z: 0 }, { x: 0, y: 0, z: -1 }, { x: 0, y: 1, z: 0 });
    audio.setReverb('hall');
    audio.setVolumes(pass === 'voice' ? { master: 1, music: 0, sfx: 0 } : { master: 1, music: 0.8, sfx: 1 });
    const clips = await Promise.all(list.map(async (l) => audio.decode(await (await fetch(`/voice/${l.file}`)).arrayBuffer())));
    let timer: any;
    const fight = under === 'fight';
    if (under === 'hum') { audio.startAmbience(); await wait(2); }
    if (fight && pass !== 'voice') {
      audio.setMusicCue('cold'); audio.setMusicIntensity(0.75); audio.startMusic(); audio.startAmbience();
      await wait(5); // the recorded effects are in, the combat track is up
      let n = 0;
      timer = setInterval(() => {
        n++;
        if (n % 14 < 9) audio.play('pulse_fire');
        if (n % 5 === 0) audio.play('enemy_hit', { pos: { x: 3, y: 1, z: -9 } });
        if (n % 11 === 0) audio.play('wasp_fire', { pos: { x: -7, y: 3, z: -8 } });
        if (n % 27 === 0) audio.play('enemy_die', { pos: { x: 4, y: 1, z: -8 } });
        if (n % 40 === 0) audio.play('explosion', { pos: { x: -8, y: 1, z: -14 } });
      }, 110);
    }
    await ctx.resume();
    connect.call(last!, tap); connect.call(tap, ctx.destination);
    await wait(0.3);
    const heard = () => chunks.reduce((n, c) => n + c.length / 2, 0), takes: any[] = [];
    for (const [i, { who, text }] of list.entries()) {
      const from = heard() / ctx.sampleRate;
      const h = audio.playLine(clips[i], who, pass === 'bed' ? 0 : 1);
      await h.ended;
      takes.push({ who, text, from, to: heard() / ctx.sampleRate });
      await wait(under === 'nothing' ? 0.25 : 0.6);
    }
    clearInterval(timer);
    const total = heard(), out = new Int16Array(total * 2);
    let at = 0;
    for (const c of chunks) { const n = c.length / 2; for (let i = 0; i < n; i++) { out[at + i] = Math.max(-1, Math.min(1, c[i]!)) * 32767; out[total + at + i] = Math.max(-1, Math.min(1, c[n + i]!)) * 32767; } at += n; }
    const bytes = new Uint8Array(out.buffer);
    let s = '';
    for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
    return { rate: ctx.sampleRate, pcm: btoa(s), takes };
  }, { list: list.map(({ who, text, file }) => ({ who, text, file })), pass, under });
  const raw = Buffer.from(pcm, 'base64'), all = new Int16Array(raw.buffer, raw.byteOffset, raw.byteLength / 2), n = all.length / 2;
  return { rate, takes, left: Float32Array.from(all.subarray(0, n), (v) => v / 32767), right: Float32Array.from(all.subarray(n), (v) => v / 32767) };
}

const cut = (r: Recording, t: Take) => [r.left, r.right].map((c) => c.slice(Math.round(t.from * r.rate), Math.round(t.to * r.rate)));
/** energy between two frequencies, dB, from a plain windowed DFT over 2048-sample frames */
function band(channels: Float32Array[], rate: number, low: number, high: number) {
  const N = 2048, re = new Float64Array(N), im = new Float64Array(N);
  let sum = 0, frames = 0;
  for (const c of channels) for (let from = 0; from + N <= c.length; from += N) {
    for (let i = 0; i < N; i++) { re[i] = c[from + i]! * (0.5 - 0.5 * Math.cos(2 * Math.PI * i / N)); im[i] = 0; }
    for (let i = 1, j = 0; i < N; i++) { let bit = N >> 1; for (; j & bit; bit >>= 1) j ^= bit; j ^= bit; if (i < j) [re[i], re[j]] = [re[j]!, re[i]!]; }
    for (let len = 2; len <= N; len <<= 1) for (let i = 0; i < N; i += len) for (let k = 0; k < len / 2; k++) {
      const w = -2 * Math.PI * k / len, wr = Math.cos(w), wi = Math.sin(w), p = i + k, q = p + len / 2;
      const xr = re[q]! * wr - im[q]! * wi, xi = re[q]! * wi + im[q]! * wr;
      re[q] = re[p]! - xr; im[q] = im[p]! - xi; re[p] += xr; im[p] += xi;
    }
    for (let b = Math.ceil(low * N / rate); b < high * N / rate; b++) sum += (re[b]! ** 2 + im[b]! ** 2) * 2 / (N * N * 0.375);
    frames++;
  }
  return 10 * Math.log10(sum / Math.max(1, frames / channels.length) + 1e-20);
}
const peak = (channels: Float32Array[]) => 20 * Math.log10(channels.reduce((m, c) => c.reduce((n, v) => Math.max(n, Math.abs(v)), m), 1e-9));
const mean = (list: number[]) => list.reduce((a, b) => a + b, 0) / list.length;
const f = (n: number) => n.toFixed(1).padStart(6);

const failed: string[] = [];
try {
  // ---- each line on its own: the pages share the work, in real time
  const jobs = 8, share = Array.from({ length: jobs }, (_, i) => lines.filter((_, n) => n % jobs === i));
  const alone = (await Promise.all(share.map(async (list) => {
    const page = await browser.newPage(), r = await record(page, list, 'voice', 'nothing');
    await page.close();
    return r.takes.map((t) => { const c = cut(r, t); return { ...t, lufs: loudness(c, r.rate), chest: band(c, r.rate, 80, 250), presence: band(c, r.rate, 2000, 5000), peak: peak(c) }; });
  }))).flat();
  console.log(`out of the game, each line alone (${lines.length} recordings)\n            LUFS   (min    max)   80-250 Hz   2-5 kHz   peak`);
  const table = Object.fromEntries(WHO.map((who) => {
    const mine = alone.filter((t) => t.who === who), loud = mine.map((t) => t.lufs), row = { lufs: mean(loud), chest: mean(mine.map((t) => t.chest)), presence: mean(mine.map((t) => t.presence)), peak: Math.max(...mine.map((t) => t.peak)) };
    console.log(`  ${who.padEnd(8)}${f(row.lufs)} ${f(Math.min(...loud))} ${f(Math.max(...loud))}      ${f(row.chest)}    ${f(row.presence)}   ${f(row.peak)}`);
    return [who, row];
  })) as Record<Who, { lufs: number; presence: number; peak: number }>;
  const quiet = alone.filter((t) => t.who === 'player').sort((a, b) => a.lufs - b.lufs).slice(0, 3);
  console.log(`  his quietest: ${quiet.map((t) => `${t.lufs.toFixed(1)} "${t.text.slice(0, 32)}"`).join(' · ')}`);
  if (table.player.lufs < table.spark.lufs - LIMITS.quieter) failed.push(`the Engineer is ${(table.spark.lufs - table.player.lufs).toFixed(1)} LU quieter than SPARK`);
  if (table.player.presence < table.spark.presence - LIMITS.duller) failed.push(`the Engineer has ${(table.spark.presence - table.player.presence).toFixed(1)} dB less in 2-5 kHz than SPARK`);
  for (const who of WHO) if (table[who].peak > LIMITS.ceiling) failed.push(`${who} reaches the ceiling (${table[who].peak.toFixed(1)} dBFS)`);

  // ---- in a fight: the voice and what is left of everything else while it speaks, recorded apart
  if (!opt.lines) {
    const list = WHO.flatMap((who) => IN_FIGHT[who].map((text) => clip(who, text)));
    const [voice, bed, mix] = await Promise.all((['voice', 'bed', 'mix'] as const).map(async (pass) => record(await browser.newPage(), list, pass, 'fight')));
    console.log(`in a fight      voice    bed   over it   over it 1-5 kHz`);
    for (const who of WHO) {
      const over = voice!.takes.flatMap((t, i) => {
        if (t.who !== who) return [];
        const v = cut(voice!, t), b = cut(bed!, bed!.takes[i]!);
        return [{ v: loudness(v, voice!.rate), b: loudness(b, bed!.rate), clear: band(v, voice!.rate, 1000, 5000) - band(b, bed!.rate, 1000, 5000) }];
      });
      const v = mean(over.map((o) => o.v)), b = mean(over.map((o) => o.b)), clear = mean(over.map((o) => o.clear));
      console.log(`  ${who.padEnd(8)}    ${f(v)} ${f(b)}    ${f(v - b)}   ${f(clear)}`);
      if (who === 'player' && clear < LIMITS.overBed) failed.push(`in a fight the Engineer is only ${clear.toFixed(1)} dB over the rest at 1-5 kHz`);
    }
    const top = peak([mix!.left, mix!.right]);
    console.log(`  the whole mix peaks at ${top.toFixed(1)} dBFS`);
    if (top > LIMITS.ceiling) failed.push(`the mix clips (${top.toFixed(1)} dBFS)`);
    if (opt.save) {
      const dir = join(ROOT, 'sound-previews/voice-mix');
      if (!existsSync(dir)) mkdirSync(dir, { recursive: true });
      const keep = (name: string, r: Recording, from: number, to: number) => {
        const a = Math.max(0, Math.round((from - 0.5) * r.rate)), b = Math.round((to + 0.5) * r.rate), both = new Float32Array((b - a) * 2);
        for (let i = a; i < b; i++) { both[(i - a) * 2] = r.left[i] ?? 0; both[(i - a) * 2 + 1] = r.right[i] ?? 0; }
        const file = join(dir, `${name}-${opt.save}.mp3`);
        execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'f32le', '-ar', String(r.rate), '-ac', '2', '-i', '-', '-b:a', '192k', file], { input: Buffer.from(both.buffer) });
        console.log(`  ${file}`);
      };
      const his = mix!.takes.filter((t) => t.who === 'player');
      keep('fight', mix!, his[0]!.from, his.at(-1)!.to);
      const talk = await record(await browser.newPage(), TALK.map(([who, text]) => clip(who, text)), 'mix', 'hum');
      keep('quiet-talk', talk, talk.takes[0]!.from, talk.takes.at(-1)!.to);
    }
  }
} finally {
  await browser.close();
  await server.close();
}
for (const line of failed) console.log(`FAIL ${line}`);
if (!failed.length) console.log('ok');
process.exit(failed.length ? 1 : 0);
