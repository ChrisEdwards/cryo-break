// SPARK's dock: where he charges, what he grows, and two things he keeps that aren't his.
import * as THREE from 'three';
import type { LevelBuilder, V3 } from '../../game/level';
import { blockMesh, slabGeometry } from '../shared/blockout';
import { cards, speciesIndex, type Card } from '../../render/materials/accession';
import { bar, beam, dress, round, stud } from './heart-kit';
import { decked, sheet, sides } from './heart-ground';
import { CRADLE, DOCK_DECK, DOCK_GATE, DOCK_LAMP, DOCK_TRAYS, dockAt, GROUND, inset } from './heart-layout';
import { collidersOnly, hash, Part, pick, type Paint } from '../kit/paint';
import { hexBolt, screw } from '../kit/panels';
import { ball, bend, box, plate, rod, tube, turn, type V2 } from '../kit/shape';
import { roundRect } from '../kit/access';
import { accessionTag, CARD, DRAWER_H, DRAWER_W, drawerFront, drawerTray, FIRST_SEED, type Print } from './seed-drawers';

const DECK = GROUND + 0.06, BENCH = 0.91, TAU = Math.PI * 2;

export function heartDock(b: LevelBuilder) {
  const [ax, az] = dockAt(0, 0), [cx, cz] = dockAt(0, 1), yaw = Math.atan2(ax - cx, az - cz);
  // Dock space: x to the right seen from the player's mark, y up from the deck, z toward the player.
  const m = new THREE.Matrix4().makeRotationY(yaw).setPosition(ax, DECK, az);
  collidersOnly(b, () => colliders(b, m));
  dress(b, 'dock', () => {
    const p = new Part();
    // Its rows are the walk's own three, carried through from one end to the other.
    decked(p, inset(DOCK_DECK, 0.05), DECK + 0.004, { cell: [DOCK_GATE.out / 3, (DOCK_GATE.near - DOCK_GATE.far) / 3], turn: -yaw, origin: dockAt(0, DOCK_GATE.near), wet: 0.7 });
    p.add('castDark', sheet(DOCK_DECK, DECK - 0.012), {});
    p.add('deckFrame', beam([...DOCK_DECK, DOCK_DECK[0]!].map(([x, z]): V3 => [x, DECK - 0.03, z]), bar(0.1, -0.03, 0.05, 0.014), [0, 1, 0]), { slide: true });
    sides(p, DOCK_DECK, GROUND - 0.3, DECK - 0.03, { foot: false, cap: null, paint: 'warmGreyDark' });
    p.place(b, [0, 0, 0]);
  });
  dress(b, 'dock-things*', () => {
    const p = new Part(), prints: Print[] = [];
    bench(p); cradle(p); lamp(p); onTheBench(p); underTheBench(p); rack(p); trays(p); seedChest(p, m, prints);
    briggs(p);
    p.place(b, m);
    // The bean the archive's emptied drawer is missing grows here, still wearing its tag.
    accessionTag(b, m.clone().multiply(new THREE.Matrix4().makeTranslation(DOCK_TRAYS[0]! + 0.24, 0.5, 0.425)), FIRST_SEED, { width: 0.062, string: 0.045, tilt: 0.05, print: prints });
    const mesh = cards(prints, 'dock cards'); b.live(mesh, CRADLE);
  });
}

function colliders(b: LevelBuilder, m: THREE.Matrix4) {
  blockMesh(b, 'path', slabGeometry(DOCK_DECK, DECK, 0.2));
  const solid = (g: THREE.BufferGeometry, x: number, y: number, z: number) => blockMesh(b, 'drum', g.translate(x, y, z).applyMatrix4(m)), B = THREE.BoxGeometry;
  solid(new B(2.5, 0.1, 0.72), -0.15, 0.86, 0); for (const x of [-1.3, 1]) solid(new B(0.1, 0.81, 0.6), x, 0.405, 0);
  solid(new THREE.CylinderGeometry(0.05, 0.07, 2.8, 8), 1.28, 1.4, -0.5); solid(new B(1.5, 1.1, 0.08), 2.35, 1.4, -0.95);
  for (const x of DOCK_TRAYS) solid(new B(0.85, 0.5, 0.6), x, 0.25, 0.1);
  solid(new B(1.24, 0.86, 0.46), 2.35, 0.43, -1.0); solid(new B(0.56, 0.4, 0.42), 1.62, 0.2, 0.02);
}

