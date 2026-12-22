// The stranded lift car (picture EL1). Level 1 rides the same car, so nothing here touches it: this repaints Level 2's copy in
// the ring's cold steel and hangs the trim on it. All of it whitens with the scene's own rime.
import * as THREE from 'three';
import { RING, ringMaterial } from '../../render/materials/ring';
import type { Game } from '../../game/game';
import { CAR_HALF, GATE_W, HATCH_X, HATCH_Z, type LiftCar, ROOF_Y } from '../shared/liftcar';
import { hash, Part, type Paint } from './kit/paint';
import { hexBolt, panel, screw } from './kit/panels';
import { ball, barX, box, tube, turn, type V3 } from './kit/shape';

const REPAINT: [string, Paint][] = [['steel', 'aluminiumDark'], ['hull', 'steel'], ['hullDark', 'steel']];

/** Give a plain mesh the attributes the ring material reads. Its uv runs one unit to two metres; the ring's to one, and
 * half that here, so the plate's grain stays fine a metre from your face. */
function repaint(mesh: THREE.Mesh, paint: Paint) {
  const g = mesh.geometry.clone(), n = g.getAttribute('position').count, uv = g.getAttribute('uv').clone() as THREE.BufferAttribute, color = new Uint8Array(n * 4);
  for (let i = 0; i < n; i++) { color.set([0, 164, 60, 128], i * 4); uv.setXY(i, uv.getX(i) * 4, uv.getY(i) * 4); }
  g.setAttribute('uv', uv); g.setAttribute('color', new THREE.BufferAttribute(color, 4, true));
  mesh.geometry = new Part().add(paint, g).bake();
}

/** `weather` as RING_COLD: the lift scene grows it. */
export function dressCar(g: Game, car: LiftCar, weather: { value: THREE.Vector3 }) {
  const cold = ringMaterial(undefined, weather); cold.name = `${RING}-car`;
  const swap = new Map(REPAINT.map(([name, paint]) => [g.mats[name]!, paint]));
  car.car.traverse((o) => { if (o instanceof THREE.Mesh && swap.has(o.material)) { repaint(o, swap.get(o.material)!); o.material = cold; } });
  const trim = new THREE.Mesh(carTrim().bake(), cold);
  trim.name = 'Car trim'; trim.castShadow = trim.receiveShadow = true;
  car.car.add(trim);
}

