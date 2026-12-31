// How sound reaches your ears through a level: straight, past an edge, through the wall, or round by a doorway. A sound
// behind a wall that is only muffled in place points at the robot through the steel; it should come from the door instead
// (Rainbow Six Siege's idea). Nobody places anything by hand: the listener throws a fan of rays, a few a frame, and the
// open points along them, the corners that worked before and its own last footsteps are the ways a sound may take.
// The same fan says how big the place is (for the reverb) and where its walls are (for the echo of your shots).
// Knows nothing of the game: it asks a SoundWorld for rays (src/game/sound-world.ts).
import { T } from '../tuning';
import type { Vec3 } from './types';

export interface SoundHit { dist: number; /** whose surface it is */ id: number; glass: boolean }
export interface SoundWorld {
  /** the first thing along `dir` (unit) that would stop a sound, leaving out the ids in `skip`. The hit may be reused by the next call. */
  ray(from: Vec3, dir: Vec3, max: number, skip: readonly number[]): SoundHit | null;
}
export interface Heard {
  /** where it seems to come from, as far off as the way it took */
  pos: Vec3; dist: number; gain: number; cutoff: number;
  /** 1 in plain view, 0 only through the wall */
  open: number;
}

export const CLEAR = 20000;
const S = T.sound, AROUND = 24, STEPS = [1.2, 2.8, 5, 8.5, 14, 22], CORNERS = 16, TRAIL = 24, STRIDE = 0.6;
const v = (x = 0, y = 0, z = 0): Vec3 => ({ x, y, z });
const set = (a: Vec3, b: Vec3) => { a.x = b.x; a.y = b.y; a.z = b.z; return a; };
const gap = (a: Vec3, b: Vec3) => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
const along = (a: Vec3, d: Vec3, t: number) => v(a.x + d.x * t, a.y + d.y * t, a.z + d.z * t);
const mix = (a: Vec3, b: Vec3, k: number) => v(a.x + (b.x - a.x) * k, a.y + (b.y - a.y) * k, a.z + (b.z - a.z) * k);
const dot = (a: Vec3, b: Vec3) => a.x * b.x + a.y * b.y + a.z * b.z;
const gainOf = (db: number) => 10 ** (-db / 20);
const NONE: readonly number[] = [];

interface Way { dir: Vec3; len: number; turn: number }
interface Slot { dist: number; nodes: Vec3[] }

export class Space {
  /** metres to the walls on average, and the share of directions that end nearby */
  size = 10; closed = 1;
  /** rays cast, for the checks */
  rays = 0;
  readonly at = v(1e9);
  private fan: Vec3[] = [];
  private slots: Slot[];
  private trail: Vec3[] = [];
  private corners: Vec3[] = [];
  private turn = 0;
  private sweep = 0.5;
  private own: number[] = [];
  private toward = v();

  constructor(private world: SoundWorld) {
    const ring = (n: number, tilt: number, off = 0) => {
      for (let i = 0; i < n; i++) { const a = (i + off) / n * Math.PI * 2, c = Math.cos(tilt); this.fan.push(v(Math.cos(a) * c, Math.sin(tilt), Math.sin(a) * c)); }
    };
    ring(AROUND, 0); ring(8, 0.8, 0.5); ring(4, 1.2, 0.2); ring(6, -0.85, 0.3); this.fan.push(v(0, 1, 0));
    this.slots = this.fan.map(() => ({ dist: S.reach, nodes: [] }));
  }

  /** a few rays of the fan each frame, or all of them after a jump */
  update(ear: Vec3, dt: number) {
    const jumped = gap(this.at, ear) > 4;
    if (jumped) this.trail.length = this.corners.length = 0;
    const last = this.trail[this.trail.length - 1];
    if (!last || gap(last, ear) > STRIDE) { this.trail.push(set(v(), ear)); if (this.trail.length > TRAIL) this.trail.shift(); }
    set(this.at, ear);
    const n = this.fan.length, now = jumped ? n : Math.min(n, Math.max(1, Math.ceil(n * dt / S.refresh)));
    for (let k = 0; k < now; k++) {
      this.turn = (this.turn + 1) % n;
      if (this.turn === 0) this.sweep = (this.sweep + 0.382) % 1;
      this.cast(this.turn);
    }
    let near = 0, sum = 0;
    for (const s of this.slots) { sum += s.dist; if (s.dist < 14) near++; }
    this.closed = near / n; this.size = sum / n;
  }