/** Welded steel, wiped down every day for eleven years. */
function bench(p: Part) {
  const x0 = -1.4, x1 = 1.1, w = x1 - x0, cx = (x0 + x1) / 2, D = 0.72;
  p.add('aluminiumDark', box(w, 0.035, D, 0.008).translate(cx, BENCH - 0.0175, 0), { slide: true, shade: 0.7, wet: 0.3 });
  p.add('aluminiumDark', box(w, 0.075, 0.012, 0.004).translate(cx, BENCH - 0.05, D / 2 - 0.004), { slide: true, shade: 0.62 });
  p.add('aluminiumDark', box(w, 0.05, 0.014, 0.004).translate(cx, BENCH + 0.025, -D / 2 + 0.007), { slide: true, shade: 0.7 });
  for (const x of [x0 + 0.05, x1 - 0.05]) for (const z of [-D / 2 + 0.06, D / 2 - 0.06]) {
    p.add('galv', box(0.065, BENCH - 0.05, 0.065, 0.008).translate(x, (BENCH - 0.05) / 2, z), { slide: true });
    p.add('castGrey', box(0.13, 0.016, 0.13, 0.005, { open: ['-y'] }).translate(x, 0.014, z), {});
    for (const s of [-1, 1]) p.add('stainless', hexBolt(0.009).rotateX(-Math.PI / 2).translate(x + s * 0.046, 0.022, z + 0.046), {});
    p.add('galv', plate([[0, 0], [0.13, 0], [0, -0.13]], 0.006, { back: true, c: 0.002 }).rotateY(x < 0 ? 0 : Math.PI).translate(x + (x < 0 ? 0.03 : -0.03), BENCH - 0.088, z), {});
  }
  for (const z of [-D / 2 + 0.06, D / 2 - 0.06]) p.add('galv', box(w - 0.16, 0.045, 0.035, 0.006).translate(cx, 0.17, z), { slide: true });
  p.add('galvDark', box(w - 0.1, 0.014, D - 0.08, 0.004).translate(cx, 0.2, 0), { slide: true });
  for (const x of [x0 + 0.05, x1 - 0.05]) p.add('galv', box(0.035, 0.045, D - 0.16, 0.006).translate(x, 0.17, 0), { slide: true });
  p.decal({ kind: 'scuff', w: 1.2, h: 0.4, seed: 3, strength: 0.35, color: 0x3a3a38 }, -0.35, BENCH, 0.12, 0, -Math.PI / 2);
  p.decal({ kind: 'rust', w: 0.3, h: 0.2, seed: 4, strength: 0.5 }, 0.95, BENCH - 0.11, D / 2 + 0.003);
}

/** His cradle: a round charger off a service robot, patched in two colours, with three padded arms to lean into. */
function cradle(p: Part) {
  const q = new Part();
  q.add('cream', turn([[0.285, 0], [0.31, 0.012], [0.316, 0.022], [0.316, 0.062], [0.306, 0.08], [0.262, 0.094], [0.25, 0.096], [0.238, 0.086]], 36), { slide: true });
  for (const a of [0.45, 2.55, 4.2]) q.add('olive', turn([[0.3165, 0.02], [0.3185, 0.022], [0.3185, 0.062], [0.3085, 0.0815], [0.2645, 0.0955], [0.262, 0.0945]], 9, { from: a, arc: 0.8 }), { slide: true });
  q.add('rubber', turn([[0.24, 0.084], [0.2, 0.088], [0.19, 0.092], [0.125, 0.092], [0.12, 0.088], [0.11, 0.088], [0.105, 0.092], [0, 0.092]], 32), { slide: true });
  for (const r of [0.155, 0.07]) q.add('copper', turn([[r + 0.006, 0.0915], [r + 0.005, 0.0945], [r - 0.005, 0.0945], [r - 0.006, 0.0915]], 28), {});
  // Vent, and the cable it draws from.
  q.add('castDark', box(0.12, 0.036, 0.012, 0.004).translate(0, 0.042, 0.313), {});
  for (let i = 0; i < 7; i++) q.add('black', box(0.007, 0.024, 0.004, 0.001).translate(-0.045 + i * 0.015, 0.042, 0.3195), {});
  for (let i = 0; i < 4; i++) {
    const a = Math.PI / 4 + i * Math.PI / 2, f = new Part();
    f.add('castGrey', box(0.07, 0.014, 0.08, 0.005, { open: ['-y'] }).translate(0, 0.007, 0.34), {}).add('castGrey', box(0.05, 0.04, 0.03, 0.006).translate(0, 0.024, 0.318), {}).add('stainless', hexBolt(0.011).rotateX(-Math.PI / 2).translate(0, 0.014, 0.358), {});
    q.merge(f, 0, 0, 0, a);
  }
  for (const a of [0, TAU / 3, -TAU / 3]) {
    // Charging light at the rim between the arms.
    const s = new Part();
    s.add('castDark', box(0.12, 0.012, 0.036, 0.004).rotateX(0.32).translate(0, 0.0905, 0.284), {});
    s.lens(box(0.1, 0.006, 0.02, 0.002).rotateX(0.32).translate(0, 0.0975, 0.286), 0xffb040, 3.4);
    q.merge(s, 0, 0, 0, a);
    const arm = new Part(), side: V2[] = [[0.2, 0.07], [0.315, 0.07], [0.33, 0.13], [0.338, 0.23], [0.318, 0.262], [0.288, 0.262], [0.268, 0.2], [0.232, 0.13]];
    arm.add('cream', plate(side, 0.1, { back: true, c: 0.01 }).rotateY(-Math.PI / 2).translate(-0.05, 0, 0), { slide: true });
    arm.add('charcoal', box(0.106, 0.135, 0.03, 0.012).rotateX(0.31).translate(0, 0.182, 0.248), { slide: true });
    for (const k of [-1, 1]) arm.add('railYellow', box(0.006, 0.14, 0.012, 0.002).rotateX(0.31).translate(k * 0.0555, 0.183, 0.262), {});
    arm.add('copper', box(0.05, 0.05, 0.006, 0.002).rotateX(0.31).translate(0, 0.186, 0.2315), {});
    for (const k of [-1, 0, 1]) arm.add('stainless', box(0.03, 0.006, 0.008, 0.002).rotateX(0.31).translate(0, 0.186 + k * 0.014, 0.228 + k * 0.0045), {});
    q.merge(arm, 0, 0, 0, Math.PI + a);
  }
  q.add('rubber', tube([[0.1, 0.045, -0.31], [0.16, 0.03, -0.37], [0.6, 0.014, -0.33], [1.0, 0.012, -0.33], [1.17, 0.1, -0.42], [1.225, 0.1, -0.5]], 0.012, 7), {});
  p.merge(q, 0, BENCH, 0);
}