function carTrim() {
  const p = new Part(), H = CAR_HALF, roof = ROOF_Y - 0.18;
  const wallPart = (length: number, from: number, clear: (x: number) => boolean) => {
    // Along a wall: pressed dado panels, a lower rail, posts on cast shoes with a ball tee at each rail.
    const q = new Part(), n = Math.max(1, Math.round(length / 0.82)), step = length / n;
    for (let i = 0; i < n; i++) if (clear(from + (i + 0.5) * step)) panel(q, i % 3 === 1 ? 'plain' : 'pressed', from + i * step + 0.02, from + (i + 1) * step - 0.02, 0.2, 1.0, 0.003, { paint: 'steel', metal: 'galvDark', seed: hash(length, i), frost: 0.02 });
    const m = Math.max(1, Math.round(length / 1.65));
    for (let i = 0; i <= m; i++) {
      const x = from + Math.min(length - 0.09, Math.max(0.09, i * length / m)); if (!clear(x)) continue;
      q.add('galvDark', tube([[x, 0.02, 0.09], [x, 1.06, 0.09]], 0.021, 10), {});
      q.add('castDark', turn([[0.06, 0], [0.06, 0.012], [0.032, 0.02], [0.03, 0.06], [0.021, 0.065]], 14).translate(x, 0, 0.09), {});
      for (const y of [0.62, 1.06]) q.add('castDark', ball(0.038, 10).translate(x, y, 0.09), {});
      q.add('castDark', box(0.05, 0.05, 0.09, 0.008).translate(x, 0.62, 0.045), {});
    }
    for (let i = 0; i < n; i++) if (clear(from + i * step) && clear(from + (i + 1) * step)) q.add('galvDark', tube([[from + i * step, 0.62, 0.09], [from + (i + 1) * step, 0.62, 0.09]], 0.017, 8), {});
    return q;
  };
  const inside = H - 0.032, all = () => true;
  // The ladder's bulkhead fills the rear left corner.
  p.merge(wallPart(2 * H - 0.2, -H + 0.1, (x) => x > HATCH_X + 0.82), 0, 0, -inside);
  p.merge(wallPart(2 * H - 0.2, -H + 0.1, all), inside, 0, 0, -Math.PI / 2);
  p.merge(wallPart(2 * H - 0.2, -H + 0.1, (z) => -z > HATCH_Z + 0.02), -inside, 0, 0, Math.PI / 2);
  const cheek = H - GATE_W / 2 - 0.16;
  for (const s of [-1, 1]) p.merge(wallPart(cheek, -cheek / 2, all), s * (GATE_W / 2 + 0.12 + cheek / 2), 0, inside, Math.PI);

  // A folded cove takes the walls into the roof, bolted every half metre, with the lines the car runs on clipped under it.
  for (const s of [-1, 1]) {
    p.add('aluminiumDark', barX([[0.03, 0], [0.03, -0.1], [0.045, -0.1], [0.11, -0.02], [0.11, 0]], 4.8, { bevel: 0.003 }).rotateY(s > 0 ? -Math.PI / 2 : Math.PI / 2).translate(s * H, roof, s > 0 ? -2.4 : 2.4), {});
  }
  p.add('aluminiumDark', barX([[0.03, 0], [0.03, -0.1], [0.045, -0.1], [0.14, -0.02], [0.14, 0]], 3.2, { bevel: 0.003 }).translate(-0.8, roof, -H), {});
  for (const s of [-1, 1]) for (const [k, paint] of (['red', 'castTeal', 'rubber'] as Paint[]).entries()) {
    const x = s * (H - 0.062 - k * 0.03), y = roof - 0.118 + k * 0.012;
    if (s < 0 && k > 1) continue;
    p.add(paint, tube(Array.from({ length: 9 }, (_, i): V3 => [x, y - 0.012 * Math.abs(Math.sin(i * Math.PI / 2)), -2.4 + i * 0.6]), 0.014, 8), {});
  }
  for (const s of [-1, 1]) for (let z = -2.1; z < 2.4; z += 0.6) p.add('castDark', box(s > 0 ? 0.13 : 0.09, 0.025, 0.035, 0.005).translate(s * (H - (s > 0 ? 0.085 : 0.065)), roof - 0.112, z), {});

  // The deck's gratings sit in flat frames, screwed at the crossings.
  const lines = [-0.84, 0.84];
  for (const v of lines) { p.add('galvDark', box(0.085, 0.006, 2 * H - 0.3, 0.002, { open: ['-y'] }).translate(v, 0.004, 0), {}); p.add('galvDark', box(2 * H - 0.3, 0.006, 0.085, 0.002, { open: ['-y'] }).translate(0, 0.0045, v), {}); }
  for (const s of [-1, 1]) p.add('galvDark', box(0.12, 0.006, 2 * H - 0.12, 0.002, { open: ['-y'] }).translate(s * (H - 0.1), 0.004, 0), {});
  p.add('galvDark', box(2 * H - 0.12, 0.006, 0.12, 0.002, { open: ['-y'] }).translate(0, 0.004, -H + 0.1), {});
  for (const x of [-H + 0.1, ...lines, H - 0.1]) for (const z of [-H + 0.1, ...lines]) for (const [dx, dz] of [[0.03, 0.03], [-0.03, -0.03]] as const) p.add('stainless', screw(0.01).rotateX(-Math.PI / 2).translate(x + dx, 0.0075, z + dz), {});

  // A framed vent in the ceiling, clear of the hatch, its bars proud of a dark plenum.
  const vx = 1.18, vz = 0.94, vw = 1.9, vd = 1.9;
  p.add('black', box(vw, 0.004, vd, 0.001, { open: ['+y'] }).translate(vx, roof - 0.005, vz), {});
  for (const s of [-1, 1]) { p.add('galvDark', box(vw + 0.16, 0.05, 0.08, 0.008, { open: ['+y'] }).translate(vx, roof - 0.025, vz + s * vd / 2), {}); p.add('galvDark', box(0.08, 0.05, vd, 0.008, { open: ['+y'] }).translate(vx + s * vw / 2, roof - 0.025, vz), {}); }
  for (let k = 1; k < 15; k++) p.add('steel', box(0.022, 0.03, vd - 0.06, 0.003, { open: ['+y'] }).translate(vx - vw / 2 + k * vw / 15, roof - 0.022, vz), {});
  for (let k = 1; k < 8; k++) p.add('steel', box(vw - 0.06, 0.016, 0.022, 0.003, { open: ['+y'] }).translate(vx, roof - 0.014, vz - vd / 2 + k * vd / 8), {});
  for (const x of [-1, 1]) for (let k = 0; k < 5; k++) p.add('stainless', hexBolt(0.013).rotateX(Math.PI / 2).translate(vx + x * vw / 2, roof - 0.05, vz - vd / 2 + 0.1 + k * (vd - 0.2) / 4), {});
  return p;
}
