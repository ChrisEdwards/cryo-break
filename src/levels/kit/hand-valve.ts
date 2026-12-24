// The way out's two hand valves (picture PH5): a red wheel 73 cm across on a waist-high gate valve, with a pointer that
// swings from OPEN to SHUT as you turn it. The wheel is hand gear, so the hold, the clanks and the hands are the game's.
// Everything stands behind the wheel, toward the mount's -z; the wheel faces +z.
import * as THREE from 'three';
import type { LevelBuilder, V3 } from '../../game/level';
import type { HandGearDef } from '../../game/hand-gear';
import { RING } from '../../render/materials/ring';
import { T } from '../../tuning';
import { fringe, puddle } from './ice';
import { Part, useRing, type Paint } from './paint';
import { hexBolt } from './panels';
import { flange, hose, pipe } from './pipes';
import { box, plate, rod, tube, turn, type G, type V2 } from './shape';

export interface HandValve extends Pick<HandGearDef, 'pos' | 'yaw' | 'label' | 'signal' | 'interaction' | 'strokeSound'> {
  /** Height of the floor it is bolted to. The wheel is meant to stand 1.2 to 1.4 m over it. */
  floor: number;
  /** What the work does to it: a supply is shut, a drain is opened. */
  turns: 'shut' | 'open';
  /** Where the pipe goes from the flanges at either side: down through the deck, back to `BACK`, or nowhere (yours to join). */
  ends?: 'down' | 'back' | 'open';
  frost?: number;
}
/** The pipe: its radius, its height over the floor, how far behind the wheel it runs, and where its flanges end. */
export const HAND_VALVE = { r: 0.2, height: 0.72, behind: 0.46, half: 0.58, elbow: 1.0 } as const;

const R = T.valve.rimRadius, TUBE = T.valve.tubeRadius, RIM_Z = 0.055;

/** Edge wear on part of a shape: 0..1 by position. */
function rub(g: G, f: (x: number, y: number, z: number) => number) {
  const p = g.getAttribute('position'), c = g.getAttribute('color') as THREE.BufferAttribute, a = c.array as Uint8Array;
  for (let i = 0; i < p.count; i++) a[i * 4 + 2] = Math.max(a[i * 4 + 2]!, Math.round(255 * Math.min(1, Math.max(0, f(p.getX(i), p.getY(i), p.getZ(i))))));
  return g;
}

/** The wheel alone, turning about z: five spokes with a clear run at ten and two, where the hands land. For `HandGearArt.turning`. */
export function valveWheel(frost: number): G {
  const p = new Part(), red: Paint = 'red', on = (a: number, r: number, z: number): V3 => [Math.sin(a) * r, Math.cos(a) * r, z];
  const ring = Array.from({ length: 73 }, (_, i) => on(i / 72 * Math.PI * 2, R, RIM_Z));
  // Cast knuckles all round, and eleven years of other people's gloves.
  const rim = tube(ring, (t) => TUBE * (1 + 0.05 * Math.max(0, Math.sin(t * Math.PI * 40)) ** 6), 16);
  p.add(red, rub(rim, (x, y) => { const a = Math.atan2(x, y); return Math.max(...[-2.7, -1.05, -0.2, 1.05, 2.05].map((k) => 0.86 - Math.abs(Math.atan2(Math.sin(a - k), Math.cos(a - k))) * 3.4)); }), { frost: frost * 0.4 });
  for (let i = 0; i < 5; i++) {
    const a = Math.PI + i / 5 * Math.PI * 2;
    p.add(red, tube([on(a, 0.05, 0.03), on(a, R * 0.3, 0.032), on(a, R * 0.62, 0.042), on(a, R * 0.86, RIM_Z - 0.002), on(a, R, RIM_Z)], (t) => 0.0235 - 0.007 * Math.sin(Math.min(1, t * 1.15) * Math.PI), 12), { frost: frost * 0.4 });
    // Fillets where the spoke runs into the rim, and the web on its back.
    p.add(red, plate([[-0.05, 0], [0.05, 0], [0.018, -0.055], [-0.018, -0.055]], 0.02, { back: true, c: 0.006 }).translate(0, R - 0.012, RIM_Z + 0.008).rotateZ(-a), { frost: frost * 0.4 });
  }
  const face = (s: V2[], seg = 30) => turn(s, seg).rotateX(Math.PI / 2);
  p.add(red, face([[0, -0.03], [0.074, -0.03], [0.084, -0.02], [0.084, 0.034], [0.074, 0.046], [0, 0.046]]), { frost: frost * 0.4 });
  p.add('stainless', face([[0.056, 0.046], [0.056, 0.058], [0.05, 0.064], [0.03, 0.07], [0, 0.072]]), {});
  for (let i = 0; i < 5; i++) { const a = i / 5 * Math.PI * 2 + 0.31; p.add('stainless', hexBolt(0.0095).translate(Math.sin(a) * 0.068, Math.cos(a) * 0.068, 0.046), {}); }
  return p.bake();
}