function lamp(p: Part) {
  const [lx, ly] = [0.28, DOCK_LAMP[1] - DECK], lz = -0.05, px = 1.28, pz = -0.5, top = 2.62;
  p.add('castGrey', turn([[0.12, 0], [0.12, 0.014], [0.115, 0.02], [0.06, 0.028], [0.052, 0.09], [0.04, 0.1]], 18).translate(px, 0.004, pz), {});
  for (let i = 0; i < 4; i++) p.add('stainless', hexBolt(0.01).rotateX(-Math.PI / 2).translate(px + Math.cos(i * TAU / 4 + 0.5) * 0.092, 0.022, pz + Math.sin(i * TAU / 4 + 0.5) * 0.092), {});
  // One length of water pipe, bent over his bench; elbows where the bender didn't reach.
  const dx = lx - px, dz = lz - pz, l = Math.hypot(dx, dz), line: V3[] = [[px, 0.05, pz], [px, 1.2, pz]];
  for (const [s, y] of bend(0.3, top - 0.3, 0.3, Math.PI, Math.PI / 2, 8)) line.push([px + dx / l * s, y, pz + dz / l * s]);
  for (const [s, y] of bend(l - 0.13, top - 0.13, 0.13, Math.PI / 2, 0.12, 5)) line.push([px + dx / l * s, y, pz + dz / l * s]);
  p.add('galv', tube(line, 0.034, 14, { swap: true, caps: true }), { slide: true });
  for (const y of [0.95, 2.2]) p.add('castGrey', turn([[0.034, 0], [0.046, 0.006], [0.046, 0.05], [0.034, 0.056]], 14).translate(px, y, pz), {});
  p.add('rubber', tube([[px + 0.04, 0.1, pz], [px + 0.045, 1.6, pz + 0.01], [px - 0.02, 2.4, pz + 0.05], [px - 0.3, 2.665, pz + 0.16], [lx + 0.2, 2.665, lz - 0.09], [lx, ly + 0.42, lz - 0.05]], 0.008, 6), {});
  // Enamelled shade, white within.
  const shade: V2[] = [[0.352, -0.012], [0.362, -0.004], [0.36, 0.006], [0.27, 0.075], [0.16, 0.135], [0.09, 0.168], [0.076, 0.185], [0.074, 0.27], [0.06, 0.3], [0, 0.302]];
  p.add('sageDark', turn(shade, 32).translate(lx, ly, lz), { slide: true });
  p.add('cream', turn([[0.07, 0.165], [0.15, 0.128], [0.265, 0.066], [0.35, -0.008]], 32).translate(lx, ly, lz), {});
  p.lens(ball(0.062, 14, 8).translate(lx, ly + 0.055, lz), 0xffd9a0, 4);
  p.lens(turn([[0.24, 0.05], [0, 0.052]], 24).rotateX(Math.PI).translate(lx, ly + 0.09, lz), 0xffd092, 1.7);
  p.wash(0xffc070, 0.12, 2.6, 1.5, 0.1, BENCH + 0.004, 0, 0, -Math.PI / 2);
  p.wash(0xffc070, 0.3, 5, 4, 0.1, 0.02, 0.9, 0, -Math.PI / 2);
}

export const pot = (p: Part, x: number, y: number, z: number, r: number, h: number, seed = 1, fill = true) => {
  p.add('terracotta', turn([[r * 0.72, 0], [r * 0.93, h * 0.72], [r, h * 0.74], [r, h], [r * 0.9, h], [r * 0.86, h * 0.8]], 14).translate(x, y, z), { shade: pick(0.8, 1.15, seed), slide: true });
  if (fill) p.add('soil', turn([[r * 0.88, h * 0.82], [0, h * 0.86]], 12).translate(x, y, z), { slide: true });
};
/** Two leaves on a stalk, days old. */
const sprout = (p: Part, x: number, y: number, z: number, s: number, seed: number) => {
  const turnBy = pick(0, TAU, seed), lean = pick(-0.15, 0.15, seed, 2);
  p.add('leafStem', tube([[x, y, z], [x + lean * s * 0.3, y + s * 0.55, z], [x + lean * s, y + s, z]], 0.0022, 4), {});
  for (const k of [0, 1, 2]) {
    const l = s * pick(0.5, 0.8, seed, k), leaf = plate([[0, 0], [l * 0.3, l * 0.24], [l * 0.75, l * 0.2], [l, 0], [l * 0.75, -l * 0.2], [l * 0.3, -l * 0.24]], 0.0016, { back: true, c: 0.0006 }).rotateX(-Math.PI / 2).rotateZ(pick(0.1, 0.6, seed, k, 3)).rotateY(turnBy + k * 2.2);
    p.add('leafGreen', leaf.translate(x + lean * s, y + s * (0.98 - k * 0.14), z), { shade: pick(0.8, 1.25, seed, k, 4) });
  }
};
export function mister(p: Part, x: number, y: number, z: number, k = 1) {
  const q = new Part();
  q.ice(turn([[0.046, 0], [0.056, 0.008], [0.058, 0.03], [0.057, 0.12], [0.044, 0.155], [0.022, 0.172], [0.021, 0.186]], 20, { soft: true }), 0.42);
  q.add('lining', turn([[0.05, 0.004], [0.053, 0.03], [0.053, 0.075], [0, 0.076]], 16), { shade: 0.8 });
  q.add('brass', turn([[0.026, 0.178], [0.028, 0.182], [0.028, 0.205], [0.018, 0.214], [0.012, 0.235], [0.012, 0.25], [0, 0.25]], 16), {});
  q.add('brass', tube([[0, 0.228, 0], [-0.03, 0.234, 0], [-0.062, 0.226, 0]], 0.008, 8, { caps: true }), {}).add('stainless', rod(0.004, 0.06, 6).translate(0, 0.25, 0), {});
  q.add('castDark', turn([[0.022, 0.305], [0.024, 0.312], [0.018, 0.325], [0, 0.328]], 14), {}); q.add('brass', tube([[0.012, 0.235, 0], [0.045, 0.24, 0], [0.058, 0.2, 0], [0.056, 0.16, 0]], 0.0045, 6), {});
  p.mergeAt(q, new THREE.Matrix4().makeScale(k, k, k).setPosition(x, y, z));
}