  private cast(i: number) {
    const s = this.slots[i]!, d = this.fan[i]!;
    // the level ring turns a little each time round, so a doorway that falls between two rays is found on the next
    if (i < AROUND) { const a = (i + this.sweep - 0.5) / AROUND * Math.PI * 2; d.x = Math.cos(a); d.z = Math.sin(a); }
    s.dist = this.ray(this.at, d, S.reach, NONE)?.dist ?? S.reach;
    s.nodes.length = 0;
    for (const t of STEPS) { if (t > s.dist - 0.35) break; s.nodes.push(along(this.at, d, t)); }
    if (s.dist > 1.6 && s.dist < S.reach) s.nodes.push(along(this.at, d, s.dist - 0.4)); // often just inside the next door
  }

  private ray(from: Vec3, dir: Vec3, max: number, skip: readonly number[]) { this.rays++; return this.world.ray(from, dir, max, skip); }
  /** nothing between a and b, give or take the last `slack` metres */
  private sees(a: Vec3, b: Vec3, slack = 0.08) {
    const L = gap(a, b);
    if (L < 0.05) return true;
    const h = this.ray(a, v((b.x - a.x) / L, (b.y - a.y) / L, (b.z - a.z) / L), L, this.own);
    return !h || h.dist > L - slack;
  }

  /** how a sound at `src` reaches the ear */
  route(src: Vec3, out: Heard = { pos: v(), dist: 0, gain: 1, cutoff: CLEAR, open: 1 }): Heard {
    const L = this.at, direct = gap(L, src), own = this.own;
    set(out.pos, src); out.dist = direct; out.gain = 1; out.cutoff = CLEAR; out.open = 1; own.length = 0;
    if (direct < 0.6 || !Number.isFinite(direct)) return out;
    const e = this.toward; e.x = (src.x - L.x) / direct; e.y = (src.y - L.y) / direct; e.z = (src.z - L.z) / direct;
    const home = v(-e.x, -e.y, -e.z);
    let front = this.ray(L, e, direct, own); if (!front) return out;
    let near = front.dist, glass = front.glass, back = this.ray(src, home, direct, own);
    // a lamp in its housing, a compressor in its pod: a thing's own case doesn't muffle it
    for (let i = 0; i < 4 && back && (back.dist < 0.02 || (back.dist < 0.4 && near + back.dist > direct - 0.03)); i++) {
      own.push(back.id);
      front = this.ray(L, e, direct, own); if (!front) return out;
      near = front.dist; glass = front.glass; back = this.ray(src, home, direct, own);
    }
    const S0 = src;
    // a head higher or a shoulder to the side may already see it: an edge, not a wall
    for (const [side, up] of [[0, 0.8], [0.7, 0.25], [-0.7, 0.25]] as const) {
      const p = v(src.x - e.z * side, src.y + up, src.z + e.x * side);
      if (this.sees(S0, p) && this.sees(L, p)) { out.gain = S.edge; out.cutoff = S.edgeHz; out.open = 0.8; return out; }
    }
    // straight through, by how much stands between the two nearest faces
    const span = Math.max(0, direct - near - (back?.dist ?? 0)), pane = glass && span < 0.6;
    const through = gainOf(pane ? S.glass : Math.min(S.most, S.wall + S.perMetre * span)), lowpass = pane ? S.glassHz : S.wallHz;
    // the ways round, shortest first: up to three that leave in different directions, each pulled taut against its corner
    const most = Math.min(direct + 40, direct * 3 + 14), list: { l: number; p: Vec3; check: boolean }[] = [], ways: Way[] = [];
    const offer = (p: Vec3, check: boolean, credit = 0) => { const l = gap(p, L) + gap(p, S0); if (l < most) list.push({ l: l - credit + (dot(p, e) - dot(L, e) < near ? 100 : 0), p, check }); }; // points this side of the wall seldom see past it: last
    for (const s of this.slots) for (const p of s.nodes) offer(p, false);
    for (const p of this.trail) if (gap(p, L) > 0.1) offer(p, true);
    for (const p of this.corners) offer(p, true, 0.5);
    list.sort((a, b) => a.l - b.l);
    let tries = 0;
    for (const { p, check } of list) {
      if (ways.length === 3 || tries > 60) break;
      const d = gap(p, L) || 1, dir = v((p.x - L.x) / d, (p.y - L.y) / d, (p.z - L.z) / d);
      if (ways.some((w) => dot(w.dir, dir) > 0.8)) continue;
      tries++;
      if (!this.sees(p, S0, 0.3) || (check && !this.sees(L, p))) continue;
      ways.push(this.taut(p, S0, direct));
    }
    // They blend by the fourth power of loudness: the ear follows the strongest, and one way takes over from another as you
    // walk instead of the sound leaping across.
    let sum = 0, dist = 0, cut = 0, bent = 0, amp = 0;
    const sway = v(), add = (dir: Vec3, k: number) => { sway.x += dir.x * k; sway.y += dir.y * k; sway.z += dir.z * k; };
    for (const w of ways) {
      const g = gainOf(S.bend + S.turn * w.turn), k = (g / w.len) ** 4;
      sum += k; dist += w.len * k; cut += Math.log(CLEAR * Math.exp(-w.turn * S.dull) + 350) * k; bent += w.turn * k; amp = Math.max(amp, g / w.len); add(w.dir, k);
    }
    const thru = through / direct, k = thru ** 4, share = sum / (sum + k);
    sum += k; dist += direct * k; cut += Math.log(lowpass) * k; add(e, k);
    out.dist = dist / sum; out.cutoff = Math.exp(cut / sum); out.open = ways.length ? 0.6 * share * (1 - bent / sum) : 0;
    out.gain = Math.min(1, Math.hypot(amp, thru) * out.dist);
    const n = Math.hypot(sway.x, sway.y, sway.z);
    set(out.pos, n > 1e-30 ? along(L, sway, out.dist / n) : src);
    return out;
  }

