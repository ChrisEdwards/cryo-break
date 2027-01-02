// The lift's own working gear, kept flat to the walls: three guide rails for the platform, one of them racked, the trailing cable,
// metre marks, an inspection door, patched tile and soot in the shaft; the gate drive's switchgear on the casting side.
import { Matrix4 } from 'three';
import type { LevelBuilder, V3 } from '../../game/level';
import { hash, Part } from '../kit/paint';
import { hexBolt, stud } from '../kit/panels';
import { box, plate, rod, tube, turn, type V2 } from '../kit/shape';
import { FREIGHT, hall } from './layout';

const { PI, cos, sin, atan2 } = Math, TOP = FREIGHT.roof - 0.4;
/** Round the shaft by degrees. The guides stand clear of the counterweight's side; the platform's arms reach for the same three. */
export const GUIDES = [70, 163, 317] as const;
const X = -31.5, Z = -70.5, FACE = 9.79;
/** On the shaft's lining at `a` degrees, facing the middle. */
const shaft = (p: Part, q: Part, a: number, y = 0) => { const r = (a * PI) / 180; p.merge(q, X + FACE * cos(r), y, Z + FACE * sin(r), -PI / 2 - r); };

/** T-section rail on cast brackets, its three running faces bright and the corners full of old grease. */
function guide(rack: boolean) {
  const q = new Part(), out = 0.42;
  q.add('hullBlack', box(0.34, TOP, 0.05, 0).translate(0, TOP / 2 + 0.1, out - 0.12), { shade: 2.2, wear: 0.8 });
  q.add('hullBlack', box(0.1, TOP, 0.2, 0).translate(0, TOP / 2 + 0.1, out), { shade: 0.5, wear: 0 });
  q.add('cutSteel', box(0.075, TOP, 0.045, 0.004).translate(0, TOP / 2 + 0.1, out + 0.12), { shade: 1.05, wear: 0.6 });
  for (const s of [-1, 1]) q.add('cutSteel', box(0.02, TOP, 0.11, 0).translate(s * 0.06, TOP / 2 + 0.1, out + 0.055), { shade: 0.7, wear: 0.3 });
  for (let y = 1.1, k = 0; y < TOP; y += 2.4, k++) {
    // Bracket: wall plate, two gussets, and a pair of forged clips over the rail's foot.
    q.add('castGrey', box(0.62, 0.42, 0.05, 0.012).translate(0, y, 0.03), { shade: 0.62, wear: 1 });
    for (const s of [-1, 1]) {
      q.add('castGrey', plate([[0.03, -0.17], [out - 0.13, -0.07], [out - 0.13, 0.07], [0.03, 0.17]], 0.045, { c: 0.005, back: true }).rotateY(-PI / 2).translate(s * 0.2 + 0.0225, y, 0), { shade: 0.58, wear: 1 });
      q.add('castGrey', box(0.13, 0.16, 0.07, 0.014).translate(s * 0.17, y, out - 0.085), { shade: 0.7, wear: 1 });
      q.add('steel', hexBolt(0.024).translate(s * 0.19, y, out - 0.05), { shade: 0.8 });
      for (const e of [-1, 1]) q.add('steel', hexBolt(0.026).translate(s * 0.255, y + e * 0.145, 0.056), { shade: 0.75 });
    }
    // The joint between two lengths of rail: a fishplate each side.
    if (k % 2) for (const s of [-1, 1]) { q.add('railSteel', box(0.018, 0.5, 0.07, 0.003).translate(s * 0.078, y + 1.2, out + 0.03), { shade: 0.7 }); }
  }
  if (rack) {
    q.add('hullBlack', box(0.12, TOP, 0.1, 0).translate(0.24, TOP / 2 + 0.1, out - 0.05), { shade: 1.2, wear: 0.6 });
    // Teeth as far as anyone can make them out; above, the plain bar carries on.
    for (let y = 0.2; y < 13; y += 0.125) q.add('castSteel', plate([[-0.05, 0], [0.05, 0], [0.024, 0.07], [-0.024, 0.07]], 0.1, { c: 0, back: false }).rotateZ(0).rotateX(PI / 2).rotateY(PI / 2).rotateX(PI / 2).translate(0.19, y, out), { shade: 0.62, wear: 1 });
  }
  return q;
}