function onTheBench(p: Part) {
  // An olive ammunition tin with a seedling in it; tools in a leather roll; a cell tray sown this week, with stakes.
  p.add('olive', box(0.3, 0.15, 0.17, 0.01).translate(-1.08, BENCH + 0.075, -0.16), { slide: true });
  for (const x of [-0.1, 0.1]) p.add('castGrey', box(0.03, 0.05, 0.012, 0.004).translate(-1.08 + x, BENCH + 0.12, -0.07), {});
  p.add('soil', box(0.27, 0.01, 0.14, 0.002).translate(-1.08, BENCH + 0.149, -0.16), {});
  for (let i = 0; i < 9; i++) sprout(p, -1.19 + (i % 5) * 0.055, BENCH + 0.15, -0.2 + Math.floor(i / 5) * 0.08, pick(0.09, 0.15, i, 5), i);
  const roll = new Part();
  roll.add('leather', rod(0.045, 0.34, 12, 0.012).rotateZ(Math.PI / 2).translate(0.17, 0.045, 0), { slide: true });
  for (const x of [-0.09, 0.08]) roll.add('leatherDark', turn([[0.0455, 0], [0.048, 0.002], [0.048, 0.016], [0.0455, 0.018]], 14).rotateZ(Math.PI / 2).translate(x, 0.045, 0), {});
  for (let i = 0; i < 4; i++) roll.add(i % 2 ? 'stainless' : 'leatherDark', rod(0.006, 0.07 + i * 0.012, 8).rotateZ(-Math.PI / 2).translate(0.165, 0.035 + (i % 2) * 0.02, -0.02 + i * 0.013), {});
  p.merge(roll, -0.93, BENCH, 0.16, 0.24);
  const tray = new Part(), n: [number, number] = [6, 4];
  tray.add('black', plate(roundRect(0.44, 0.3, 0.02), 0.012, { holes: Array.from({ length: n[0] * n[1] }, (_, i) => { const x = (i % n[0] + 0.5) / n[0] * 0.42 - 0.21, y = (Math.floor(i / n[0]) + 0.5) / n[1] * 0.28 - 0.14; return [[x - 0.029, y - 0.029], [x + 0.029, y - 0.029], [x + 0.029, y + 0.029], [x - 0.029, y + 0.029]] as V2[]; }), c: 0.002 }).rotateX(-Math.PI / 2).translate(0, 0.055, 0), {});
  tray.add('black', box(0.42, 0.045, 0.28, 0.008, { open: ['+y'] }).translate(0, 0.0245, 0), {}).add('soil', box(0.42, 0.004, 0.28, 0.001).translate(0, 0.049, 0), {});
  for (let i = 0; i < n[0] * n[1]; i++) if (i < 11 && hash(i, 3) < 0.8) sprout(tray, (i % n[0] + 0.5) / n[0] * 0.42 - 0.21, 0.05, (Math.floor(i / n[0]) + 0.5) / n[1] * 0.28 - 0.14, pick(0.025, 0.055, i), i + 40);
  for (const [x, z] of [[0.19, -0.1], [-0.19, 0.12]] as const) tray.add('cream', box(0.03, 0.09, 0.002, 0.0006).rotateX(-0.12).translate(x, 0.09, z), {});
  p.merge(tray, 0.72, BENCH, 0.12, -0.08);
  mister(p, 0.96, BENCH, -0.2, 0.85);
  pot(p, 0.62, BENCH, -0.22, 0.055, 0.09, 3); sprout(p, 0.62, BENCH + 0.07, -0.22, 0.13, 77); sprout(p, 0.6, BENCH + 0.07, -0.21, 0.1, 78);
  // A cloth, folded over the front edge.
  const w = 0.2, drape: V3[] = [[0, 0.006, -0.16], [0, 0.007, 0], [0, 0.003, 0.02], [0, -0.03, 0.03], [0, -0.17, 0.034], [0, -0.3, 0.03]];
  for (const [k, dx, len] of [[0, 0, 1], [1, 0.03, 0.82]] as const) p.add('cream', beam(drape.map(([x, y, z]): V3 => [x + 0.93 + dx, BENCH + (y > 0 ? y + k * 0.005 : y * len), 0.36 + z + k * 0.006 - 0.02]), [[-w / 2, 0], [w / 2, 0], [w / 2, 0.004], [-w / 2, 0.004]], (i) => i < 2 ? [0, 1, 0] : [0, 0.2, 1]), { shade: 0.9 - k * 0.08, slide: true });
  for (const y of [-0.2, -0.215, -0.235]) p.add('pipeRed', box(w + 0.002, 0.005, 0.0012, 0.0004).translate(0.93, BENCH + y, 0.3785), { shade: 0.8 });
}

