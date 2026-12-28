// Light in the Coil Vault: hard cold projectors in the crown, aimed to graze the ice, and one amber lamp at the drain.
// Everything else that glows is a fixture with a faked bounce (kit `wash`), so it costs no lamp.
import * as THREE from 'three';
import type { LevelBuilder } from '../../game/level';
import { COIL_PIT, COIL_TOP, DRAIN_WHEEL, VALVE_LANDING } from './coil-layout';
import { COLD_WHITE, CROWN, CROWN_R, DOME, strut, WORK } from './coil-shell';
import { GALLERY_FLOOR } from './gallery-layout';
import { HALL_FLOOR } from './tower-layout';
import { Part } from '../kit/paint';
import { ball, box, tube, turn, type V3 } from '../kit/shape';

/** Each projector stands on the lamp ring at this bearing and looks at a rack's flank, down its length. */
const PROJECTORS: { bearing: number; to: V3; angle: number; power: number; beam: number }[] = [
  { bearing: 0.35, to: [74.6, GALLERY_FLOOR + 6, -4.6], angle: 0.3, power: 560, beam: 0.006 },
  { bearing: 1.45, to: [65.4, VALVE_LANDING + 3.4, -15.2], angle: 0.34, power: 460, beam: 0.005 },
  { bearing: 2.75, to: [52.2, VALVE_LANDING + 4, -12.6], angle: 0.34, power: 620, beam: 0.006 },
  { bearing: 2.05, to: [60.5, COIL_PIT, -6.4], angle: 0.24, power: 2400, beam: 0.006 },
];

const LEAD_LAMP: V3 = [65.3, VALVE_LANDING + 1.75, -16.6];

export function lightCoilVault(b: LevelBuilder) {
  const p = new Part();
  for (const { bearing, to, angle, power, beam } of PROJECTORS) {
    const at = new THREE.Vector3(DOME[0] + Math.cos(bearing) * (CROWN_R - 0.2), CROWN - 1.05, DOME[1] + Math.sin(bearing) * (CROWN_R - 0.2));
    const dir = new THREE.Vector3(...to).sub(at), len = dir.length(); dir.normalize();
    const q = new THREE.Matrix4().makeRotationFromQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, -1, 0), dir)).setPosition(at), head = new Part();
    // A finned can with a deep hood; the light leaves from its lens.
    head.add('castDark', turn([[0.27, -0.24], [0.29, -0.24], [0.29, 0.02], [0.25, 0.08], [0.25, 0.42], [0.17, 0.52], [0, 0.52]], 28), { frost: 0.2 });
    head.add('black', turn([[0.24, 0.06], [0.27, -0.24]], 28), {});
    for (let k = 0; k < 5; k++) head.add('castGrey', turn([[0.25, 0.14 + k * 0.055], [0.31, 0.145 + k * 0.055], [0.31, 0.16 + k * 0.055], [0.25, 0.165 + k * 0.055]], 24), { frost: 0.2 });
    head.lens(turn([[0, -0.02], [0.12, 0], [0.235, 0.05]], 28, { soft: true }), COLD_WHITE, 14);
    p.mergeAt(head, q);
    for (const s of [-1, 1]) strut(p, [at.x + s * 0.34, at.y + 0.15, at.z], [at.x + s * 0.34, CROWN - 0.44, at.z], 0.04, 0.07, 'castGrey', { frost: 0.2 });
    p.add('castGrey', box(0.78, 0.06, 0.16, 0.01).translate(at.x, CROWN - 0.5, at.z), { frost: 0.2 });
    const from = at.addScaledVector(dir, 0.3).toArray();
    b.lamp(from, COLD_WHITE, power, len * 1.3, { spot: { dir: dir.toArray(), angle, len: len + 5, beam, motes: true } });
  }
  // Whoever was knocking ice off the middle rack left a lead lamp hooked up inside it: warm light up through the icicles.
  const [lx, ly, lz] = LEAD_LAMP;
  p.add('rubber', tube([[lx - 0.5, ly + 2.2, lz + 0.2], [lx - 0.3, ly + 1.5, lz + 0.1], [lx, ly + 0.7, lz], [lx, ly + 0.2, lz]], 0.018, 6), {});
  p.add('castDark', turn([[0, 0.24], [0.05, 0.22], [0.07, 0.1], [0.2, 0.0], [0.21, -0.02], [0.18, -0.01], [0.05, 0.08], [0, 0.09]], 20).translate(lx, ly, lz), { frost: 0.2 });
  p.lens(ball(0.07, 14, 10).translate(lx, ly - 0.01, lz), WORK, 6);
  for (let k = 0; k < 6; k++) { const a = k / 3 * Math.PI, c = Math.cos(a), s = Math.sin(a); p.add('stainless', tube([[lx + c * 0.13, ly + 0.02, lz + s * 0.13], [lx + c * 0.13, ly - 0.1, lz + s * 0.13], [lx + c * 0.05, ly - 0.17, lz + s * 0.05], [lx, ly - 0.18, lz]], 0.006, 5), { frost: 0.2 }); }
  b.lamp([lx, ly - 0.15, lz], WORK, 30, 9);
  p.place(b, [0, 0, 0]);

  // Amber on the valve, down at the bottom: the one warm thing in the room, seen from both doors. A work lamp over the wheel,
  // and a flood under the end of the bridge that throws a cone of light down the shaft to it.
  const [vx, , vz] = DRAIN_WHEEL;
  b.lamp([vx, COIL_PIT + 2.42, vz - 0.42], WORK, 26, 11);
  const flood: V3 = [72.95, VALVE_LANDING - 0.55, -23.2], down = new THREE.Vector3(vx, COIL_PIT, vz - 0.5).sub(new THREE.Vector3(...flood)), reach = down.length();
  const hood = new Part();
  hood.add('castDark', turn([[0.21, -0.2], [0.23, -0.2], [0.23, 0.02], [0.15, 0.16], [0.05, 0.2], [0, 0.2]], 24), { frost: 0.3 });
  hood.lens(turn([[0, -0.08], [0.12, -0.06], [0.19, -0.02]], 24, { soft: true }), WORK, 9);
  const q = new Part();
  q.mergeAt(hood, new THREE.Matrix4().makeRotationFromQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, -1, 0), down.normalize())).setPosition(...flood));
  strut(q, [72.6, VALVE_LANDING - 0.3, -23.2], flood, 0.05, 0.07, 'castGrey', { frost: 0.3 });
  q.place(b, [0, 0, 0]);
  b.lamp(flood, WORK, 420, reach * 1.6, { spot: { dir: down.toArray(), angle: 0.27, len: reach + 1, beam: 0.05, motes: true } });
  // What the crown's lenses and the standby panels give back.
  b.lamp([DOME[0] - 3, CROWN - 6.5, DOME[1] + 1], 0xdcebf2, 110, 30);
  // The ducts' mouths: work lights on the lamp ring's far side.
  b.lamp([63.5, CROWN - 4.6, -25.5], 0xd8ecff, 70, 18);
  b.lamp([77.4, GALLERY_FLOOR + 3.6, -13.6], 0xdff5ff, 34, 14);
  b.lamp([50.7, HALL_FLOOR + 4.2, -3.5], 0xd6ecff, 40, 15);
  b.lamp([68.2, COIL_TOP + 2.7, -32.2], 0xe4f0ff, 34, 12);
  b.lamp([62, COIL_PIT + 3.4, -5.4], 0xb7dcef, 30, 15);
  b.lamp([57, COIL_PIT + 3.4, -29], 0xc2e6e2, 30, 14);
}