/** The shaft's lining as the fitters left it. */
export function shaftGear(p: Part) {
  GUIDES.forEach((a, i) => shaft(p, guide(i !== 2), a));
  // Metre marks beside the gate, where the driver reads them off the platform's edge.
  const marks = new Part();
  for (let m = 1; m <= 12; m++) {
    marks.decal({ kind: 'stencil', text: String(m).padStart(2, '0'), size: 0.42, color: 0x0c0907, worn: 0.08 }, 0.16, m, 0.02);
    marks.add('hullBlack', box(m % 5 ? 0.2 : 0.34, 0.03, 0.008, 0).translate(-0.24, m, 0.012), { shade: 0.8, wear: 0 });
  }
  shaft(p, marks, 147.5);
  // Inspection door, low between the gate and the racked guide.
  const door = new Part();
  door.add('hullBlack', box(1.02, 2.06, 0.1, 0.01).translate(0, 1.33, 0.05), { shade: 1.4, wear: 1 });
  door.add('hullBlack', box(0.86, 1.88, 0.05, 0.012).translate(0, 1.33, 0.11), { shade: 2.3, wear: 0.9, slide: true });
  for (const [w, h, x, y] of [[0.7, 0.05, 0, 2.12], [0.7, 0.05, 0, 0.54], [0.05, 1.6, -0.33, 1.33], [0.05, 1.6, 0.33, 1.33]]) door.add('hullBlack', box(w, h, 0.02, 0.004).translate(x, y, 0.143), { shade: 1.7, wear: 1 });
  for (const y of [0.72, 1.94]) { door.add('castGrey', rod(0.035, 0.2, 12).translate(-0.47, y - 0.1, 0.13), { shade: 0.6, wear: 1 }); door.add('steel', box(0.17, 0.09, 0.02, 0.004).translate(-0.37, y, 0.15), { shade: 0.6 }); }
  door.add('castSteel', tube([[0.33, 1.42, 0.14], [0.33, 1.42, 0.21], [0.16, 1.38, 0.22]], 0.016, 8), { shade: 0.7, wear: 1 });
  door.decal({ kind: 'stencil', text: '02', size: 0.2, color: 0xcfc7b2, worn: 0.4 }, 0, 1.9, 0.139);
  shaft(p, door, 86);
  // Festoon: the platform's supply comes off the tray in one loop on a saddle.
  const supply = new Part();
  supply.add('galvDark', box(0.34, TOP - 6.4, 0.07, 0.004).translate(0, 6.4 + (TOP - 6.4) / 2, 0.05), { shade: 0.8, wear: 0.6 });
  for (let i = 0; i < 4; i++) supply.add('rubber', tube([[-0.11 + i * 0.07, TOP, 0.11], [-0.11 + i * 0.07, 6.5, 0.11]], 0.022, 7), { shade: 1 + 0.3 * hash(i) });
  supply.add('castGrey', box(0.52, 0.34, 0.22, 0.03).translate(0, 6.3, 0.12), { shade: 0.6, wear: 1 });
  const loop = Array.from({ length: 19 }, (_, i): V3 => { const t = i / 18; return [-0.04 + 0.95 * t, 6.2 - 2.4 * Math.sqrt(Math.max(0, 1 - (2 * t - 1) ** 2)) + 0.55 * t * 0, 0.2 + 0.06 * sin(PI * t)]; });
  supply.add('rubber', tube(loop, 0.062, 12), { shade: 1.5, wear: 0.6 });
  for (let i = 1; i < 18; i += 2) supply.add('hullBlack', turn([[0.062, -0.012], [0.07, -0.012], [0.07, 0.012], [0.062, 0.012]], 12).rotateZ(i < 9 ? 0.1 : -0.1).translate(...loop[i]), { shade: 1.4 });
  supply.add('castGrey', box(0.2, 0.3, 0.2, 0.03).translate(0.91, 6.3, 0.12), { shade: 0.6, wear: 1 });
  supply.add('steelDark', tube([[0.91, 6.3, 0.12], [0.91, 7.1, 0.12], [1.25, 7.5, 0.14]], 0.04, 9), { shade: 1.2 });
  shaft(p, supply, 77.5);
  // Patches riveted over broken tile, and what ran down from each lamp and bracket.
  for (const [a, y, w, h] of [[180, 2.5, 1.1, 0.95], [189, 6.4, 0.8, 1.3], [157, 8.8, 1, 0.9], [90, 8.2, 1.1, 0.9], [336, 3.4, 1.2, 1], [215, 5.2, 0.9, 1.1], [60, 4.6, 0.7, 1.2]]) {
    const q = new Part();
    q.add('hullBlack', box(w, h, 0.022, 0.004).translate(0, 0, 0.024), { shade: 1.8 + 0.8 * hash(a), wear: 0.8, slide: true });
    for (const s of [-1, 1]) { for (let i = 0; i <= 4; i++) q.add('steel', stud(0.017).translate(((i - 2) * (w - 0.1)) / 4, s * (h / 2 - 0.05), 0.035), { shade: 0.75 }); for (let i = 1; i < 4; i++) q.add('steel', stud(0.017).translate(s * (w / 2 - 0.05), ((i - 2) * (h - 0.1)) / 4, 0.035), { shade: 0.75 }); }
    q.decal({ kind: 'drip', w: w * 0.8, h: 1.9, seed: a, strength: 0.6 }, 0, -h / 2 - 0.9, 0.02);
    shaft(p, q, a, y);
  }
  for (const [a, y, w, h] of [[146, 7.5, 1.4, 4.5], [156, 5.4, 1.2, 3.2], [170, 6.8, 1.6, 4.8], [186, 4, 1.2, 3], [84, 5.5, 1.5, 4], [62, 8, 1.2, 5], [330, 5, 1.5, 4], [205, 7, 1.6, 5], [236, 6, 1.6, 4]]) { const q = new Part(); q.decal({ kind: 'drip', w, h, seed: a, strength: 0.75, color: 0x1a130e }, 0, 0, 0.016); shaft(p, q, a, y); }
}