export const crate = (p: Part, x: number, y: number, z: number, w: number, h: number, d: number, paint: Paint) => {
  p.add(paint, box(w, 0.012, d, 0.004).translate(x, y + 0.008, z), {});
  for (const s of [-1, 1]) {
    p.add(paint, box(w, h, 0.012, 0.004).translate(x, y + h / 2, z + s * (d / 2 - 0.006)), { slide: true }).add(paint, box(0.012, h, d - 0.02, 0.004).translate(x + s * (w / 2 - 0.006), y + h / 2, z), { slide: true });
    p.add(paint, box(w + 0.016, 0.02, 0.022, 0.005).translate(x, y + h - 0.006, z + s * (d / 2 - 0.004)), {}).add(paint, box(0.022, 0.02, d, 0.005).translate(x + s * (w / 2 - 0.002), y + h - 0.006, z), {});
  }
  // Slots along the front.
  for (let i = 0; i < 6; i++) for (const r of [0.3, 0.55]) p.add('black', box(w / 9, h * 0.13, 0.002, 0.0006, { open: ['-z'] }).translate(x + ((i + 0.5) / 6 - 0.5) * w * 0.86, y + h * r, z + d / 2 + 0.0035), {});
};
function underTheBench(p: Part) {
  const y = 0.208;
  crate(p, -0.93, y, 0.05, 0.46, 0.25, 0.42, 'pvcGrey');
  const toolbox = (x: number, yy: number, z: number, w: number, h: number, d: number, paint: Paint) => {
    p.add(paint, box(w, h * 0.66, d, 0.014).translate(x, yy + h * 0.33, z), { slide: true }).add(paint, box(w + 0.012, h * 0.32, d + 0.012, 0.016).translate(x, yy + h * 0.84, z), { slide: true });
    for (const s of [-1, 1]) p.add('stainless', box(0.032, 0.06, 0.014, 0.004).translate(x + s * w * 0.3, yy + h * 0.68, z + d / 2 + 0.008), {});
    p.add('castDark', tube([[x - w * 0.2, yy + h, z], [x - w * 0.18, yy + h + 0.045, z], [x + w * 0.18, yy + h + 0.045, z], [x + w * 0.2, yy + h, z]], 0.009, 6), {});
  };
  toolbox(-0.93, y + 0.25, 0.05, 0.4, 0.17, 0.24, 'olive'); toolbox(-0.36, y, 0.08, 0.38, 0.24, 0.26, 'yellow');
  p.add('castGrey', box(0.26, 0.07, 0.15, 0.012).rotateY(0.2).translate(-0.35, y + 0.325, 0.07), { slide: true });
  p.add('stainless', turn([[0.075, 0], [0.1, 0.2], [0.104, 0.205], [0.1, 0.212], [0.093, 0.2], [0.07, 0.01], [0, 0.01]], 22).translate(0.1, y, 0.1), { slide: true });
  p.add('stainless', tube(Array.from({ length: 9 }, (_, i): V3 => { const a = Math.PI * i / 8; return [0.1 + Math.cos(a) * 0.1, y + 0.2 - Math.sin(a) * 0.05, 0.1 + Math.sin(a) * 0.095]; }), 0.0035, 5), {});
  p.add('leather', rod(0.013, 0.32, 8).rotateZ(-0.25).translate(0.06, y + 0.02, 0.07), {}).add('castGrey', box(0.07, 0.1, 0.012, 0.004).rotateZ(-0.25).translate(0.045, y + 0.04, 0.08), {});
  crate(p, 0.62, y, 0.03, 0.52, 0.26, 0.4, 'pvcGrey');
  for (let i = 0; i < 6; i++) { const x = 0.46 + (i % 3) * 0.155, z = -0.06 + Math.floor(i / 3) * 0.18; for (let k = 0; k < 3; k++) pot(p, x, y + 0.06 + k * 0.045 + (i % 2) * 0.03, z, 0.065, 0.12, i * 3 + k, false); }
}