/** Red hand, pivoting at its fat end and pointing up. */
const hand = () => new Part()
  .add('red', plate([[-0.02, -0.012], [0, -0.026], [0.02, -0.012], [0.013, 0.05], [0, 0.128], [-0.013, 0.05]], 0.008, { back: true, c: 0.002 }), {})
  .add('stainless', hexBolt(0.0115), {}).bake();

/** Put a hand valve in the level: the gear, everything round it, and nothing the player could catch on that you don't pass
 * through `solid` yourself (the blockouts keep their own pedestal box). */
export function handValve(b: LevelBuilder, o: HandValve) {
  const frost = o.frost ?? 0.22, H = o.pos[1] - o.floor, { r, behind, half, elbow } = HAND_VALVE, zc = -behind, yb = -H + HAND_VALVE.height;
  useRing(b);
  const swing = 0.72, [from, to] = o.turns === 'shut' ? [swing, -swing] : [-swing, swing], dial: V3 = [0, yb - 0.02, zc + 0.338];
  b.handGear({
    kind: 'valve', pos: o.pos, yaw: o.yaw, label: o.label, signal: o.signal, interaction: o.interaction, strokeSound: o.strokeSound,
    art: {
      turning: [{ mat: RING, geometry: valveWheel(frost) }],
      pointer: { parts: [{ mat: RING, geometry: hand() }], at: [dial[0], dial[1] - 0.045, dial[2] + 0.03], from, to },
      lamp: box(0.13, 0.028, 0.02, 0.006).translate(0, 0.198, zc + 0.166),
    },
  });

  const p = new Part(), cast: Paint = 'castSteel', bright: Paint = 'stainless', coat = { slide: true as const, frost }, up = (s: V2[], y: number, seg = 32) => turn(s, seg).translate(0, y, zc);
  // Foot: base plate on four studs, a six-sided post and its gussets.
  p.add(bright, box(0.86, 0.035, 0.62, 0.006, { open: ['-y'] }).translate(0, -H + 0.0175, zc), coat);
  for (const x of [-1, 1]) for (const z of [-1, 1]) {
    p.add(bright, rod(0.0125, 0.085, 10).translate(x * 0.37, -H + 0.035, zc + z * 0.25), { frost });
    for (const [y, k] of [[0.035, 0.03], [0.058, 0.027]] as const) p.add(bright, hexBolt(k, 0.022).rotateX(-Math.PI / 2).translate(x * 0.37, -H + y, zc + z * 0.25), { frost });
  }
  p.add(bright, turn([[0.2, 0], [0.2, 0.42], [0.17, 0.5]], 6).rotateY(Math.PI / 6).translate(0, -H + 0.035, zc), coat);
  for (let i = 0; i < 6; i++) p.add(bright, plate([[0, 0], [0.19, 0], [0.19, 0.03], [0.02, 0.34], [0, 0.34]], 0.016, { back: true, c: 0.003 }).translate(0.17, 0, 0.008).rotateY(i * Math.PI / 3 + (i % 3 === 1 ? 0 : 0.0001)).scale(1, 1, i % 3 ? 0.72 : 1).translate(0, -H + 0.035, zc), coat);
  // Weld beads at the post's foot.
  p.add(bright, turn([[0.176, 0], [0.19, 0.004], [0.186, 0.014], [0.174, 0.018]], 6).rotateY(Math.PI / 6).translate(0, -H + 0.035, zc), {});

  // Body: a casting swelling round the gate, with the cheek the pointer rides on.
  const barrel: V2[] = [[r, -half + 0.06], [r * 1.1, -half + 0.1], [r * 1.14, -0.36], [r * 1.36, -0.24], [r * 1.5, -0.1], [r * 1.5, 0.1], [r * 1.36, 0.24], [r * 1.14, 0.36], [r * 1.1, half - 0.1], [r, half - 0.06]];
  p.add(cast, turn(barrel, 36, { soft: true }).rotateZ(-Math.PI / 2).translate(0, yb, zc), coat);
  for (const x of [-0.17, 0.17]) p.add(cast, turn([[r * 1.3, -0.014], [r * 1.56, -0.012], [r * 1.56, 0.012], [r * 1.3, 0.014]], 36).rotateZ(-Math.PI / 2).translate(x, yb, zc), coat);
  p.add(cast, box(0.4, 0.27, 0.13, 0.03, { open: ['-z'] }).translate(0, dial[1], dial[2] - 0.065), coat);
  // The scale: a quarter arc with a stop at each end.
  const arc = (rad: number, a0: number, a1: number, n: number): V2[] => Array.from({ length: n + 1 }, (_, i): V2 => { const a = a0 + (a1 - a0) * i / n; return [Math.sin(a) * rad, Math.cos(a) * rad]; });
  p.add(bright, plate([...arc(0.155, 1.12, -1.12, 14), ...arc(0.098, -1.12, 1.12, 14)], 0.01, { back: true, c: 0.002 }).translate(dial[0], dial[1] - 0.045, dial[2] + 0.012), { slide: true });
  for (const s of [-1, 1]) p.add(bright, hexBolt(0.009).translate(dial[0] + s * Math.sin(1) * 0.127, dial[1] - 0.045 + Math.cos(1) * 0.127, dial[2] + 0.012), {});
  // Read from the front: the pointer starts on the left for a supply and ends on the right.
  p.decal({ kind: 'plate', title: o.turns === 'shut' ? 'OPEN' : 'SHUT', w: 0.085, h: 0.026 }, dial[0] - 0.14, dial[1] - 0.092, dial[2]);
  p.decal({ kind: 'plate', title: o.turns === 'shut' ? 'SHUT' : 'OPEN', w: 0.085, h: 0.026 }, dial[0] + 0.14, dial[1] - 0.092, dial[2]);
  for (const x of [-half, half]) flange(p, { at: [x, yb, zc], dir: [1, 0, 0] }, r, { paint: bright, frost: frost + 0.15 });

  // Bonnet: neck, a bolted pair of flanges, the yoke tube and the gearbox the wheel drives.
  const neck = yb + r * 1.2, joint = -0.27;
  p.add(cast, up([[0.2, 0], [0.185, 0.03], [0.17, joint - neck - 0.05], [0.265, joint - neck - 0.036], [0.27, joint - neck - 0.03], [0.27, joint - neck - 0.004], [0.265, joint - neck]], neck), coat);
  p.add('rubber', up([[0.255, 0], [0.255, 0.008]], joint), {});
  p.add(cast, up([[0.265, 0], [0.27, 0.006], [0.27, 0.034], [0.262, 0.04], [0.185, 0.046], [0.158, 0.07], [0.15, 0.13], [0.175, 0.142], [0.18, 0.15], [0.18, 0.37], [0.174, 0.38], [0.196, 0.384], [0.2, 0.39], [0.2, 0.416], [0.194, 0.422], [0.13, 0.432], [0.06, 0.44], [0, 0.44]], joint + 0.008), coat);
  for (let i = 0; i < 10; i++) {
    const a = (i + 0.5) / 10 * Math.PI * 2, x = Math.cos(a) * 0.232, z = zc + Math.sin(a) * 0.232;
    p.add(bright, rod(0.0105, 0.125, 8).translate(x, joint - 0.058, z), { frost });
    for (const y of [joint + 0.047, joint - 0.056]) p.add(bright, hexBolt(0.0195, 0.018).rotateX(-Math.PI / 2).translate(x, y, z), { frost });
  }
  for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; p.add(bright, hexBolt(0.013).rotateX(-Math.PI / 2).translate(Math.cos(a) * 0.165, joint + 0.427, zc + Math.sin(a) * 0.165), { frost }); }
  // Rising stem under its cover, with a red collar that shows how far it has gone.
  p.add(bright, up([[0.052, 0], [0.052, 0.022], [0.034, 0.03], [0.034, 0.175], [0.03, 0.186], [0, 0.19]], joint + 0.446, 16), {});
  p.add('red', up([[0.0345, 0], [0.0365, 0.002], [0.0365, 0.026], [0.0345, 0.028]], joint + 0.53, 16), {});
  // The input shaft's bearing, out to the wheel.
  const bearing = turn([[0.13, 0], [0.13, 0.03], [0.124, 0.036], [0.088, 0.042], [0.078, 0.07], [0.074, 0.2], [0.088, 0.21], [0.09, 0.244], [0.082, 0.252], [0.04, 0.254]], 28).rotateX(Math.PI / 2);
  p.add(cast, bearing.translate(0, 0, zc + 0.165), coat);
  for (let i = 0; i < 6; i++) { const a = (i + 0.5) / 6 * Math.PI * 2; p.add(bright, hexBolt(0.011).translate(Math.cos(a) * 0.108, Math.sin(a) * 0.108, zc + 0.202), { frost }); }
  p.add(bright, rod(0.038, -zc - 0.41 + 0.12, 20).rotateX(Math.PI / 2).translate(0, 0, zc + 0.41), {});
  p.add('charcoal', box(0.17, 0.062, 0.06, 0.01).translate(0, 0.198, zc + 0.13), { frost });
  // Grease lines in steel braid, from the gearbox down to the packing.
  for (const s of [-1, 1]) {
    hose(p, [s * 0.18, 0.03, zc], [s * 0.232, yb + 0.12, zc + 0.02], 0.0125, { paint: 'stainless', ribbed: true, sag: -0.02, out: [s * 0.14, 0, 0] });
    p.add(bright, box(0.05, 0.03, 0.05, 0.005).translate(s * 0.27, (yb + 0.15) / 2, zc + 0.012), {});
  }
  p.decal({ kind: 'plate', title: 'NORTHGATE HYDRAULICS', lines: ['GATE VALVE  DN 400', 'HAND DRIVE ONLY'], w: 0.17, h: 0.075 }, 0, 0.0, zc - 0.183, Math.PI);

  // The pipe on from each side, and the ice that found every cold flange.
  if (o.ends !== 'open') for (const s of [-1, 1]) {
    const on: V3 = o.ends === 'back' ? [s * elbow, yb, zc - 0.8] : [s * elbow, -H - 0.1, zc];
    pipe(p, [[s * (half + 0.03), yb, zc], [s * elbow, yb, zc], on], r, { paint: 'pvcTeal', joint: 'castGrey', flange: 0, sweep: 1.75, frost: frost * 0.8, caps: false, ice: 0 });
    if (o.ends !== 'back') p.add(cast, turn([[r * 1.55, 0], [r * 1.55, 0.02], [r * 1.18, 0.028], [r * 1.02, 0.07]], 28).translate(s * elbow, -H, zc), { ...coat, frost: frost + 0.2 });
  }
  for (const s of [-1, 1]) fringe(p, [s * half, yb - r * 1.45, zc - 0.09], [s * half, yb - r * 1.45, zc + 0.09], { max: 0.17, density: 40, cover: 0.9, seed: 5 + s });
  fringe(p, [-0.2, joint - 0.04, zc + 0.19], [0.2, joint - 0.04, zc + 0.19], { max: 0.08, density: 26, cover: 0.7, seed: 9 });
  puddle(p, 0.62, 0.4, 0.12, -H + 0.002, zc + 0.24, 7);
  p.place(b, o.pos, o.yaw);
}