/** Arms under the platform with a roller shoe round each guide. They sit below the apron while it is down. */
export function guideArms(p: Part) {
  for (const a of GUIDES) {
    const q = new Part(), reach = FACE - 0.42;
    q.add('hullBlack', box(0.3, 0.26, reach - 4.6, 0.012).translate(0, -0.46, (reach + 4.6) / 2), { shade: 1.4, wear: 1 });
    q.add('hullBlack', plate([[4.8, -0.58], [6.6, -0.58], [4.8, -1.3]] as V2[], 0.06, { back: true, c: 0.004 }).rotateY(-PI / 2).translate(0.03, 0, 0), { shade: 1.3, wear: 1 });
    for (const s of [-1, 1]) { q.add('castGrey', box(0.1, 0.46, 0.34, 0.02).translate(s * 0.19, -0.46, reach - 0.06), { shade: 0.6, wear: 1 }); for (const y of [-0.62, -0.3]) q.add('cutSteel', rod(0.075, 0.05, 18).rotateZ(PI / 2).translate(s * 0.12 + 0.025, y, reach - 0.02), { shade: 0.7 }); }
    p.merge(q, 0, 0, 0, PI / 2 - (a * PI) / 180);
  }
}

/** On the casting floor's wall beside the gate: the drive's cabinet, its conduit up to the winch, the load plate, a corner guard. */
export function gateSwitchgear(b: LevelBuilder) {
  const p = new Part(), at = 306, [x, z] = hall(at), [u, v] = hall(at + 0.5), [r, s] = hall(at - 0.5);
  const yaw = atan2(-(v - s), u - r) , f = 0.2;
  p.add('hullBlack', box(1.24, 1.62, 0.36, 0.02).translate(0, 3.1, f + 0.24), { shade: 1.9, wear: 0.9 });
  p.add('hullBlack', box(1.1, 1.46, 0.04, 0.014).translate(0, 3.1, f + 0.435), { shade: 2.4, wear: 0.9, slide: true });
  for (let i = 0; i < 6; i++) p.add('hullBlack', box(0.42, 0.022, 0.05, 0.004).rotateX(0.5).translate(0.02, 2.86 + i * 0.075, f + 0.462), { shade: 1.6, wear: 0.6 });
  for (const y of [2.6, 3.6]) p.add('castGrey', rod(0.026, 0.17, 10).translate(0.59, y - 0.08, f + 0.44), { shade: 0.65, wear: 1 });
  p.add('castSteel', box(0.03, 0.17, 0.04, 0.008).translate(-0.44, 3.1, f + 0.475), { shade: 0.75, wear: 1 });
  p.decal({ kind: 'warning', title: '440 V', text: 'GATE DRIVE', w: 0.36, h: 0.2 }, 0.03, 3.56, f + 0.4565);
  for (const e of [-0.48, 0.48]) { p.add('castGrey', plate([[0, 0], [0.34, 0], [0.34, -0.06], [0.05, -0.36], [0, -0.36]], 0.05, { back: true, c: 0.004 }).rotateY(-PI / 2).translate(e + 0.025, 2.28, f + 0.02), { shade: 0.6, wear: 1 }); p.add('steel', hexBolt(0.02).translate(e, 2.0, f + 0.08), { shade: 0.8 }); }
  // Armoured conduit: up out of the cabinet, over to the winch head beside the gate.
  const run: V3[] = [[0.18, 3.9, f + 0.24], [0.18, 4.55, f + 0.24], [-0.02, 4.98, f + 0.22], [-0.5, 5.15, f + 0.2], [-1.7, 5.18, f + 0.2]];
  p.add('steelDark', tube(run, 0.105, 16), { shade: 1.7, wear: 0.4 });
  for (const [cx, cy, turned] of [[0.18, 4.0, 0], [0.18, 4.5, 0], [-0.55, 5.155, 1], [-1.1, 5.17, 1], [-1.62, 5.18, 1]]) p.add('castGrey', turn([[0.1, -0.05], [0.14, -0.05], [0.14, 0.05], [0.1, 0.05], [0.1, -0.05]], 18).rotateZ((turned * PI) / 2).translate(cx, cy, f + (turned ? 0.2 : 0.24)), { shade: 0.6, wear: 1 });
  p.add('castGrey', box(0.4, 0.62, 0.4, 0.03).translate(-1.86, 5.18, f + 0.22), { shade: 0.55, wear: 1 });
  // Two small conduits drop to the floor box, and one to the load plate's lamp.
  for (const [i, e] of [-0.3, -0.18].entries()) { p.add('steel', tube([[e, 2.3, f + 0.12], [e, 1.5 + i * 0.12, f + 0.08], [e - 0.12, 1.36 + i * 0.12, f + 0.07], [-1.5, 1.36 + i * 0.12, f + 0.07]], 0.024, 8), { shade: 0.6 }); for (const h of [-0.7, -1.25]) p.add('railSteel', box(0.05, 0.09, 0.05, 0.004).translate(h, 1.36 + i * 0.12, f + 0.05), { shade: 0.6 }); }
  p.decal({ kind: 'plate', title: 'FREIGHT LIFT', lines: ['SWL  40 T', 'RISE  18 M'], w: 0.62, h: 0.34 }, 0.3, 1.78, f + 0.03);
  // Where trolleys turn in, a rubber-faced post takes the knocks.
  p.add('foundryOrange', box(0.12, 1.5, 0.16, 0.012).translate(1.18, 0.95, f + 0.1), { shade: 0.85, wear: 1 });
  p.add('rubber', box(0.17, 1.44, 0.14, 0.03).translate(1.33, 0.93, f + 0.11), { shade: 1.6 });
  for (const y of [0.4, 0.95, 1.5]) p.add('steel', hexBolt(0.022).translate(1.18, y, f + 0.19), { shade: 0.8 });
  p.decal({ kind: 'scuff', w: 2.1, h: 0.7, seed: 1, strength: 1, color: 0x0f0c0a }, 0.1, 1.05, f + 0.012);
  p.decal({ kind: 'scuff', w: 1.6, h: 0.5, seed: 2, strength: 0.9, color: 0x0f0c0a }, -0.4, 0.8, f + 0.014);
  p.place(b, new Matrix4().makeRotationY(yaw).setPosition(x, 0, z), 0, { shadow: false });
}