/** A pegboard on two legs, everything in its own place. */
function rack(p: Part) {
  const x = 2.35, y = 1.4, z = -0.95, W = 1.5, H = 1.1, f = z + 0.04;
  p.add('aluminiumDark', plate(roundRect(W, H, 0.05), 0.02, { c: 0.004 }).translate(x, y, f), { slide: true });
  p.add('galv', plate(roundRect(W + 0.03, H + 0.03, 0.06), 0.045, { holes: [roundRect(W - 0.05, H - 0.05, 0.035)], c: 0.01 }).translate(x, y, f + 0.022), { slide: true });
  for (let i = 0; i < 17; i++) for (let j = 0; j < 12; j++) p.add('black', box(0.016, 0.016, 0.001, 0.0002, { open: ['-z'] }).translate(x + (i - 8) * 0.08, y + (j - 5.5) * 0.082, f + 0.0008), {});
  for (const s of [-1, 1]) {
    p.add('galv', box(0.06, 2.0, 0.06, 0.008).translate(x + s * 0.65, 1.0, z - 0.05), { slide: true }).add('castGrey', box(0.16, 0.016, 0.16, 0.005, { open: ['-y'] }).translate(x + s * 0.65, 0.012, z - 0.05), {});
    for (const k of [-1, 1]) p.add('stainless', screw(0.012).translate(x + s * (W / 2 - 0.012), y + k * (H / 2 - 0.012), f + 0.022), {});
  }
  const hook = (hx: number, hy: number) => p.add('stainless', tube([[hx, hy, f], [hx, hy, f + 0.045], [hx, hy + 0.018, f + 0.052]], 0.0045, 6, { caps: true }), {});
  // Pruning shears, blades up, worn bright at the edge.
  const s = new Part();
  s.add('stainless', plate([[-0.016, -0.02], [0.016, -0.02], [0.026, 0.05], [0.02, 0.115], [0.002, 0.165], [-0.01, 0.1]], 0.006, { back: true, c: 0.0022 }).rotateZ(-0.13).translate(0.004, 0.03, 0.012), { wear: 1.4 });
  s.add('steel', plate([[-0.014, -0.02], [0.016, -0.02], [0.006, 0.05], [0.004, 0.09], [-0.022, 0.135], [-0.03, 0.09], [-0.026, 0.04]], 0.007, { back: true, c: 0.0022 }).rotateZ(0.16).translate(-0.004, 0.03, 0.005), {});
  for (const k of [-1, 1]) s.add('red', tube([[k * -0.008, 0.012, 0.008], [k * 0.03, -0.06, 0.008], [k * 0.043, -0.14, 0.008], [k * 0.03, -0.235, 0.008]], (t) => 0.0125 + 0.003 * Math.sin(t * 9), 9, { caps: true }), { slide: true });
  s.add('stainless', hexBolt(0.013).translate(0, 0.022, 0.012), {});
  s.add('steelDark', tube(Array.from({ length: 28 }, (_, i): V3 => { const t = i / 27; return [(t - 0.5) * 0.05 , -0.055 + Math.cos(t * 30) * 0.008, 0.008 + Math.sin(t * 30) * 0.008]; }), 0.0018, 4), {});
  p.merge(s, 1.86, 1.47, f + 0.012); hook(1.86, 1.462);
  // Mister on a bracket, with its strap.
  mister(p, 2.16, 1.27, f + 0.075, 1.15);
  p.add('galv', box(0.15, 0.01, 0.14, 0.003).translate(2.16, 1.264, f + 0.07), {}).add('leatherDark', turn([[0.0685, 0], [0.071, 0.002], [0.071, 0.02], [0.0685, 0.022]], 18).translate(2.16, 1.36, f + 0.075), {});
  // Soil probe: a green meter on a long steel tine.
  const q = new Part();
  q.add('olive', box(0.075, 0.15, 0.036, 0.01).translate(0, 0.02, 0.022), { slide: true }).add('castDark', box(0.055, 0.045, 0.004, 0.0015).translate(0, 0.05, 0.041), {}).lens(box(0.047, 0.034, 0.002, 0.0006).translate(0, 0.05, 0.0435), 0xa8d890, 0.7);
  for (const k of [-1, 0, 1]) q.add(k ? 'castDark' : 'red', turn([[0.006, 0], [0.006, 0.004], [0, 0.005]], 8).rotateX(Math.PI / 2).translate(k * 0.018, 0.006, 0.04), {});
  for (const k of [-0.014, 0.014]) q.add('stainless', turn([[0, -0.36], [0.0045, -0.34], [0.0045, -0.05], [0, -0.05]], 8).translate(k, 0, 0.022), {});
  q.add('castDark', tube([[-0.02, 0.095, 0.022], [-0.02, 0.135, 0.022], [0.02, 0.135, 0.022], [0.02, 0.095, 0.022]], 0.007, 6), {});
  p.merge(q, 2.47, 1.52, f + 0.005); hook(2.47, 1.645);
  // The hose has been mended five times.
  const R = 0.205, cx = 2.78, cy = 1.42, coil: V3[] = Array.from({ length: 82 }, (_, i): V3 => { const a = Math.PI / 2 - i / 81 * TAU * 3.25, r = R + 0.016 * Math.sin(i * 0.35) * 0.5 + (i % 28) * 0.0004; return [cx + Math.cos(a) * r, cy + Math.sin(a) * r, f + 0.035 + i / 81 * 0.075]; });
  coil.push([cx + 0.26, cy - 0.04, f + 0.1], [cx + 0.265, cy - 0.16, f + 0.075]);
  p.add('hoseGreen', tube(coil, 0.0215, 9, { swap: true }), { slide: true });
  const wrap = (i: number, len: number, r: number, paint: Paint) => p.add(paint, tube(coil.slice(i, i + len), r, 10, { swap: true }), { slide: true, shade: pick(0.9, 1.1, i) });
  wrap(60, 5, 0.0245, 'jacketGrey'); wrap(68, 4, 0.0248, 'amber'); wrap(75, 5, 0.0242, 'rubber'); wrap(48, 4, 0.0246, 'pipeRed'); wrap(33, 5, 0.0246, 'jacketGrey');
  for (const i of [58, 66, 73]) p.add('stainless', tube(coil.slice(i, i + 2), 0.0255, 10, { swap: true, caps: true }), {});
  p.add('brass', turn([[0.018, 0], [0.026, 0.004], [0.026, 0.03], [0.021, 0.034], [0.021, 0.05], [0.028, 0.054], [0.028, 0.08], [0.02, 0.084], [0.016, 0.084], [0.016, 0.06]], 12).rotateX(Math.PI).translate(cx + 0.265, cy - 0.15, f + 0.075), {});
  for (const a of [-0.09, 0.09]) hook(cx + a, cy + R - 0.035);
  p.wash(0xffc070, 0.16, 1.9, 1.4, x - 0.25, y, f + 0.004);
}