  /** slide an open point toward the straight line for as long as both ends still see it: it stops at the corner itself */
  private taut(p: Vec3, src: Vec3, direct: number): Way {
    const L = this.at, e = this.toward, k0 = (p.x - L.x) * e.x + (p.y - L.y) * e.y + (p.z - L.z) * e.z, on = along(L, e, Math.max(0.3, Math.min(direct - 0.3, k0)));
    let q = p, lo = 0, hi = 1;
    for (let i = 0; i < 4; i++) { const k = (lo + hi) / 2, m = mix(p, on, k); if (this.sees(L, m) && this.sees(m, src)) { lo = k; q = m; } else hi = k; }
    const a = gap(L, q) || 1, b = gap(q, src) || 1, dir = v((q.x - L.x) / a, (q.y - L.y) / a, (q.z - L.z) / a);
    const on2 = v((src.x - q.x) / b, (src.y - q.y) / b, (src.z - q.z) / b);
    const seen = this.corners.findIndex((c) => gap(c, q) < 0.4); if (seen >= 0) this.corners.splice(seen, 1);
    this.corners.push(set(v(), q)); if (this.corners.length > CORNERS) this.corners.shift();
    return { dir, len: a + b, turn: Math.acos(Math.max(-1, Math.min(1, dot(dir, on2)))) / Math.PI };
  }

  /** the nearest wall on each side of somebody facing `forward`: what answers a gunshot */
  walls(forward: Vec3): { side: -1 | 1; dist: number; pan: number }[] {
    const f = Math.hypot(forward.x, forward.z) || 1, rx = -forward.z / f, rz = forward.x / f, out: { side: -1 | 1; dist: number; pan: number }[] = [];
    for (const side of [-1, 1] as const) {
      let best: { side: -1 | 1; dist: number; pan: number } | null = null;
      for (let i = 0; i < AROUND; i++) {
        const pan = this.fan[i]!.x * rx + this.fan[i]!.z * rz, dist = this.slots[i]!.dist;
        if (pan * side > 0.35 && dist < S.reach && (!best || dist < best.dist)) best = { side, dist, pan };
      }
      if (best) out.push(best);
    }
    return out;
  }
}
