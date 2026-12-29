// The issue arch: two bolted posts, a riveted beam, and the padded jaws that hold the quench gun under a ring of cold nozzles.
import { Group, Mesh } from 'three';
import type { LevelBuilder, V3 } from '../../game/level';
import { RING } from '../../render/materials/ring';
import { Part } from '../kit/paint';
import { loose } from '../kit/live';
import { hexBolt, stud } from '../kit/panels';
import { box, plate, rib, rod, tube, turn, bend, type V2 } from '../kit/shape';
import { coldWisp } from './quench-vent';
import { arch } from './layout';

const { PI, cos, sin } = Math;
const HALF = 2, FOOT = 2, HEAD = 5.04, RING_Y = 4.72;
/** Underside of the beam, `x` from its middle. */
const soffit = (x: number) => 4.82 + 0.36 * (1 - (x / HALF) ** 2);

/** Both jaws pivot at the brass trunnions. The issued loadout also opens them on re-entry. */
export class Cradle extends Group {
  issued = () => false;
  private open = 0;
  private mist = coldWisp();
  private jaws: Mesh[] = [];
  constructor() {
    super();
    this.position.set(...arch);
    for (const s of [-1, 1]) {
      const jaw = new Part();
      // Two brass cheeks on a trunnion, a bolted arm between them, and a stitched pad bent to the gun's sleeve.
      for (const z of [-0.062, 0.062]) jaw.add('brass', plate([[-0.045, 0.045], [0.045, 0.045], [s * 0.1 + 0.05, -0.17], [s * 0.115 + 0.04, -0.33], [s * 0.115 - 0.045, -0.33], [s * 0.1 - 0.05, -0.17]], 0.016, { back: true, c: 0.004 }).translate(0, 0, z + 0.008), { shade: 0.72 });
      for (const [x, y] of [[0, 0], [s * 0.1, -0.17], [s * 0.115, -0.29]]) { jaw.add('steel', rod(0.021, 0.17, 12).rotateX(PI / 2).translate(x, y, -0.085)); for (const z of [-1, 1]) jaw.add('brass', hexBolt(0.017).rotateY(z > 0 ? 0 : PI).translate(x, y, z * 0.084), { shade: 0.9 }); }
      jaw.add('castSteel', tube([[0, 0, 0], [s * 0.1, -0.17, 0], [s * 0.115, -0.31, 0]], 0.03, 10), { shade: 0.6, frost: 0.18, wear: 1 });
      const pad: V2[] = bend(-s * 0.18, -0.46, 0.335, s > 0 ? -0.62 : PI - 0.42, s > 0 ? 0.42 : PI + 0.62, 9), back = bend(-s * 0.18, -0.46, 0.27, s > 0 ? 0.42 : PI + 0.62, s > 0 ? -0.62 : PI - 0.42, 9);
      jaw.add('steelDark', plate([...bend(-s * 0.18, -0.46, 0.355, s > 0 ? -0.55 : PI - 0.36, s > 0 ? 0.36 : PI + 0.55, 9), ...bend(-s * 0.18, -0.46, 0.33, s > 0 ? 0.36 : PI + 0.55, s > 0 ? -0.55 : PI - 0.36, 9)], 0.18, { back: true, c: 0.003 }).translate(0, 0, 0.09), { wear: 0.9 });
      jaw.add('rubber', plate([...pad, ...back], 0.21, { back: true, c: 0.016 }).translate(0, 0, 0.105), { shade: 1.25 });
      for (let k = 0; k < 8; k++) { const a = (s > 0 ? -0.55 : PI - 0.35) + k * 0.13; for (const z of [-0.107, 0.105]) jaw.add('rubberGrey', box(0.05, 0.006, 0.003, 0).rotateZ(a).translate(-s * 0.18 + cos(a) * 0.302, -0.46 + sin(a) * 0.302, z), { shade: 0.9, shadow: false }); }
      const mesh = new Mesh(loose(jaw));
      mesh.userData.mat = RING;
      mesh.position.set(s * 0.33, 0.66, 0);
      this.jaws.push(mesh);
      this.add(mesh);
    }
    this.mist.rotation.z = PI;
    this.mist.scale.set(0.62, 0.8, 0.46);
    this.mist.position.y = 0.72;
    this.mist.userData.treatAsOpaque = true;
    this.add(this.mist);
  }
  tick(dt: number) {
    this.mist.material.uniforms.age.value += dt;
    this.open = Math.min(1, this.open + dt * (this.issued() ? 3.7 : 0));
    this.jaws.forEach((jaw, i) => (jaw.rotation.z = (2 * i - 1) * 0.94 * this.open * this.open * (3 - 2 * this.open)));
  }
}