/** Riveted boxes for what is further on: seedlings, then lettuces nearly ready, then what he picked this morning. */
function trays(p: Part) {
  DOCK_TRAYS.forEach((x, k) => {
    const w = 0.85, h = 0.47, d = 0.62, z = 0.1, q = new Part();
    q.add('aluminium', box(w, h, d, 0.012, { open: ['+y'] }).translate(0, 0.03 + h / 2, 0), { slide: true, shade: k ? 0.9 : 1 });
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      q.add('galvDark', box(0.055, h + 0.02, 0.008, 0.002).translate(sx * (w / 2 - 0.026), 0.03 + h / 2, sz * (d / 2 + 0.003)), {}).add('galvDark', box(0.008, h + 0.02, 0.055, 0.002).translate(sx * (w / 2 + 0.003), 0.03 + h / 2, sz * (d / 2 - 0.026)), {});
      q.add('castDark', box(0.07, 0.03, 0.07, 0.006).translate(sx * (w / 2 - 0.04), 0.015, sz * (d / 2 - 0.04)), {});
      if (sz > 0) for (let i = 0; i < 5; i++) q.add('stainless', stud(0.009).rotateX(Math.PI / 2).translate(sx * (w / 2 - 0.026), 0.07 + i * 0.1, d / 2 + 0.007), {});
    }
    q.add('galvDark', plate(roundRect(w + 0.03, d + 0.03, 0.02), 0.03, { holes: [roundRect(w - 0.06, d - 0.06, 0.015)], c: 0.006 }).rotateX(-Math.PI / 2).translate(0, 0.51, 0), {});
    q.add('soil', box(w - 0.05, 0.01, d - 0.05, 0.002).translate(0, 0.5, 0), { slide: true });
    for (let i = 1; i < 4; i++) q.add('black', box(0.008, 0.03, d - 0.06, 0.002).translate((i / 4 - 0.5) * (w - 0.06), 0.505, 0), {});
    q.add('black', box(w - 0.06, 0.03, 0.008, 0.002).translate(0, 0.505, 0), {});
    p.merge(q, x, 0, z);
    if (k) { p.add('cream', box(0.09, 0.055, 0.003, 0.001).rotateX(-0.1).translate(x + 0.1, 0.66, z + 0.2), {}); p.add('cream', box(0.012, 0.16, 0.003, 0.0008).translate(x + 0.1, 0.57, z + 0.19), {}); }
  });
  // This morning's picking, on the floor by the bench's end.
  crate(p, 1.62, 0.004, 0.02, 0.56, 0.34, 0.42, 'pvcGrey');
  const berry = (x: number, y: number, z: number, r: number, paint: Paint, seed: number) => p.add(paint, ball(r, 10, 6).scale(1, 0.86, 1).translate(x, y, z), { shade: pick(0.85, 1.15, seed), slide: true });
  for (let i = 0; i < 26; i++) berry(1.4 + (i % 6) * 0.083 + pick(-0.012, 0.012, i), 0.27 + pick(0, 0.045, i, 2), -0.11 + Math.floor(i / 6) * 0.075, pick(0.034, 0.044, i, 3), hash(i, 9) < 0.7 ? 'tomato' : hash(i, 8) < 0.5 ? 'amber' : 'leafGreen', i);
  for (const [x, z, a] of [[1.46, 0.06, 0.3], [1.52, 0.12, 0.7], [1.6, 0.1, 0.1]] as const) p.add('leafStem', tube([[x - 0.1 * Math.cos(a), 0.34, z - 0.1 * Math.sin(a)], [x, 0.352, z], [x + 0.1 * Math.cos(a), 0.335, z + 0.1 * Math.sin(a)]], (t) => 0.019 * Math.sin(Math.PI * (0.08 + 0.84 * t)) + 0.004, 8), {});
}

/** Nine drawers out of the archive, under the rack: the same steel, the same cards, names of what grows here. */
const GROWN = ['Phaseolus coccineus', 'Solanum lycopersicum', 'Triticum aestivum'];
function seedChest(p: Part, m: THREE.Matrix4, prints: Print[]) {
  const q = new Part(), cols = 3, rows = 3, w = cols * DRAWER_W + 0.08, h = rows * DRAWER_H + 0.05, x = 2.35, z = -0.79, y0 = 0.05, place = new THREE.Matrix4().makeTranslation(x, 0, z);
  q.add('steelDark', box(w, h, 0.42, 0.012, { open: ['+z'] }).translate(0, y0 + h / 2, -0.21), { slide: true }).add('stainless', box(w + 0.03, 0.022, 0.46, 0.006).translate(0, y0 + h + 0.011, -0.2), { slide: true });
  q.add('steelDark', plate([[-w / 2, y0], [w / 2, y0], [w / 2, y0 + h], [-w / 2, y0 + h]], 0.01, { c: 0.002 }), {});
  for (const s of [-1, 1]) for (const zz of [-0.05, -0.36]) q.add('castDark', box(0.06, 0.05, 0.06, 0.008).translate(s * (w / 2 - 0.05), 0.026, zz), {});
  for (let c = 0; c < cols; c++) for (let r = 0; r < rows; r++) {
    // The top left one was left out, with a packet missing.
    const out = c === 0 && r === 2 ? 0.17 : 0, dx = (c - 1) * DRAWER_W, dy = y0 + 0.025 + (r + 0.5) * DRAWER_H, seed = c * 3 + r + 1;
    for (const [paint, g] of drawerFront(true)) q.add(paint, g.translate(dx, dy, out), { shade: paint === 'vaultGreen' ? pick(0.88, 1.08, seed) : 1 });
    const print = (at: THREE.Matrix4, card: Card) => prints.push({ at: m.clone().multiply(place).multiply(at), card });
    const species = Math.max(0, speciesIndex(GROWN[seed % GROWN.length]!)), number = 417000 + seed * 11;
    print(new THREE.Matrix4().makeScale(CARD[0], CARD[1], 1).setPosition(dx, dy + CARD[2], out + 0.0205), { number, species, note: 0, age: pick(0.1, 0.5, seed) });
    if (out) q.merge(drawerTray(out, 'packets', 5, { gap: 1 }), dx, dy, out);
  }
  p.mergeAt(q, place);
}

