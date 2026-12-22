// How each living plant of the garden grows. A recipe grows one specimen at its natural size, rooted at the origin;
// plantings scale and turn it. Hanging kinds are rooted at the edge they spill over, which faces local +X.
import * as THREE from 'three';
import { aim, GOLDEN, Grower, TAU, UP, vec, type Tint } from './grower';
import type { Layer } from './sheet';

export interface Kind {
  grow(g: Grower): void;
  /** Natural height, or the drop of a hanging kind (m). */
  height: number;
  hangs?: boolean;
  /** Different specimens grown of it. */
  variants?: number;
  /** Most triangles at each detail level, nearest first. The nearest level draws everything the recipe grew. */
  budget: [near: number, mid: number, far: number, farthest: number];
  /** How far the whole plant leans in a full gust, as a share of its height. */
  lean?: number;
  /** Stands close to its neighbours: how dark it is at the root. */
  crowd?: number;
  /** How far leaves are lit as part of the plant's mass, not as separate leaves. */
  mass?: number;
  /** Casts shadows. Ground cover doesn't. */
  casts?: boolean;
}

const FLESH: Tint = [1, 1, 1];
const DOWN = vec(0, -1, 0);
const scaled = (t: Tint, k: number): Tint => [t[0] * k, t[1] * k, t[2] * k];
const jitter = (g: Grower, k: number) => vec(g.r(-k, k), g.r(-k, k), g.r(-k, k));

/** A rosette: leaves from one crown, outermost first, each younger ring more upright. */
function rosette(g: Grower, o: { n: number; layers: Layer[]; length: [number, number]; wide: number; pitch: [number, number]; droop: [number, number]; ruffle: number; cup: number; rise: number; rows: number; tint?: () => Tint }) {
  for (let i = 0; i < o.n; i++) {
    const k = i / (o.n - 1), turn = i * GOLDEN + g.r(-0.2, 0.2), pitch = THREE.MathUtils.lerp(o.pitch[0], o.pitch[1], k ** 1.2) + g.r(-0.1, 0.1);
    const length = THREE.MathUtils.lerp(o.length[1], o.length[0], k ** 1.4) * g.r(0.88, 1.12), dir = aim(turn, pitch);
    const at = vec(Math.cos(turn) * 0.022 * (1 - k * 0.6), 0.008 + k * o.rise, Math.sin(turn) * 0.022 * (1 - k * 0.6));
    const tint = o.tint?.() ?? g.shade(0.09, k * 0.05);
    g.leaf({ layer: g.pick(o.layers), at, dir, length, wide: o.wide * g.r(0.9, 1.12), droop: THREE.MathUtils.lerp(o.droop[0], o.droop[1], k), fold: 0.1 + k * 0.22,
      cup: o.cup * (0.6 + k), ruffle: o.ruffle * (1.1 - k * 0.4), sway: 0.004, flutter: 0.004, rows: o.rows, tint: scaled(tint, 1 + k * 0.16), keep: i % 3 === 0 });
  }
}

/** Upright stalks with large leaves on top: chard, kale, taro. */
function stalked(g: Grower, o: { n: number; layers: Layer[]; spread: [number, number]; stalk: [number, number]; radius: number; blade: [number, number]; wide: number; bend: number; droop: [number, number]; ruffle: number; rows: number; stem: Tint[]; tuck: number; sway: number; tint?: number }) {
  const colour = g.pick(o.stem);
  for (let i = 0; i < o.n; i++) {
    const k = i / o.n, turn = i * GOLDEN + g.r(-0.25, 0.25), pitch = Math.PI / 2 - THREE.MathUtils.lerp(o.spread[1], o.spread[0], k) + g.r(-0.09, 0.09);
    const size = g.r(0.85, 1.12) * (1 - k * 0.22), length = THREE.MathUtils.lerp(o.stalk[0], o.stalk[1], g.random()) * (0.72 + k * 0.4) * size;
    const base = vec(Math.cos(turn) * 0.03, 0, Math.sin(turn) * 0.03), out = aim(turn, 0);
    const { end, dir } = g.stalk(base, aim(turn, pitch), length, o.radius * size, o.radius * 0.62 * size, out.clone().multiplyScalar(o.bend), 3, { tint: scaled(colour, g.r(0.88, 1.1)), swayTo: o.sway });
    const blade = THREE.MathUtils.lerp(o.blade[0], o.blade[1], g.random()) * size;
    // Tucked leaves hang from the stalk's head; the others carry on from it.
    const set = dir.clone().multiplyScalar(1 - o.tuck).addScaledVector(out, o.tuck).addScaledVector(UP, -o.tuck * 0.5);
    g.leaf({ layer: g.pick(o.layers), at: end, dir: set, face: UP.clone().multiplyScalar(0.8).addScaledVector(out, o.tuck ? 0.5 : -0.4), length: blade, wide: o.wide * g.r(0.9, 1.1),
      droop: g.r(...o.droop), fold: 0.16, cup: 0.12, ruffle: o.ruffle, sway: o.sway, flutter: 0.012, rows: o.rows, tint: g.shade(0.1, o.tint ?? 0), keep: true });
  }
}

/** Branching herb: paired leaves up each stem, largest in the middle, a tight tip. */
function herb(g: Grower, o: { stems: number; reach: number; height: number; layers: Layer[]; pairs: number; leaf: number; wide: number; pitch: number; droop: number; tint?: number }) {
  for (let i = 0; i < o.stems; i++) {
    const turn = i * GOLDEN + g.r(-0.3, 0.3), out = Math.sqrt((i + 0.3) / o.stems), h = o.height * g.r(0.78, 1.08) * (1 - out * 0.26);
    const foot = vec(Math.cos(turn) * out * 0.05, 0, Math.sin(turn) * out * 0.05), top = vec(Math.cos(turn) * out * o.reach, h, Math.sin(turn) * out * o.reach);
    const knee = foot.clone().lerp(top, 0.45).add(vec(Math.cos(turn) * o.reach * out * 0.12, h * 0.05, Math.sin(turn) * o.reach * out * 0.12));
    const line = [foot, knee, top], sway = 0.02 + h * 0.03;
    g.tube(line, 0.0042, 0.0018, { swayTo: sway });
    for (let j = 0; j < o.pairs; j++) {
      const k = (j + 0.8) / (o.pairs - 0.2), at = k < 0.45 ? foot.clone().lerp(knee, k / 0.45) : knee.clone().lerp(top, (k - 0.45) / 0.55);
      const size = o.leaf * (0.55 + 0.6 * Math.sin(k * 2.5)) * g.r(0.85, 1.15) * (j === o.pairs - 1 ? 0.55 : 1), cross = turn + j * Math.PI / 2;
      for (const side of [0, Math.PI]) {
        g.leaf({ layer: g.pick(o.layers), at, dir: aim(cross + side + g.r(-0.25, 0.25), o.pitch + k * 0.5 + g.r(-0.15, 0.15)), length: size, wide: o.wide, droop: o.droop * g.r(0.7, 1.3), cup: 0.16, fold: 0.14,
          sway: sway * k, flutter: 0.004, rows: 3, tint: g.shade(0.1, (o.tint ?? 0) + k * 0.05) });
      }
    }
  }
}

/** A stem on a string, straight up, carrying a leaf at each node. */
function trellis(g: Grower, height: number, nodes: number, radius: number, at: (p: THREE.Vector3, turn: number, k: number, i: number, sway: number) => void) {
  const points: THREE.Vector3[] = [], twist = g.r(0, TAU);
  for (let i = 0; i <= nodes; i++) points.push(vec(Math.cos(i * 1.3 + twist) * 0.022, height * i / nodes, Math.sin(i * 1.3 + twist) * 0.022));
  g.tube(points, radius, radius * 0.4, { swayTo: 0.02 });
  for (let i = 0; i <= nodes; i++) at(points[i]!, twist + i * GOLDEN, i / nodes, i, 0.02 + 0.03 * i / nodes);
}