export function issueArch(b: LevelBuilder) {
  const p = new Part();
  for (const s of [-1, 1]) {
    const x = s * HALF;
    // Post: an orange box section on a bolted, gusseted foot, capped by the splice that carries the beam.
    p.add('foundryOrange', box(0.3, HEAD - FOOT - 0.05, 0.3, 0.022).translate(x, (HEAD + FOOT + 0.05) / 2, 0), { slide: [s, 0.3], wear: 1, shade: 0.78 });
    p.add('steelDark', box(0.58, 0.05, 0.58, 0.01).translate(x, FOOT + 0.025, 0), { wear: 0.9 });
    p.add('foundryOrange', box(0.352, 0.4, 0.352, 0.012).translate(x, HEAD - 0.2, 0), { slide: [0.6, s], wear: 1, shade: 0.72 });
    p.add('hullBlack', box(0.4, 0.045, 0.4, 0.01).translate(x, HEAD + 0.02, 0));
    p.add('hullBlack', box(0.37, 0.04, 0.37, 0.008).translate(x, HEAD - 0.42, 0));
    for (const a of [0, 1, 2, 3]) {
      const q = new Part(), t = (a * PI) / 2;
      for (const d of [-0.085, 0.085]) q.add('foundryOrange', plate([[0.15, 0], [0.27, 0], [0.27, 0.03], [0.165, 0.24], [0.15, 0.24]], 0.02, { back: true, c: 0.003 }).translate(0, 0, d + 0.01), { shade: 0.9, wear: 1 });
      q.add('cutSteel', hexBolt(0.027).rotateX(-PI / 2).translate(0.235, 0.05, 0), { shade: 0.62 }); q.add('steel', rod(0.013, 0.075, 8).translate(0.235, 0.05, 0));
      for (const y of [HEAD - FOOT - 0.31, HEAD - FOOT - 0.09]) for (const d of a % 2 ? [-0.095, 0.095] : [0]) q.add('cutSteel', hexBolt(0.024).rotateY(PI / 2).translate(0.176, y, d), { shade: 0.6 });
      p.merge(q, x, FOOT + 0.05 - 0.05, 0, t);
    }
    p.decal({ kind: 'hazard', w: 0.28, h: 0.1 }, x, FOOT + 0.42, 0.152);
    p.decal({ kind: 'scuff', w: 0.28, h: 0.5, seed: s + 2, strength: 0.8 }, x, FOOT + 1.05, 0.153);
  }
  // The beam: two flanges and a web, bent as one, stiffened and riveted.
  const n = 22, line: V2[] = Array.from({ length: n + 1 }, (_, i): V2 => { const x = -1.84 + (3.68 * i) / n; return [x, soffit(x)]; });
  const sweep = (paint: 'hullBlack', w: number, lo: number, hi: number) => p.add(paint, rib(line, [[-w, lo], [w, lo], [w, hi], [-w, hi]]).rotateY(PI / 2).scale(1, 1, 1), { wear: 0.7, shade: 1.1 });
  sweep('hullBlack', 0.13, 0, 0.035); sweep('hullBlack', 0.03, 0.03, 0.24); sweep('hullBlack', 0.13, 0.235, 0.27);
  for (let k = 0; k <= 10; k++) {
    const x = -1.65 + k * 0.33, y = soffit(x), a = Math.atan2(-0.72 * x, HALF * HALF);
    if (k % 2 === 0) for (const z of [-0.075, 0.075]) p.add('hullBlack', box(0.018, 0.2, 0.09, 0.003).rotateZ(a).translate(x, y + 0.135, z), { shade: 1.1 });
    for (const z of [-0.1, 0.1]) { p.add('steel', stud(0.013).rotateX(PI / 2).rotateZ(a).translate(x + 0.1, soffit(x + 0.1) - 0.001, z), { shade: 0.8 }); p.add('steel', stud(0.012).rotateY(z < 0 ? PI : 0).translate(x + 0.1, soffit(x + 0.1) + 0.135, Math.sign(z) * 0.031), { shade: 0.8 }); }
  }
  for (let k = 0; k < 26; k++) { const x = -1.6 + k * 0.128, h = 0.02 + 0.075 * ((k * 7919) % 13) / 13; p.ice(turn([[0, -h], [0.004, -h * 0.4], [0.009, 0], [0, 0]], 6).translate(x, soffit(x), 0.115), 0.55); }
  // Manifold: a flanged ring hung on four lugs, brass jets all round it, a cold lamp up inside.
  p.add('hullBlack', turn([[0.3, -0.035], [0.4, -0.035], [0.415, -0.02], [0.415, 0.03], [0.4, 0.045], [0.3, 0.045], [0.285, 0.03], [0.285, -0.02], [0.3, -0.035]], 40).translate(0, RING_Y, 0), { wear: 1, shade: 1.15 });
  p.add('steel', turn([[0.4, 0.045], [0.44, 0.045], [0.44, 0.062], [0.4, 0.062], [0.4, 0.045]], 40).translate(0, RING_Y, 0), { shade: 0.7, frost: 0.12 });
  for (let k = 0; k < 16; k++) {
    const a = (k * PI) / 8, x = cos(a) * 0.35, z = sin(a) * 0.35;
    p.add('brass', turn([[0, -0.075], [0.006, -0.075], [0.011, -0.05], [0.0125, -0.03], [0.02, -0.03], [0.02, 0], [0, 0]], 10).translate(x, RING_Y - 0.035, z), { shade: 0.85 });
    if (k % 2) p.add('cutSteel', hexBolt(0.014).rotateX(-PI / 2).translate(cos(a) * 0.42, RING_Y + 0.062, sin(a) * 0.42), { shade: 0.65 });
  }
  for (const s of [-1, 1]) {
    p.add('steelDark', box(0.05, soffit(0.38) - RING_Y - 0.03, 0.09, 0.006).translate(s * 0.38, (soffit(0.38) + RING_Y + 0.05) / 2, 0), { wear: 0.8 });
    // Droppers to the jaws' trunnions.
    p.add('steel', rod(0.017, RING_Y - 3.84, 12).translate(s * 0.33, 3.81, 0), { shade: 0.65, frost: 0.1 }); p.add('brass', rod(0.034, 0.09, 6).translate(s * 0.33, 4.36, 0), { shade: 0.8 });
    p.add('steelDark', box(0.07, 0.11, 0.1, 0.012).translate(s * 0.33, 3.81, 0), { wear: 0.9 });
  }
  p.add('hullBlack', turn([[0, 0.02], [0.24, 0.02], [0.292, 0.05], [0.292, 0.09], [0.2, 0.13], [0.13, 0.2], [0, 0.2]], 28).translate(0, RING_Y + 0.05, 0));
  p.lens(rod(0.14, 0.016, 28).translate(0, RING_Y + 0.052, 0), 0xcfefff, 2.3);
  // Feed: brass union off the beam, a sleeved hose in one loose bend to the right jaw's arm.
  p.add('brass', turn([[0, 0], [0.05, 0], [0.05, 0.03], [0.062, 0.036], [0.062, 0.07], [0.045, 0.078], [0.045, 0.12], [0, 0.12]], 16).translate(0.72, soffit(0.72) - 0.12, 0), { shade: 0.8 });
  const hose: V3[] = Array.from({ length: 30 }, (_, i): V3 => { const t = i / 29, u = 1 - t; return [u ** 3 * 0.72 + 3 * u * u * t * 0.74 + 3 * u * t * t * 1.12 + t ** 3 * 0.47, u ** 3 * (soffit(0.72) - 0.12) + 3 * u * u * t * 4.6 + 3 * u * t * t * 3.69 + t ** 3 * 3.67, 0.03]; });
  p.add('steelDark', tube(hose, 0.036, 12), { shade: 1.4, frost: 0.2, wear: 0 });
  for (let i = 1; i < 29; i++) { const [a, c] = [hose[i - 1], hose[i + 1]], t = Math.atan2(c[1] - a[1], c[0] - a[0]); p.add('stainless', turn([[0.034, -0.008], [0.043, -0.005], [0.043, 0.005], [0.034, 0.008]], 12).rotateZ(t - PI / 2).translate(...hose[i]), { shade: 0.62, frost: 0.2 }); }
  p.add('brass', rod(0.046, 0.075, 8).rotateZ(PI / 2).translate(0.47, 3.67, 0.03), { shade: 0.8 });
  for (const s of [1]) p.add('brass', tube([[-1.7, soffit(1.7) + 0.32, 0.09], [-1.2, soffit(1.2) + 0.33, 0.09], [-0.7, soffit(0.7) + 0.33, 0.09], [-0.42 * s, soffit(0.42) + 0.33, 0.09], [-0.4, soffit(0.4) - 0.02, 0.17], [-0.4, RING_Y + 0.05, 0.14]], 0.017, 10), { shade: 0.7 });
  p.decal({ kind: 'plate', title: 'Q-10', lines: ['QUENCH ISSUE'], w: 0.36, h: 0.15 }, -1.12, soffit(1.12) + 0.135, 0.034);
  p.decal({ kind: 'warning', title: 'LN₂', text: 'COLD BURNS', w: 0.26, h: 0.14 }, 1.18, soffit(1.18) + 0.135, 0.034);
  // One small cold pool on the gun. It lights what hangs there and stops short of the walls.
  p.lamp(0, 4.1, 0.7, 0xcdeeff, 13, 4.4);
  p.place(b, [arch[0], 0, arch[2]]);
  const clamp = new Cradle();
  b.live(clamp, arch, (dt) => clamp.tick(dt));
}