/** Chief Briggs's. The mug has not been washed up; the badge hangs where SPARK can reach it. */
function briggs(p: Part) {
  const q = new Part(), r = 0.052, h = 0.104;
  q.add('enamelWare', turn([[0, 0.001], [r - 0.008, 0.001], [r - 0.003, 0.004], [r, 0.012], [r, h - 0.004]], 28, { flute: (a, i) => i === 3 ? 1 - 0.05 * Math.max(0, Math.cos(a + 0.9)) ** 24 : 1 }), { slide: true });
  q.add('enamelWare', turn([[r - 0.003, h - 0.003], [r - 0.003, 0.012], [r - 0.01, 0.006], [0, 0.006]], 28).scale(1, 1, 1), { shade: 0.75 });
  q.add('leatherDark', turn([[r - 0.0035, 0.028], [0, 0.0285]], 24), { shade: 0.5, wet: 0.6 });
  q.add('hoseGreen', turn([[r - 0.004, h - 0.004], [r + 0.0022, h - 0.003], [r + 0.0032, h], [r + 0.001, h + 0.0028], [r - 0.004, h + 0.001]], 28), {});
  q.add('hoseGreen', tube([[r - 0.001, 0.088, 0], [r + 0.018, 0.09, 0], [r + 0.034, 0.078, 0], [r + 0.037, 0.056, 0], [r + 0.029, 0.034, 0], [r + 0.012, 0.024, 0], [r - 0.001, 0.024, 0]], 0.0062, 8), {});
  // Chips at the rim and the foot, down to rust.
  for (const [a, y, s] of [[2.0, h - 0.008, 0.011], [2.12, h - 0.013, 0.007], [0.9, 0.008, 0.012], [1.05, 0.013, 0.006], [2.9, 0.05, 0.006]] as const) q.add('rustChip', turn([[s, 0], [s * 0.7, 0.0005], [0, 0.0008]], 7).scale(1, 1, 0.75).rotateX(Math.PI / 2).translate(0, y, r + 0.0002).rotateY(a), {});
  p.merge(q, -0.52, BENCH, 0.14, 0.5);

  // Lanyard over a hook on the bench's corner, the badge turned a little to the light.
  const x = -1.33, top = BENCH - 0.03, z = 0.385, ribbon = (line: V3[]) => p.add('lanyard', beam(line, [[-0.0075, 0], [0.0075, 0], [0.0075, 0.0016], [-0.0075, 0.0016]], [0, 0.05, 1]), { slide: true });
  p.add('stainless', tube([[x, top, z - 0.03], [x, top - 0.004, z + 0.012], [x, top + 0.014, z + 0.018]], 0.004, 6, { caps: true }), {});
  ribbon([[x, top, z + 0.008], [x - 0.014, top - 0.03, z + 0.006], [x - 0.026, top - 0.14, z + 0.004], [x - 0.016, top - 0.235, z + 0.006], [x + 0.002, top - 0.275, z + 0.008]]);
  ribbon([[x, top, z + 0.01], [x + 0.016, top - 0.035, z + 0.009], [x + 0.03, top - 0.13, z + 0.012], [x + 0.02, top - 0.225, z + 0.01], [x + 0.002, top - 0.275, z + 0.01]]);
  const card = new Part(), W = 0.086, Hh = 0.122;
  card.add('stainless', turn([[0.006, 0], [0.006, 0.012], [0, 0.013]], 10).translate(0, 0.012, 0), {}).add('stainless', tube([[-0.007, 0.012, 0], [-0.009, -0.004, 0], [0, -0.014, 0], [0.009, -0.004, 0], [0.007, 0.012, 0]], 0.0018, 5), {});
  card.add('cream', box(W, Hh, 0.0016, 0.0005).translate(0, -Hh / 2 - 0.012, 0), {});
  card.decal({ kind: 'plate', title: 'CHIEF ENGINEER', lines: ['BRIGGS, T.', 'HALCYON STATION', 'EXPIRED'], w: W * 0.9, h: Hh * 0.5, color: 0xcfc8b4 }, 0, -Hh * 0.72 - 0.012, 0.0008);
  // The photograph has gone brown.
  card.add('leather', box(W * 0.42, W * 0.5, 0.0006, 0.0002).translate(0, -Hh * 0.24 - 0.012, 0.001), { shade: 0.7 }).add('leatherDark', turn([[0.0085, 0], [0, 0.0004]], 14).scale(0.85, 1, 1.05).rotateX(Math.PI / 2).translate(0, -Hh * 0.2 - 0.012, 0.0014), {}).add('leatherDark', plate([[-0.016, -0.012], [0.016, -0.012], [0.012, 0], [-0.012, 0]], 0.0004, { c: 0.0001 }).translate(0, -Hh * 0.34 - 0.012, 0.0016), {});
  card.ice(plate(roundRect(W + 0.01, Hh + 0.012, 0.006), 0.0036, { c: 0.001 }).translate(0, -Hh / 2 - 0.012, 0.0026), 0.12);
  p.merge(card, x + 0.002, top - 0.288, z + 0.01, 0.22, 0, -0.04);
  void round;
}