function tendril(g: Grower, at: THREE.Vector3, dir: THREE.Vector3, size: number, sway: number) {
  const points = [at.clone()], side = vec().crossVectors(dir, UP).normalize(), turns = g.r(1.4, 2.4), n = 9;
  for (let i = 1; i <= n; i++) {
    const k = i / n, a = k * turns * TAU, r = size * 0.16 * k * (1.25 - k);
    points.push(at.clone().addScaledVector(dir, size * k * (1 - k * 0.25)).addScaledVector(side, Math.sin(a) * r).addScaledVector(UP, (Math.cos(a) - 1) * r - k * k * size * 0.3));
  }
  g.tube(points, 0.0015, 0.0006, { near: true, sway, tint: [1.1, 1.12, 0.8] });
}

/** Three leaflets on a stalk: bean leaves. */
function trefoil(g: Grower, at: THREE.Vector3, turn: number, pitch: number, stalk: number, size: number, sway: number, tint: Tint) {
  const { end, dir } = g.stalk(at, aim(turn, pitch), stalk, 0.0035, 0.002, vec(0, -0.4, 0), 2, { swayTo: sway });
  const flat = vec(dir.x, 0, dir.z).normalize();
  for (const side of [0, 1.35, -1.35]) {
    const out = flat.clone().applyAxisAngle(UP, side + g.r(-0.15, 0.15)), s = size * (side ? 0.88 : 1) * g.r(0.92, 1.1);
    g.leaf({ layer: g.pick(['bean', 'beanB']), at: side ? end : end.clone().addScaledVector(flat, size * 0.14), dir: out.addScaledVector(UP, g.r(-0.55, -0.05)), length: s, droop: g.r(0.35, 0.8), fold: 0.12, cup: 0.12,
      sway, flutter: 0.014, rows: 4, tint: scaled(tint, g.r(0.93, 1.07)), keep: !side });
  }
}

const RED: Tint = [1.05, 0.045, 0.015], ORANGE: Tint = [1.2, 0.36, 0.04], GREENFRUIT: Tint = [0.42, 0.56, 0.13];
function truss(g: Grower, at: THREE.Vector3, turn: number, n: number, size: number, sway: number, ripe: number) {
  const out = aim(turn, 0.1), points = [at.clone(), at.clone().addScaledVector(out, 0.06), at.clone().addScaledVector(out, 0.1).add(vec(0, -0.04 - n * size * 0.55, 0))];
  g.tube(points, 0.0038, 0.0022, { sway });
  for (let i = 0; i < n; i++) {
    const k = (i + 0.7) / n, p = points[1]!.clone().lerp(points[2]!, k).add(vec(Math.cos(i * GOLDEN + turn) * size * 1.15, -size * g.r(0.2, 0.9), Math.sin(i * GOLDEN + turn) * size * 1.15));
    const t = ripe - k * 0.5 + g.r(-0.15, 0.15), tint = t > 0.55 ? RED : t > 0.3 ? ORANGE : GREENFRUIT;
    g.fruit(p, vec(g.r(-0.3, 0.3), -1, g.r(-0.3, 0.3)), size * g.r(0.85, 1.1), 0.92, scaled(tint, g.r(0.88, 1.08)), { sway, ribs: 0.02 });
    for (let j = 0; j < 5; j++) g.leaf({ layer: 'blade', at: p.clone().add(vec(0, size * 0.85, 0)), dir: aim(j * TAU / 5, -0.1), length: size * 1.05, wide: 4, droop: -0.4, rows: 1, near: true, sway });
  }
}

/** Fig and citrus: a short trunk that forks into scaffold limbs, each carrying twigs of leaves round a dome. */
function tree(g: Grower, o: { trunk: number; radius: number; spread: number; dome: number; limbs: number; twigs: number; citrus: boolean }) {
  const bark: Layer = o.citrus ? 'barkCitrus' : 'barkFig';
  const lean = aim(g.r(0, TAU), 0).multiplyScalar(g.r(0.06, 0.16)), fork = vec(lean.x * o.trunk, o.trunk, lean.z * o.trunk);
  const trunkLine = [vec(0, -0.05, 0), vec(g.r(-0.06, 0.06), o.trunk * 0.32, g.r(-0.06, 0.06)), vec(lean.x * o.trunk * 0.55 + g.r(-0.07, 0.07), o.trunk * 0.68, lean.z * o.trunk * 0.55 + g.r(-0.07, 0.07)), fork];
  g.tube(trunkLine, o.radius, o.radius * 0.78, { layer: bark, flare: 0.75, swayTo: 0.004, tint: g.shade(0.05) });
  // Surface roots grip the bed.
  for (let i = 0; i < 6; i++) {
    const turn = i * TAU / 6 + g.r(-0.3, 0.3), run = o.radius * g.r(3, 5);
    g.tube([vec(Math.cos(turn) * o.radius * 0.7, o.radius * 0.7, Math.sin(turn) * o.radius * 0.7), vec(Math.cos(turn) * run * 0.5, o.radius * 0.24, Math.sin(turn) * run * 0.5), vec(Math.cos(turn + 0.2) * run, -o.radius * 0.3, Math.sin(turn + 0.2) * run)],
      o.radius * 0.42, o.radius * 0.12, { layer: bark });
  }
  const crown = fork.clone().add(vec(0, o.dome * 0.42, 0));
  g.mass(crown, o.spread);
  const ends: { at: THREE.Vector3; dir: THREE.Vector3; sway: number }[] = [];
  for (let i = 0; i < o.limbs; i++) {
    const k = (i + 0.5) / o.limbs, turn = i * GOLDEN + g.r(-0.2, 0.2), high = k ** 0.75;
    // Limbs reach the inside of a flattened dome: low ones out and level, later ones up through the middle.
    const out = o.spread * 0.7 * Math.cos(high * 1.35) * g.r(0.86, 1.1), up = o.dome * (0.08 + 0.72 * Math.sin(high * 1.45)) * g.r(0.9, 1.1);
    const target = fork.clone().add(vec(Math.cos(turn) * out, up, Math.sin(turn) * out));
    const start = trunkLine[2]!.clone().lerp(fork, 0.55 + 0.45 * k), mid = start.clone().lerp(target, 0.48).add(vec(Math.cos(turn) * out * 0.06, up * 0.1 - 0.04 * out, Math.sin(turn) * out * 0.06)).add(jitter(g, 0.09));
    const bend = start.clone().lerp(mid, 0.5).add(jitter(g, 0.05)).add(vec(0, 0.04, 0));
    const r = o.radius * (0.55 - k * 0.2), sway = 0.02 + 0.02 * out;
    g.tube([start, bend, mid, target], r, r * 0.34, { layer: bark, sway: 0.004, swayTo: sway, tint: g.shade(0.06) });
    for (let j = 0; j < o.twigs; j++) {
      const t = 0.3 + 0.7 * (j + 0.6) / o.twigs, from = t < 0.6 ? bend.clone().lerp(mid, t / 0.6) : mid.clone().lerp(target, (t - 0.6) / 0.4);
      const around = turn + (j % 2 ? 1 : -1) * g.r(0.35, 1.5) * (1.15 - t * 0.55), run = o.spread * g.r(0.2, 0.34) * (1.1 - 0.3 * t), dir = aim(around, g.r(0.05, 0.75) + high * 0.35);
      const tip = from.clone().addScaledVector(dir, run), elbow = from.clone().lerp(tip, 0.5).add(vec(0, -run * 0.06, 0)).add(jitter(g, run * 0.07));
      g.tube([from, elbow, tip], r * 0.3, 0.006, { layer: bark, sway, swayTo: sway * 1.7 });
      ends.push({ at: from.clone().lerp(tip, 0.4), dir, sway: sway * 1.3 }, { at: elbow.clone().lerp(tip, 0.55), dir, sway: sway * 1.5 }, { at: tip, dir, sway: sway * 1.7 });
    }
    ends.push({ at: target, dir: target.clone().sub(mid).normalize(), sway });
  }
  for (const [i, { at, dir, sway }] of ends.entries()) {
    if (i % 3 === 0) g.mass(at, o.spread * 0.3);
    const outward = at.clone().sub(crown).normalize(), light = 0.05 * outward.y;
    const n = o.citrus ? 6 : 5, own = vec(g.r(-0.4, 0.4), 0, g.r(-0.4, 0.4)), base = g.r(0, TAU);
    for (let j = 0; j < n; j++) {
      const turn = base + j * GOLDEN, lift = o.citrus ? g.r(-0.35, 0.95) : g.r(-0.75, 0.8);
      const d = aim(turn, lift).addScaledVector(dir, 0.75).addScaledVector(outward, 0.35).normalize(), face = UP.clone().addScaledVector(outward, 0.55).add(own).add(jitter(g, 0.35));
      if (o.citrus) {
        const length = g.r(0.3, 0.44);
        g.leaf({ layer: 'citrusSprig', at: at.clone().addScaledVector(d, 0.02), dir: d, face, length, wide: 1.1, droop: g.r(0.15, 0.7), fold: 0.2, cup: 0.12, sway, flutter: 0.02, rows: 3, tint: g.shade(0.13, light) });
        if (j % 2 === 0) for (let m = 0; m < 3; m++) {
          const s = g.r(0.09, 0.13);
          g.leaf({ layer: g.pick(['citrus', 'citrusB']), at: at.clone().addScaledVector(d, length * g.r(0.3, 0.95)), dir: aim(turn + g.r(-1.4, 1.4), g.r(-0.2, 1.1)), face, length: s, wide: 0.9, droop: 0.35, fold: 0.22, sway, rows: 3, near: true, tint: g.shade(0.14, light) });
        }
      } else {
        const { end, dir: set } = g.stalk(at.clone().addScaledVector(dir, (j - n / 2) * 0.022), d, g.r(0.08, 0.15), 0.004, 0.0026, vec(0, 0.15, 0), 2, { sway, near: true });
        const length = g.r(0.24, 0.45);
        g.leaf({ layer: g.pick(['fig', 'fig', 'figB']), at: end, dir: set.addScaledVector(UP, -0.15), face, length, droop: g.r(0.3, 1.2), fold: 0.18, cup: 0.12, sway, flutter: 0.024, rows: 4, tint: g.shade(0.13, light) });
      }
    }
    if (o.citrus ? i % 5 < 3 : i % 3 === 1) {
      // Weighed down under the twig, or caught on the outside of the crown.
      const p = at.clone().addScaledVector(dir, 0.06).addScaledVector(outward, i % 2 ? 0.17 : 0).add(vec(g.r(-0.06, 0.06), i % 2 ? -0.02 : -g.r(0.08, 0.14), g.r(-0.06, 0.06)));
      g.tube([at, p.clone().add(vec(0, 0.04, 0))], 0.004, 0.003, { sway, near: true });
      if (o.citrus) g.fruit(p, DOWN, g.r(0.056, 0.07), 1.1, scaled(g.random() < 0.85 ? [1.25, 0.56, 0.03] : [0.95, 0.8, 0.1], g.r(0.9, 1.08)), { sway });
      else g.fruit(p, DOWN, g.r(0.034, 0.042), 1.35, scaled(g.random() < 0.72 ? [0.42, 0.12, 0.3] : [0.45, 0.55, 0.2], g.r(0.9, 1.1)), { sway });
    }
  }
}

