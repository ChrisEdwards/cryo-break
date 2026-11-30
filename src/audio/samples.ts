// Recorded sound effects (ElevenLabs Sound Effects, made by scripts/sfx.ts, listed in public/sfx/manifest.json).
// Each one-shot has several takes; the engine plays a random one, never the same take twice running, so repeated
// sounds don't machine-gun. Loops (emitters, station room tone) replace their synth versions. Anything without a
// recording keeps its synth recipe, and if the files are missing the whole game simply sounds as it did before.

interface Manifest { oneShots: Record<string, { files: string[]; gain: number }>; loops: Record<string, { file: string; gain: number }> }
export interface Take { buf: AudioBuffer; offset: number }

const BASE = (import.meta.env?.BASE_URL ?? '/') + 'sfx/';

export class SampleBank {
  private shots = new Map<string, { takes: Take[]; gain: number; last: number }>();
  private loops = new Map<string, { buf: AudioBuffer; gain: number }>();
  private loopWaiters: ((name: string) => void)[] = [];

  /** fetch + decode everything (one-shots first: they're small and needed immediately) */
  async load(ctx: BaseAudioContext): Promise<void> {
    let m: Manifest;
    try { const r = await fetch(BASE + 'manifest.json'); if (!r.ok) return; m = (await r.json()) as Manifest; } catch { return; }
    const get = async (f: string) => { try { const r = await fetch(BASE + f); return r.ok ? await ctx.decodeAudioData(await r.arrayBuffer()) : null; } catch { return null; } };
    await Promise.all(Object.entries(m.oneShots).map(async ([name, e]) => {
      const takes = (await Promise.all(e.files.map(get))).filter((b): b is AudioBuffer => !!b).map((buf) => ({ buf, offset: onset(buf) }));
      if (takes.length) this.shots.set(name, { takes, gain: e.gain, last: -1 });
    }));
    await Promise.all(Object.entries(m.loops).map(async ([name, e]) => {
      const buf = await get(e.file);
      if (buf) { this.loops.set(name, { buf, gain: e.gain }); for (const w of this.loopWaiters) w(name); }
    }));
  }

  has(name: string) { return this.shots.has(name); }
  /** a random take, never the one played last time */
  take(name: string): (Take & { gain: number }) | null {
    const s = this.shots.get(name);
    if (!s) return null;
    let i = Math.floor(Math.random() * s.takes.length);
    if (s.takes.length > 1 && i === s.last) i = (i + 1 + Math.floor(Math.random() * (s.takes.length - 1))) % s.takes.length;
    s.last = i;
    return { ...s.takes[i], gain: s.gain };
  }
  loop(name: string) { return this.loops.get(name) ?? null; }
  /** called with each loop's name as it finishes decoding */
  onLoop(fn: (name: string) => void) { this.loopWaiters.push(fn); for (const n of this.loops.keys()) fn(n); }
}

/** where the sound actually starts: skips MP3 encoder padding and any residual silence (so shots never lag the click) */
function onset(b: AudioBuffer): number {
  const d = b.getChannelData(0), n = Math.min(d.length, Math.floor(b.sampleRate * 0.25));
  let peak = 0; for (let i = 0; i < d.length; i += 4) peak = Math.max(peak, Math.abs(d[i]));
  const th = Math.max(0.003, peak * 0.02);
  for (let i = 0; i < n; i++) if (Math.abs(d[i]) > th) return Math.max(0, i - 32) / b.sampleRate;
  return 0;
}

export const samples = new SampleBank();