interface VineHabit { strands: number; step: number; at(g: Grower, p: THREE.Vector3, side: number, k: number, i: number, sway: number, along: THREE.Vector3): void }
/** Strands that lie over an edge for a hand's breadth, then hang. Each finds its own way down and thins to a new tip. */
function hanging(g: Grower, drop: number, { strands, step, at }: VineHabit) {
  for (let s = 0; s < strands; s++) {
    const len = drop * (s ? g.r(0.55, 0.98) : 1), z0 = (s / Math.max(1, strands - 1) - 0.5) * 0.34 + g.r(-0.05, 0.05), n = Math.max(4, Math.round(len / step));
    const wave = g.r(0, TAU), points: THREE.Vector3[] = [vec(-0.2, 0.02, z0 * 0.6), vec(-0.05, 0.055, z0 * 0.9), vec(0.075, 0.015, z0)];
    for (let i = 1; i <= n; i++) {
      const k = i / n;
      points.push(vec(0.105 + Math.sin(k * 5 + wave) * 0.035 + g.r(-0.012, 0.012), -len * k, z0 + Math.sin(k * 3.7 + wave * 1.7) * 0.075 * k + g.r(-0.015, 0.015)));
    }
    // Past the end it curls up toward the light.
    const last = points.at(-1)!;
    points.push(last.clone().add(vec(0.035, -0.02, 0.01)), last.clone().add(vec(0.07, 0.015, 0.02)));
    g.tube(points, 0.0072, 0.0016, { swayTo: 0.05, tint: g.shade(0.1) });
    for (let i = 0; i < points.length; i++) {
      const k = i / (points.length - 1), along = points[Math.min(points.length - 1, i + 1)]!.clone().sub(points[Math.max(0, i - 1)]!).normalize();
      at(g, points[i]!, i % 2 ? 1 : -1, k, i + s, 0.012 + 0.05 * k, along);
    }
  }
}
/** Which way a hanging leaf looks: out from the edge, turned to its own side. */
const outward = (g: Grower, side: number, spread = 1.1) => Math.PI / 2 * side * g.r(0.08, spread) * 0.8;

/** A leaf on a hanging stem: its stalk lifts it clear, then the blade hangs, face to the light, overlapping the one below. */
const vineLeaf = (g: Grower, layers: Layer[], p: THREE.Vector3, turn: number, k: number, sway: number, size: number, stalk: number, more: { cup?: number; ruffle?: number; rows?: number; keep?: boolean } = {}) => {
  const s = size * 1.22 * (1 - k ** 1.6 * 0.58) * g.r(0.8, 1.18), out = aim(turn, 0);
  const { end } = g.stalk(p, aim(turn + g.r(-0.3, 0.3), 0.55), stalk * (1 - k * 0.5) * g.r(0.6, 1.25), 0.0028, 0.0018, vec(0, -0.6, 0), 2, { sway });
  const across = vec(-out.z, 0, out.x).multiplyScalar(g.r(-0.75, 0.75));
  g.leaf({ layer: g.pick(layers), at: end, dir: vec(0, -1, 0).addScaledVector(out, g.r(0.15, 0.7)).add(across), face: out.clone().add(vec(0, g.r(0.35, 0.9), 0)), length: s, droop: g.r(0.0, 0.5), fold: 0.12, cup: 0.12, sway, flutter: 0.016, rows: 4, tint: g.shade(0.13, k * 0.1), ...more });
};

const CUCUMBER: Tint = [0.32, 0.66, 0.12];
const PINK: Tint = [1.6, 0.08, 0.95], YELLOW: Tint = [1.75, 0.92, 0.15], PALE: Tint = [1.1, 1.12, 0.92];

export const KINDS = {
  // ---- low cover
  moss: { height: 0.07, crowd: 0.2, budget: [900, 260, 90, 40], casts: false, grow(g) {
    for (let i = 0; i < 26; i++) {
      const a = i * GOLDEN, d = 0.42 * Math.sqrt((i + 0.2) / 26), s = g.r(0.13, 0.22) * (1.1 - d);
      // Overlapping cushions: each is a cupped tuft lying on the last.
      g.leaf({ layer: 'moss', at: vec(Math.cos(a) * d - s * 0.45, 0.012 + g.r(0, 0.018), Math.sin(a) * d), dir: vec(1, 0.32, 0).applyAxisAngle(UP, g.r(-0.3, 0.3)), length: s, droop: 0.62, fold: 0, cup: -0.24, sway: 0, flutter: 0, rows: 3, tint: g.shade(0.16) });
    }
    for (let i = 0; i < 34; i++) {
      const a = g.r(0, TAU), d = 0.42 * Math.sqrt(g.random()), s = g.r(0.03, 0.055);
      g.leaf({ layer: 'moss', at: vec(Math.cos(a) * d, 0.02, Math.sin(a) * d), dir: aim(g.r(0, TAU), 1.1), length: s, droop: 0.2, sway: 0, flutter: 0, rows: 1, near: true, tint: g.shade(0.2, 0.06) });
    }
  } },
  clover: { height: 0.13, crowd: 0.35, budget: [2000, 520, 150, 60], casts: false, grow(g) {
    for (let i = 0; i < 80; i++) {
      const a = i * GOLDEN, d = 0.48 * Math.sqrt((i + 0.4) / 80), h = g.r(0.05, 0.13) * (1.1 - d * 0.6), p = vec(Math.cos(a) * d, h, Math.sin(a) * d), s = g.r(0.1, 0.16);
      g.leaf({ layer: 'clover', at: p.clone().setY(0), dir: aim(a + g.r(-0.6, 0.6), g.r(0.55, 1.25)), face: UP.clone().add(jitter(g, 0.35)), length: s, droop: g.r(0.3, 0.9), cup: 0.05, fold: 0, sway: 0.008, flutter: 0.004, rows: 2, tint: g.shade(0.16) });
      if (i % 11 === 4) for (let j = 0; j < 3; j++) g.bloom(p.clone().add(vec(0, 0.03 + j * 0.006, 0)), vec(g.r(-0.7, 0.7), 1, g.r(-0.7, 0.7)), 0.026, 'blossom', { near: j > 0 });
    }
  } },
  thyme: { height: 0.1, crowd: 0.2, budget: [1100, 320, 110, 44], casts: false, grow(g) {
    for (let i = 0; i < 22; i++) {
      const a = i * GOLDEN, d = 0.42 * Math.sqrt((i + 0.2) / 22), s = g.r(0.17, 0.27) * (1.1 - d);
      g.leaf({ layer: 'thyme', at: vec(Math.cos(a) * d - s * 0.45, 0.02 + g.r(0, 0.03), Math.sin(a) * d), dir: vec(1, 0.3, 0).applyAxisAngle(UP, g.r(0, TAU)), length: s, droop: 0.6, fold: 0, cup: -0.2, sway: 0.004, flutter: 0, rows: 3, tint: g.shade(0.14) });
    }
    for (let i = 0; i < 26; i++) {
      const a = g.r(0, TAU), d = 0.44 * Math.sqrt(g.random()), at = vec(Math.cos(a) * d, 0.02, Math.sin(a) * d), s = g.r(0.035, 0.06);
      g.leaf({ layer: 'mint', at, dir: aim(g.r(0, TAU), 1.15), length: s, droop: 0.3, sway: 0.006, flutter: 0.002, rows: 1, near: true, tint: g.shade(0.16, 0.02) });
      if (i % 3 === 0) g.bloom(at.clone().add(vec(0, s, 0)), vec(g.r(-0.4, 0.4), 1, g.r(-0.4, 0.4)), 0.013, 'blossom', { near: true, tint: [0.72, 0.5, 1] });
    }
  } },
  // ---- salads and herbs
  lettuce: { height: 0.27, crowd: 0.45, budget: [2400, 420, 110, 44], casts: false, grow(g) {
    rosette(g, { n: 24, layers: ['lettuce', 'lettuce', 'lettuceB'], length: [0.13, 0.27], wide: 1, pitch: [0.2, 1.35], droop: [0.85, -0.5], ruffle: 0.085, cup: 0.2, rise: 0.05, rows: 6 });
  } },
  redleaf: { height: 0.25, crowd: 0.45, budget: [2400, 420, 110, 44], casts: false, grow(g) {
    rosette(g, { n: 23, layers: ['lettuceB', 'lettuce'], length: [0.12, 0.26], wide: 1, pitch: [0.16, 1.3], droop: [0.95, -0.4], ruffle: 0.11, cup: 0.18, rise: 0.05, rows: 6, tint: () => { const k = g.r(0.55, 1); return [1.05 * k + 0.12, 0.5 * k + 0.05, 0.72 * k]; } });
  } },
  romaine: { height: 0.38, crowd: 0.45, budget: [2200, 420, 110, 44], casts: false, grow(g) {
    rosette(g, { n: 19, layers: ['lettuceB'], length: [0.22, 0.38], wide: 0.66, pitch: [0.75, 1.42], droop: [0.55, -0.35], ruffle: 0.045, cup: 0.24, rise: 0.05, rows: 6 });
  } },
  chard: { height: 0.62, crowd: 0.5, budget: [2200, 480, 130, 50], casts: false, grow(g) {
    const pink = g.random() < 0.5;
    stalked(g, { n: 13, layers: [pink ? 'chard' : 'chardB'], spread: [0.12, 0.85], stalk: [0.2, 0.32], radius: 0.0095, blade: [0.28, 0.42], wide: 1, bend: 0.3, droop: [0.5, 1.15], ruffle: 0.06, rows: 7, stem: [pink ? PINK : YELLOW], tuck: 0, sway: 0.02 });
  } },
  kale: { height: 0.6, crowd: 0.5, budget: [2600, 520, 140, 52], casts: false, grow(g) {
    stalked(g, { n: 17, layers: ['kale'], spread: [0.1, 1.05], stalk: [0.16, 0.26], radius: 0.008, blade: [0.26, 0.36], wide: 1, bend: 0.35, droop: [0.6, 1.3], ruffle: 0.12, rows: 7, stem: [PALE], tuck: 0, sway: 0.018 });
  } },
  basil: { height: 0.46, crowd: 0.55, budget: [2600, 520, 140, 52], casts: false, grow(g) { herb(g, { stems: 13, reach: 0.2, height: 0.46, layers: ['basil', 'basilB'], pairs: 6, leaf: 0.095, wide: 1.05, pitch: 0.12, droop: 0.75, tint: 0.03 }); } },
  mint: { height: 0.42, crowd: 0.55, budget: [2200, 460, 130, 50], casts: false, grow(g) {
    for (let i = 0; i < 46; i++) {
      const turn = i * GOLDEN, out = Math.sqrt((i + 0.3) / 46), h = g.r(0.13, 0.28) * (1.15 - out * 0.4), at = vec(Math.cos(turn) * out * 0.17, h * g.r(0.1, 0.9), Math.sin(turn) * out * 0.17), length = g.r(0.13, 0.2);
      g.leaf({ layer: 'mint', at, dir: aim(turn + g.r(-0.5, 0.5), g.r(0.5, 1.35) - out * 0.35), length, droop: g.r(0.2, 0.6), fold: 0.1, cup: 0.14, sway: 0.03 * at.y / 0.3, flutter: 0.006, rows: 3, tint: g.shade(0.12) });
      if (i % 2) g.tube([vec(at.x * 0.7, 0, at.z * 0.7), at], 0.0025, 0.0018, { swayTo: 0.02, near: true });
    }
  } },
  parsley: { height: 0.36, crowd: 0.55, budget: [2200, 460, 130, 50], casts: false, grow(g) {
    for (let i = 0; i < 38; i++) {
      const turn = i * GOLDEN + g.r(-0.2, 0.2), out = Math.sqrt((i + 0.3) / 38), length = g.r(0.13, 0.19);
      const { end, dir } = g.stalk(vec(Math.cos(turn) * 0.02, 0, Math.sin(turn) * 0.02), aim(turn, 1.45 - out * 0.75), g.r(0.12, 0.23) * (1.05 - out * 0.2), 0.0024, 0.0014, aim(turn, 0).multiplyScalar(0.4), 2, { swayTo: 0.025 });
      g.leaf({ layer: 'parsley', at: end, dir, face: UP.clone().addScaledVector(aim(turn, 0), -0.3), length, droop: g.r(0.5, 1.1), fold: 0.08, cup: 0.12, sway: 0.025, flutter: 0.008, rows: 3, tint: g.shade(0.12, 0.02) });
    }
  } },
  lavender: { height: 0.62, crowd: 0.45, lean: 0.09, budget: [2400, 560, 170, 60], casts: false, grow(g) {
    // A grey-green cushion of fine leaves under a haze of purple spikes.
    for (let i = 0; i < 60; i++) {
      const a = i * GOLDEN, d = 0.17 * Math.sqrt((i + 0.4) / 60);
      g.leaf({ layer: 'blade', at: vec(Math.cos(a) * d, g.r(0, 0.05), Math.sin(a) * d), dir: aim(a + g.r(-0.4, 0.4), g.r(0.75, 1.35)), length: g.r(0.18, 0.3), wide: 0.75, droop: 0.5, fold: 0.2, sway: 0.015, flutter: 0.006, rows: 2, tint: g.shade(0.12, 0.14) });
    }
    for (let i = 0; i < 26; i++) {
      const a = i * GOLDEN, d = 0.15 * Math.sqrt((i + 0.4) / 26), { end, dir } = g.stalk(vec(Math.cos(a) * d, 0.02, Math.sin(a) * d), aim(a, g.r(1.05, 1.45)), g.r(0.4, 0.62), 0.0022, 0.0015, vec(0, 0.1, 0), 3, { swayTo: 0.05 });
      for (let j = 0; j < 7; j++) g.leaf({ layer: 'petal', at: end.clone().addScaledVector(dir, -0.012 * j), dir: aim(a + j * 2.1, 0.9).addScaledVector(dir, 0.6), length: 0.034 * (1.1 - j * 0.06), wide: 0.8, droop: 0.2, sway: 0.05, rows: 1, near: j > 0, keep: !j, tint: scaled([0.27, 0.26, 0.95], g.r(0.8, 1.2)) });
      g.leaf({ layer: 'petal', at: end.clone().addScaledVector(dir, -0.09), dir, length: 0.13, wide: 0.42, droop: 0.1, sway: 0.05, rows: 1, keep: true, tint: scaled([0.27, 0.26, 0.95], g.r(0.8, 1.2)) });
    }
  } },
  marigold: { height: 0.4, crowd: 0.5, budget: [2600, 560, 170, 60], casts: false, grow(g) {
    // Sown among the vegetables to keep pests off them.
    herb(g, { stems: 9, reach: 0.17, height: 0.32, layers: ['parsley'], pairs: 4, leaf: 0.12, wide: 0.9, pitch: 0.45, droop: 0.4 });
    for (let i = 0; i < 9; i++) {
      const a = i * GOLDEN + 0.4, d = 0.2 * Math.sqrt((i + 0.4) / 9), top = vec(Math.cos(a) * d, g.r(0.33, 0.43), Math.sin(a) * d), tint = scaled(i % 3 ? [0.85, 0.36, 0.0] : [0.88, 0.52, 0.01], g.r(0.88, 1.1)), face = vec(g.r(-0.4, 0.4), 1, g.r(-0.4, 0.4));
      g.tube([vec(top.x * 0.5, 0.12, top.z * 0.5), top], 0.0032, 0.0028, { swayTo: 0.02 });
      g.flower(top, face, 0.042, 9, 'petal', tint, { open: 1.15, rings: 3, near: true });
      g.bloom(top.clone().add(vec(0, 0.012, 0)), face, 0.085, 'blossom', { tint });
    }
  } },
  seedlings: { height: 0.11, crowd: 0.3, budget: [900, 260, 80, 36], casts: false, grow(g) {
    // One plug tray's worth: a tidy 5 × 4 of new plants.
    for (let i = 0; i < 20; i++) {
      const at = vec((i % 5 - 2) * 0.075 + g.r(-0.008, 0.008), 0, (Math.floor(i / 5) - 1.5) * 0.075 + g.r(-0.008, 0.008)), h = g.r(0.035, 0.07), top = at.clone().add(vec(g.r(-0.008, 0.008), h, g.r(-0.008, 0.008))), turn = g.r(0, TAU);
      g.tube([at, top], 0.0016, 0.0013, { tint: PALE });
      for (let j = 0; j < 4; j++) g.leaf({ layer: 'basil', at: top, dir: aim(turn + j * TAU / 4, j % 2 ? 0.75 : 0.3), length: j % 2 ? 0.034 : 0.046, droop: 0.4, rows: 2, sway: 0.004, flutter: 0.002, tint: g.shade(0.1, 0.06) });
    }
  } },
  // ---- grain
  wheat: { height: 1, crowd: 0.55, lean: 0.11, budget: [2400, 560, 170, 60], grow(g) {
    for (let i = 0; i < 22; i++) {
      const a = i * GOLDEN, d = 0.2 * Math.sqrt((i + 0.3) / 22), foot = vec(Math.cos(a) * d, 0, Math.sin(a) * d), h = g.r(0.74, 0.9), out = aim(a, 0).multiplyScalar(g.r(0.05, 0.14));
      const neck = foot.clone().add(out).add(vec(0, h, 0)), knee = foot.clone().lerp(neck, 0.5).addScaledVector(out, -0.15);
      g.tube([foot, knee, neck], 0.0026, 0.0016, { swayTo: 0.045, tint: [1.4, 1.22, 0.4] });
      const ear = out.clone().normalize().multiplyScalar(0.45).add(UP).normalize();
      for (const cross of [0, Math.PI / 2]) g.leaf({ layer: 'ear', at: neck.clone().addScaledVector(ear, -0.01), dir: ear, face: aim(a + cross, 0), length: g.r(0.15, 0.19), wide: 0.8, droop: 0.25, fold: 0, cup: 0.02, sway: 0.05, flutter: 0.003, rows: 2, tint: scaled([1.3, 1.1, 0.5], g.r(0.92, 1.1)), keep: !cross });
      for (const k of [0.22, 0.48, 0.7]) g.leaf({ layer: 'blade', at: foot.clone().lerp(neck, k), dir: aim(a + k * 9, 1.05), length: g.r(0.24, 0.36), droop: g.r(0.9, 1.9), sway: 0.03, flutter: 0.02, rows: 4, tint: g.shade(0.14, 0.06) });
    }
  } },
  rice: { height: 0.8, crowd: 0.55, lean: 0.12, budget: [2200, 560, 170, 60], grow(g) {
    for (let i = 0; i < 40; i++) {
      const a = i * GOLDEN, d = 0.1 * Math.sqrt((i + 0.3) / 40), foot = vec(Math.cos(a) * d, 0, Math.sin(a) * d);
      g.leaf({ layer: 'blade', at: foot, dir: aim(a + g.r(-0.3, 0.3), g.r(1.1, 1.42)), length: g.r(0.5, 0.85), wide: 0.55, droop: g.r(0.4, 1.5), sway: 0.05, flutter: 0.02, rows: 5, tint: g.shade(0.14, 0.05) });
      if (i % 4 === 0) {
        const { end, dir } = g.stalk(foot, aim(a, 1.4), 0.66, 0.0024, 0.0014, aim(a, 0).multiplyScalar(0.6), 4, { swayTo: 0.05 });
        g.leaf({ layer: 'ear', at: end, dir, face: UP, length: 0.2, wide: 0.6, droop: 1.35, sway: 0.05, rows: 4, tint: [1.12, 1.04, 0.66], keep: true });
      }
    }
  } },
  // ---- ferns and broad leaves for the shade
  fern: { height: 0.72, crowd: 0.55, budget: [1500, 460, 130, 50], casts: false, grow(g) {
    for (let i = 0; i < 20; i++) {
      const k = i / 20, turn = i * GOLDEN + g.r(-0.2, 0.2), length = g.r(0.62, 0.95) * (1 - k * 0.3);
      g.leaf({ layer: g.pick(['fern', 'fernB', 'fernB']), at: vec(Math.cos(turn) * 0.03, 0.01, Math.sin(turn) * 0.03), dir: aim(turn, 0.75 + k * 0.62 + g.r(-0.1, 0.1)), length, wide: 0.52, droop: g.r(1.15, 1.75) - k * 0.4, fold: 0.1, cup: 0.05, ruffle: 0.01, sway: 0.04, flutter: 0.012, rows: 9, tint: g.shade(0.12), keep: i % 2 === 0 });
    }
    // Two new fronds still unrolling.
    for (let i = 0; i < 3; i++) {
      const turn = g.r(0, TAU), points = [vec()], n = 14;
      for (let j = 1; j <= n; j++) { const t = j / n, a = Math.max(0, t - 0.6) * 15, r = 0.032 * (1 - Math.max(0, t - 0.6) * 1.7); points.push(vec(0.05 * t + (a ? Math.sin(a) * r : 0), 0.27 * Math.min(t, 0.62) / 0.62 + (a ? (1 - Math.cos(a)) * r : 0), 0).applyAxisAngle(UP, turn)); }
      g.tube(points, 0.0045, 0.002, { near: true, tint: [1.05, 1.1, 0.7], swayTo: 0.02 });
    }
  } },
  taro: { height: 1.05, crowd: 0.5, lean: 0.03, budget: [1500, 420, 120, 50], grow(g) {
    stalked(g, { n: 12, layers: ['taro', 'taro', 'heart'], spread: [0.1, 0.72], stalk: [0.55, 0.88], radius: 0.013, blade: [0.36, 0.56], wide: 1, bend: 0.32, droop: [0.25, 0.7], ruffle: 0.028, rows: 6, stem: [FLESH, [0.95, 0.8, 0.8]], tuck: 0.8, sway: 0.045, tint: 0.02 });
  } },
  banana: { height: 2.9, crowd: 0.4, lean: 0.03, budget: [2600, 640, 200, 80], variants: 2, grow(g) {
    const top = vec(g.r(-0.07, 0.07), 1.25, g.r(-0.07, 0.07));
    g.tube([vec(), vec(g.r(-0.03, 0.03), 0.55, g.r(-0.03, 0.03)), top], 0.088, 0.052, { tint: [1.02, 0.96, 0.75], flare: 0.25, swayTo: 0.02 });
    for (let i = 0; i < 4; i++) g.leaf({ layer: 'banana', at: vec(Math.cos(i * 1.6) * 0.06, 0.05 + i * 0.12, Math.sin(i * 1.6) * 0.06), dir: aim(i * 1.6, 1.52), length: 1.05, wide: 0.4, droop: -0.05, fold: 0.42, cup: 0.4, rows: 3, tint: [0.98, 0.9, 0.62], sway: 0.01, flutter: 0, keep: true });
    for (let i = 0; i < 10; i++) {
      const k = i / 10, turn = i * GOLDEN + g.r(-0.2, 0.2), { end, dir } = g.stalk(top, aim(turn, 0.75 + k * 0.7), g.r(0.26, 0.4), 0.022, 0.014, aim(turn, 0).multiplyScalar(0.25), 2, { swayTo: 0.05 });
      const length = g.r(1.1, 1.6) * (1 - k * 0.25);
      g.leaf({ layer: 'banana', at: end, dir, length, wide: 0.66, droop: g.r(1.05, 1.7) - k * 0.7, fold: 0.2, cup: 0.04, ruffle: 0.035, sway: 0.09, flutter: 0.03, rows: 12, tint: g.shade(0.1, 0.03), keep: true });
    }
    g.leaf({ layer: 'banana', at: top, dir: aim(g.r(0, TAU), 1.5), length: 1.15, wide: 0.22, droop: 0.1, fold: 0.5, cup: 0.3, rows: 6, tint: [1.12, 1.12, 0.8], sway: 0.07 });
  } },
  squash: { height: 0.5, crowd: 0.5, budget: [2000, 480, 130, 50], casts: false, grow(g) {
    stalked(g, { n: 17, layers: ['cucumber'], spread: [0.15, 1.15], stalk: [0.2, 0.4], radius: 0.0065, blade: [0.2, 0.32], wide: 1, bend: 0.4, droop: [0.3, 0.8], ruffle: 0.03, rows: 5, stem: [PALE], tuck: 0.6, sway: 0.025 });
    for (let i = 0; i < 6; i++) {
      const turn = i * GOLDEN, { end, dir } = g.stalk(vec(), aim(turn, 1), g.r(0.3, 0.46), 0.004, 0.003, vec(0, 0.3, 0), 2);
      g.bloom(end, dir, 0.13, 'star');
    }
  } },
  // ---- climbers, straight up a string
  tomato: { height: 2.1, crowd: 0.35, lean: 0.012, budget: [3000, 740, 240, 90], grow(g) {
    trellis(g, 2.05, 17, 0.0085, (p, turn, k, i, sway) => {
      if (k > 0.1) {
        const length = g.r(0.34, 0.47) * (1.08 - k * 0.42), pitch = g.r(0, 0.4) + k * 0.4;
        for (const side of k > 0.92 ? [0] : [0, 2.2, 4.1]) {
          const s = length * (side ? 0.72 : 1);
          g.leaf({ layer: g.pick(['tomato', 'tomatoB']), at: p, dir: aim(turn + side, pitch), length: s, droop: g.r(0.7, 1.35), fold: 0.1, cup: 0.12, ruffle: 0.022, sway, flutter: 0.016, rows: 6, tint: g.shade(0.12, k * 0.05), keep: !side });
        }
      }
      if (i > 1 && i < 15 && i % 2 === 0) truss(g, p, turn + 1.6, 7, g.r(0.036, 0.045), sway, 1.45 - k);
      if (i > 12 && i < 15) for (let j = 0; j < 3; j++) g.bloom(p.clone().add(aim(turn + j, 0.1).multiplyScalar(0.09)), aim(turn + j, -0.5), 0.04, 'star');
    });
  } },
  pole: { height: 2.3, crowd: 0.35, lean: 0.012, budget: [3200, 760, 240, 90], grow(g) {
    trellis(g, 2.25, 19, 0.006, (p, turn, k, i, sway) => {
      const size = g.r(0.16, 0.22) * (1.08 - k * 0.36);
      for (const side of [0, 2.4]) trefoil(g, p, turn + side + g.r(-0.3, 0.3), 0.35, g.r(0.1, 0.18), size, sway, g.shade(0.12, k * 0.06));
      if (i % 3 === 1 && k > 0.2) for (let j = 0; j < 3; j++) g.stalk(p.clone().add(aim(turn + j * 0.7, 0).multiplyScalar(0.05)), aim(turn + j, -0.9), g.r(0.13, 0.19), 0.0052, 0.0022, vec(0, -0.6, 0), 3, { sway, tint: [0.98, 1.08, 0.6] });
      if (i % 3 === 2) for (let j = 0; j < 3; j++) g.bloom(p.clone().add(aim(turn - 1 + j * 0.3, 0.3 + j * 0.2).multiplyScalar(0.1)), aim(turn - 1, 0.3), 0.055, 'blossom', { sway });
      if (i % 4 === 0) tendril(g, p, aim(turn + 1.2, 0.3), 0.15, sway);
    });
  } },
  cucumber: { height: 2.1, crowd: 0.35, lean: 0.012, budget: [2600, 720, 230, 90], grow(g) {
    trellis(g, 2.05, 14, 0.0075, (p, turn, k, i, sway) => {
      for (const side of [0, 2.7]) {
        const size = g.r(0.22, 0.31) * (1.1 - k * 0.4), a = turn + side, { end, dir } = g.stalk(p, aim(a, 0.45), g.r(0.1, 0.17), 0.0042, 0.0028, vec(0, -0.2, 0), 2, { sway });
        g.leaf({ layer: 'cucumber', at: end, dir: dir.addScaledVector(UP, -0.5), face: UP.clone().addScaledVector(aim(a, 0), 0.7), length: size, droop: g.r(0.3, 0.8), fold: 0.08, cup: 0.14, ruffle: 0.03, sway, flutter: 0.016, rows: 5, tint: g.shade(0.12, k * 0.05), keep: !side });
      }
      if (i % 4 === 2) {
        const hang = p.clone().add(aim(turn + 1.3, 0).multiplyScalar(0.05));
        g.fruit(hang.add(vec(0, -0.12, 0)), DOWN, g.r(0.02, 0.026), 5, CUCUMBER, { sway, ribs: 0.05 });
      }
      if (i % 3 === 1) g.bloom(p.clone().add(aim(turn - 1.4, 0.2).multiplyScalar(0.07)), aim(turn - 1.4, 0.4), 0.085, 'star', { sway });
      if (i % 3 === 0) tendril(g, p, aim(turn + 2, 0.4), 0.2, sway);
    });
  } },
  // ---- trees
  fig: { height: 4.2, lean: 0.006, crowd: 0.1, mass: 0.55, budget: [60000, 17000, 5200, 1700], variants: 2, grow(g) { tree(g, { trunk: 1.85, radius: 0.13, spread: 2.35, dome: 2.0, limbs: 13, twigs: 5, citrus: false }); } },
  citrus: { height: 4, lean: 0.006, crowd: 0.1, mass: 0.6, budget: [60000, 17000, 5200, 1700], variants: 2, grow(g) { tree(g, { trunk: 1.5, radius: 0.105, spread: 1.95, dome: 2.5, limbs: 14, twigs: 6, citrus: true }); } },
  // ---- vines over an edge
  'bean-vine': { height: 2.4, hangs: true, crowd: 0, lean: 0.05, budget: [4200, 1050, 330, 112], grow(g) {
    hanging(g, 2.3, { strands: 2, step: 0.09, at(g, p, side, k, i, sway) {
      const turn = outward(g, side, 1.35);
      vineLeaf(g, ['bean', 'bean', 'beanB'], p, turn, k, sway, 0.185, 0.07, { keep: i % 3 === 0 });
      if (i % 4) vineLeaf(g, ['bean', 'beanB'], p, turn * -0.5, k, sway, 0.15, 0.05);
      if (i % 7 === 2 && k > 0.1) for (let j = 0; j < 3; j++) g.stalk(p.clone().add(vec(0.05, 0, side * 0.02 * j)), aim(outward(g, -side), -0.6), g.r(0.13, 0.19), 0.0062, 0.0026, vec(0, -0.9, 0), 3, { sway, tint: [1.0, 1.12, 0.62] });
      if (i % 9 === 4) for (let j = 0; j < 3; j++) g.bloom(p.clone().add(vec(0.13 + j * 0.01, -0.03 * j, side * (0.02 + j * 0.022))), aim(outward(g, side), 0.25), 0.062, 'blossom', { sway });
      if (i % 9 === 1) tendril(g, p, aim(outward(g, -side), 0.1), 0.16, sway);
    } });
  } },
  'pea-vine': { height: 1.7, hangs: true, crowd: 0, lean: 0.06, budget: [3800, 960, 300, 100], grow(g) {
    hanging(g, 1.6, { strands: 3, step: 0.075, at(g, p, side, k, i, sway) {
      vineLeaf(g, ['pea'], p, outward(g, side, 1.4), k, sway, 0.125, 0.045, { rows: 3, keep: i % 3 === 0 });
      if (i % 5 === 1) tendril(g, p, aim(outward(g, side), 0.2), 0.15, sway);
      if (i % 7 === 2) for (let j = 0; j < 2; j++) g.stalk(p.clone().add(vec(0.06, 0, side * 0.03 * j)), aim(outward(g, -side), -0.6), g.r(0.07, 0.095), 0.0085, 0.004, vec(0, -0.9, 0), 3, { sway, tint: [1.02, 1.16, 0.62] });
      if (i % 7 === 5) g.bloom(p.clone().add(vec(0.12, -0.02, side * 0.03)), aim(outward(g, side), 0.25), 0.07, 'blossom', { sway });
    } });
  } },
  'cucumber-vine': { height: 2.1, hangs: true, crowd: 0, lean: 0.05, budget: [3400, 940, 300, 100], grow(g) {
    hanging(g, 2, { strands: 2, step: 0.1, at(g, p, side, k, i, sway) {
      const turn = outward(g, side, 1.35);
      vineLeaf(g, ['cucumber'], p, turn, k, sway, 0.235, 0.09, { ruffle: 0.03, keep: i % 3 === 0 });
      if (i % 4) vineLeaf(g, ['cucumber'], p, -turn, k, sway, 0.18, 0.06);
      if (i % 6 === 1) tendril(g, p, aim(outward(g, -side), 0.15), 0.18, sway);
      if (i % 6 === 3 && k < 0.85) g.fruit(p.clone().add(vec(0.17, -0.12, side * 0.05)), vec(0.1, -1, 0), g.r(0.021, 0.028), 5, CUCUMBER, { sway, ribs: 0.05 });
      if (i % 5 === 0) g.bloom(p.clone().add(vec(0.15, -0.01, side * 0.04)), aim(outward(g, side), 0.3), 0.085, 'star', { sway });
    } });
  } },
  'heart-vine': { height: 2.6, hangs: true, crowd: 0, lean: 0.05, budget: [3400, 940, 300, 100], grow(g) {
    hanging(g, 2.5, { strands: 2, step: 0.105, at(g, p, side, k, i, sway) {
      const turn = outward(g, side, 1.35);
      vineLeaf(g, ['heart'], p, turn, k, sway, 0.175, 0.08, { keep: i % 3 === 0 });
      if (i % 4) vineLeaf(g, ['heart', 'bean'], p, -turn, k, sway, 0.14, 0.05);
    } });
  } },
  'tomato-vine': { height: 1.6, hangs: true, crowd: 0, lean: 0.05, budget: [3800, 960, 310, 108], grow(g) {
    hanging(g, 1.5, { strands: 2, step: 0.09, at(g, p, side, k, i, sway) {
      const turn = outward(g, side, 1.4);
      vineLeaf(g, ['tomato', 'tomatoB'], p, turn, k, sway, 0.25, 0.02, { rows: 5, ruffle: 0.02, keep: i % 3 === 0 });
      if (i % 4) vineLeaf(g, ['tomatoB'], p, -turn, k, sway, 0.19, 0.02);
      if (i % 5 === 3 && k > 0.08) truss(g, p, outward(g, -side) * 0.5, 9, g.r(0.02, 0.026), sway, g.r(0.75, 1.5));
      if (i % 6 === 0) for (let j = 0; j < 2; j++) g.bloom(p.clone().add(vec(0.12, 0.01 * j, side * 0.03 + j * 0.02)), aim(turn, -0.1), 0.036, 'star', { sway });
    } });
  } },
  // ---- the pond
  reed: { height: 1.7, crowd: 0.45, lean: 0.07, budget: [1300, 460, 130, 50], grow(g) {
    for (let i = 0; i < 36; i++) {
      const a = i * GOLDEN, d = 0.24 * Math.sqrt((i + 0.3) / 36), foot = vec(Math.cos(a) * d, -0.05, Math.sin(a) * d), length = g.r(0.95, 1.75);
      g.leaf({ layer: 'blade', at: foot, dir: aim(a + g.r(-0.5, 0.5), g.r(1.25, 1.52)), length, wide: g.r(0.35, 0.5), droop: g.random() < 0.3 ? g.r(0.9, 1.6) : g.r(0.1, 0.5), fold: 0.25, sway: 0.07, flutter: 0.02, rows: 7, tint: g.shade(0.16, 0.02), keep: i % 3 === 0 });
    }
    for (let i = 0; i < 4; i++) {
      const a = g.r(0, TAU), h = g.r(1.25, 1.6), top = vec(Math.cos(a) * 0.16, h, Math.sin(a) * 0.16);
      g.tube([vec(Math.cos(a) * 0.08, -0.05, Math.sin(a) * 0.08), top, top.clone().add(vec(0, 0.32, 0))], 0.0055, 0.002, { swayTo: 0.06 });
      g.tube([top, top.clone().add(vec(0, 0.01, 0)), top.clone().add(vec(0, 0.16, 0)), top.clone().add(vec(0, 0.17, 0))], 0.0145, 0.0135, { layer: 'skin', tint: [0.36, 0.2, 0.09], sway: 0.06 });
    }
  } },
  papyrus: { height: 1.5, crowd: 0.4, lean: 0.07, budget: [2600, 640, 170, 60], grow(g) {
    for (let i = 0; i < 9; i++) {
      const a = i * GOLDEN, { end, dir } = g.stalk(vec(Math.cos(a) * 0.05, -0.05, Math.sin(a) * 0.05), aim(a, g.r(1.15, 1.45)), g.r(0.9, 1.5), 0.008, 0.005, aim(a, 0).multiplyScalar(0.2), 4, { swayTo: 0.07 });
      for (let j = 0; j < 22; j++) g.leaf({ layer: 'blade', at: end, dir: aim(j * GOLDEN, g.r(-0.1, 1.2)).addScaledVector(dir, 0.35), length: g.r(0.2, 0.32), wide: 0.6, droop: g.r(0.4, 1.2), sway: 0.07, flutter: 0.02, rows: 3, tint: g.shade(0.12, 0.05) });
    }
  } },
  lotus: { height: 0.75, crowd: 0.25, lean: 0.03, budget: [1700, 480, 140, 56], grow(g) {
    for (let i = 0; i < 9; i++) {
      const a = i * GOLDEN + g.r(-0.3, 0.3), d = 0.62 * Math.sqrt((i + 0.4) / 9), h = i % 3 === 2 ? 0.012 : g.r(0.22, 0.6), size = g.r(0.34, 0.52), c = vec(Math.cos(a) * d, h, Math.sin(a) * d);
      if (h > 0.05) g.tube([vec(c.x * 0.75, -0.4, c.z * 0.75), c.clone().multiplyScalar(0.94).setY(h * 0.6), c], 0.0075, 0.0055, { swayTo: 0.03 });
      const turn = g.r(0, TAU), tilt = vec(g.r(-0.22, 0.22), 1, g.r(-0.22, 0.22)).normalize(), dir = vec(Math.cos(turn), 0, Math.sin(turn)).projectOnPlane(tilt);
      // A round pad drawn from one rim to the other, dished where its stalk meets it.
      g.leaf({ layer: 'lotus', at: c.clone().addScaledVector(dir.normalize(), -size / 2), dir: dir.clone().addScaledVector(tilt, h > 0.05 ? -0.24 : 0), face: tilt, length: size, droop: h > 0.05 ? -0.62 : 0, fold: 0, cup: h > 0.05 ? 0.2 : 0, ruffle: h > 0.05 ? 0.018 : 0, sway: h > 0.05 ? 0.03 : 0.004, flutter: 0.004, rows: 6, tint: g.shade(0.08), keep: true });
    }
    const a = g.r(0, TAU), top = vec(Math.cos(a) * 0.3, g.r(0.6, 0.72), Math.sin(a) * 0.3);
    g.tube([vec(top.x * 0.7, -0.4, top.z * 0.7), top], 0.006, 0.005, { swayTo: 0.03 });
    g.flower(top, vec(g.r(-0.25, 0.25), 1, g.r(-0.25, 0.25)), 0.105, 8, 'petal', FLESH, { open: 1.05, rings: 3, keep: true, near: false, rows: 3, sway: 0.03 });
    g.fruit(top.clone().add(vec(0, 0.022, 0)), UP, 0.022, 0.8, [1.2, 0.95, 0.25], { sway: 0.03 });
  } },
  lily: { height: 0.12, crowd: 0, lean: 0, budget: [700, 260, 90, 40], casts: false, grow(g) {
    for (let i = 0; i < 9; i++) {
      const a = i * GOLDEN + g.r(-0.3, 0.3), d = 0.58 * Math.sqrt((i + 0.35) / 9), size = g.r(0.18, 0.34), turn = g.r(0, TAU), dir = aim(turn, 0);
      g.leaf({ layer: 'lilypad', at: vec(Math.cos(a) * d, 0.006 + i * 0.0025, Math.sin(a) * d).addScaledVector(dir, -size / 2), dir, length: size, droop: 0, fold: 0, cup: 0.015, sway: 0.006, flutter: 0, rows: 3, tint: g.shade(0.1), keep: true });
    }
    g.flower(vec(0.1, 0.03, 0.06), UP, 0.07, 8, 'petal', [1.3, 1.6, 1.4], { open: 1, rings: 2, near: false, keep: true });
    g.fruit(vec(0.1, 0.045, 0.06), UP, 0.013, 0.8, [1.3, 0.85, 0.12]);
  } },
  cress: { height: 0.12, crowd: 0.2, budget: [1700, 460, 140, 54], casts: false, grow(g) {
    // Watercress: a floating raft of small round leaves with trailing white roots under it.
    for (let i = 0; i < 90; i++) {
      const a = i * GOLDEN, d = 0.42 * Math.sqrt((i + 0.4) / 90), s = g.r(0.05, 0.09), h = g.r(0.01, 0.09) * (1.15 - d * 1.6);
      g.leaf({ layer: 'pea', at: vec(Math.cos(a) * d, Math.max(0.005, h), Math.sin(a) * d), dir: aim(g.r(0, TAU), 0.25), length: s, droop: 0.3, sway: 0.004, flutter: 0.002, rows: 2, tint: scaled(g.shade(0.14), 0.95) });
    }
  } },
  // ---- bare roots, hanging from an edge or into water
  roots: { height: 0.7, hangs: true, crowd: 0, lean: 0.02, budget: [1300, 420, 120, 40], casts: false, grow(g) {
    for (let i = 0; i < 26; i++) {
      const z = g.r(-0.3, 0.3), len = g.r(0.15, 0.68), x = g.r(0.0, 0.07), points = [vec(-0.06, 0.02, z * 0.9), vec(x * 0.6, -0.03, z)];
      for (let j = 1; j <= 5; j++) points.push(vec(x + g.r(-0.018, 0.022), -0.03 - len * j / 5, z + g.r(-0.022, 0.022) * j));
      g.tube(points, g.r(0.0025, 0.0065), 0.0007, { swayTo: 0.012, tint: scaled([1.5, 1.32, 1.05], g.r(0.75, 1.1)), layer: 'stem', near: i % 3 === 2 });
    }
  } },
} satisfies Record<string, Kind>;

export type LivingKind = keyof typeof KINDS;
export const LIVING_KINDS = Object.keys(KINDS) as LivingKind[];
export const kindOf = (name: LivingKind): Kind => KINDS[name];
