// The stranded lift car (picture EL1). Level 1 rides the same car, so nothing here touches it: this repaints Level 2's copy in
// the ring's cold steel and hangs the trim on it. All of it whitens with the scene's own rime.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { RING, ringMaterial } from '../../render/materials/ring';
import type { Game } from '../../game/game';
import { CAR_HALF, GATE_W, HATCH_X, HATCH_Z, type LiftCar, ROOF_Y } from './liftcar';
import { hash, Part, type Paint } from '../kit/paint';
import { hexBolt, panel, screw } from '../kit/panels';
import { ball, barX, box, plate, tube, turn, type V2, type V3 } from '../kit/shape';

const REPAINT: [string, Paint, number][] = [['steel', 'railSteel', 150], ['hull', 'charcoal', 190], ['hullDark', 'charcoal', 230]];

/** Give a plain mesh the attributes the ring material reads. Its uv runs one unit to two metres; the ring's to one, and
 * half that here, so the plate's grain stays fine a metre from your face. */
function repaint(mesh: THREE.Mesh, paint: Paint, shade: number) {
  const g = mesh.geometry.clone(), n = g.getAttribute('position').count, uv = g.getAttribute('uv').clone() as THREE.BufferAttribute, color = new Uint8Array(n * 4);
  for (let i = 0; i < n; i++) { color.set([0, shade, 60, 128], i * 4); uv.setXY(i, uv.getX(i) * 4, uv.getY(i) * 4); }
  g.setAttribute('uv', uv); g.setAttribute('color', new THREE.BufferAttribute(color, 4, true));
  mesh.geometry = new Part().add(paint, g).bake();
}

const VENT = { x: 1.02, z: 0.98, w: 1.8, d: 1.8 };

/** `weather` as RING_COLD: the lift scene grows it. */
export function dressCar(g: Game, car: LiftCar, weather: { value: THREE.Vector3 }) {
  const cold = ringMaterial(undefined, weather); cold.name = `${RING}-car`;
  const swap = new Map(REPAINT.map(([name, paint, shade]) => [g.mats[name]!, [paint, shade] as const]));
  car.car.traverse((o) => { if (o instanceof THREE.Mesh && swap.has(o.material)) { repaint(o, ...swap.get(o.material)!); o.material = cold; } });
  const trim = new THREE.Mesh(carTrim().bake(), cold);
  trim.name = 'Car trim'; trim.castShadow = trim.receiveShadow = true;
  car.car.add(trim);
  // Old lamps behind the vent, green with age. The returned function sets how much current reaches them.
  const glow = new THREE.MeshBasicMaterial({ color: 0x000000 }), tubes: THREE.BufferGeometry[] = [];
  for (const s of [-1, 1]) for (const e of [-1, 0, 1]) tubes.push(new THREE.PlaneGeometry(0.72, 0.4).rotateX(Math.PI / 2).translate(VENT.x + s * 0.43, ROOF_Y - 0.184, VENT.z + e * 0.56));
  const back = new THREE.MeshBasicMaterial({ color: 0x000000 });
  const lamps = new THREE.Mesh(mergeGeometries(tubes), glow), box = new THREE.Mesh(new THREE.PlaneGeometry(VENT.w, VENT.d).rotateX(Math.PI / 2).translate(VENT.x, ROOF_Y - 0.182, VENT.z), back);
  for (const m of [lamps, box]) { m.userData.noShadow = true; car.car.add(m); }
  return (level: number) => { glow.color.setRGB(0.32, 0.95, 0.62).multiplyScalar(level); back.color.setRGB(0.05, 0.2, 0.12).multiplyScalar(level); };
}

export function carTrim() {
  const p = new Part(), H = CAR_HALF, roof = ROOF_Y - 0.18;
  const wallPart = (length: number, from: number, clear: (x: number) => boolean) => {
    // Along a wall: pressed dado panels, a lower rail, posts on cast shoes with a ball tee at each rail.
    const q = new Part(), n = Math.max(1, Math.round(length / 0.82)), step = length / n;
    for (let i = 0; i < n; i++) if (clear(from + (i + 0.5) * step)) panel(q, i % 3 === 1 ? 'plain' : 'pressed', from + i * step + 0.02, from + (i + 1) * step - 0.02, 0.2, 1.0, 0.003, { paint: 'tealGrey', metal: 'railSteel', seed: hash(length, i), frost: 0.02 });
    const m = Math.max(1, Math.round(length / 1.65));
    for (let i = 0; i <= m; i++) {
      const x = from + Math.min(length - 0.09, Math.max(0.09, i * length / m)); if (!clear(x)) continue;
      q.add('railSteel', tube([[x, 0.02, 0.09], [x, 1.06, 0.09]], 0.021, 10), {});
      q.add('castDark', turn([[0.06, 0], [0.06, 0.012], [0.032, 0.02], [0.03, 0.06], [0.021, 0.065]], 14).translate(x, 0, 0.09), {});
      for (const y of [0.62, 1.06]) q.add('castDark', ball(0.038, 10).translate(x, y, 0.09), {});
      q.add('castDark', box(0.05, 0.05, 0.09, 0.008).translate(x, 0.62, 0.045), {});
    }
    for (let i = 0; i < n; i++) if (clear(from + i * step) && clear(from + (i + 1) * step)) q.add('railSteel', tube([[from + i * step, 0.62, 0.09], [from + (i + 1) * step, 0.62, 0.09]], 0.017, 8), {});
    return q;
  };
  const inside = H - 0.032, all = () => true;
  // The ladder's bulkhead fills the rear left corner.
  p.merge(wallPart(2 * H - 0.2, -H + 0.1, (x) => x > HATCH_X + 0.82), 0, 0, -inside);
  p.merge(wallPart(2 * H - 0.2, -H + 0.1, all), inside, 0, 0, -Math.PI / 2);
  p.merge(wallPart(2 * H - 0.2, -H + 0.1, (z) => -z > HATCH_Z + 0.02), -inside, 0, 0, Math.PI / 2);
  const cheek = H - GATE_W / 2 - 0.16;
  for (const s of [-1, 1]) p.merge(wallPart(cheek, -cheek / 2, all), s * (GATE_W / 2 + 0.12 + cheek / 2), 0, inside, Math.PI);

  // The walls roll into the roof between bent ribs, and the lines the car runs on ride along the bend.
  const RX = 0.36, RY = 0.13, bend = (t: number): V2 => { const a = Math.PI * (1 - t / 2); return [RX + RX * Math.cos(a), -RY + RY * Math.sin(a)]; };
  const arc = Array.from({ length: 8 }, (_, i) => bend(i / 7));
  const cove = (length: number) => {
    const q = new Part();
    q.add('tealGrey', barX([...arc.map(([z, y]): V2 => [z + 0.006, y - 0.004]), ...arc.slice().reverse().map(([z, y]): V2 => [Math.max(0, z - 0.004), Math.min(0, y + 0.006)])], length, { bevel: 0.001 }), { slide: true, shade: 0.8 });
    q.add('railSteel', box(length, 0.03, 0.03, 0.005).translate(length / 2, -RY - 0.005, 0.015), { slide: true, shade: 0.8 });
    return q;
  };
  const rib = () => {
    const inner = arc.map(([z, y]): V2 => [z * 0.94 + 0.034, y * 0.9 - 0.03]), q = new Part();
    q.add('railSteel', plate([[0, 0], [0, -0.2], [0.034, -0.2], ...inner, [RX + 0.03, 0]], 0.055, { back: true, c: 0.006 }).rotateY(-Math.PI / 2).translate(0.0275, 0, 0), { shade: 0.85 });
    for (const [y, z] of [[-0.175, 0.036]] as const) q.add('stainless', hexBolt(0.011).translate(0, y, z), {});
    return q;
  };
  p.merge(cove(4.8), H - 0.03, roof, -2.4, -Math.PI / 2); p.merge(cove(2.36), -H + 0.03, roof, 2.4, Math.PI / 2); p.merge(cove(3.26), -0.86, roof, -H + 0.03);
  for (const z of [-2.3, 0.04, 2.3]) p.merge(rib(), H - 0.03, roof, z, -Math.PI / 2);
  for (const z of [0.1, 2.3]) p.merge(rib(), -H + 0.03, roof, z, Math.PI / 2);
  for (const x of [-0.82, 0.04]) p.merge(rib(), x, roof, -H + 0.03);
  const lines: [Paint, number][] = [['red', 0.16], ['castTeal', 0.27], ['rubber', 0.38], ['red', 0.49]];
  const run = (length: number, clips: number) => {
    const q = new Part(), at = (t: number): V2 => { const [z, y] = bend(t); return [z + 0.022, y - 0.03]; };
    for (const [paint, t] of lines) { const [z, y] = at(t); q.add(paint, tube(Array.from({ length: 7 }, (_, i): V3 => [i * length / 6, y - (i % 2) * 0.004, z]), 0.0135, 9), {}); }
    for (let i = 0; i < clips; i++) {
      const pts = Array.from({ length: 6 }, (_, k) => at(0.08 + k * 0.1)).map(([z, y]): V3 => [(i + 0.5) * length / clips, y - 0.013, z + 0.012]);
      q.add('castDark', tube(pts, 0.012, 6), {});
    }
    return q;
  };
  p.merge(run(4.8, 7), H - 0.03, roof, -2.4, -Math.PI / 2); p.merge(run(2.36, 4), -H + 0.03, roof, 2.4, Math.PI / 2);

  // On top: the crosshead is a built-up girder, bolted where the ropes pull, and the roof is plated in laps.
  for (const y of [4.585, 4.95]) p.add('railSteel', box(5.24, 0.03, 0.52, 0.006).translate(0, y, 0), { shade: 0.72, slide: true });
  for (const s of [-1, 1]) {
    for (let x = -2.4; x < 2.5; x += 0.6) p.add('railSteel', plate([[-0.012, 0], [0.012, 0], [0.012, 0.35], [-0.012, 0.35]], 0.06, { c: 0.003 }).rotateY(s > 0 ? 0 : Math.PI).translate(x, 4.6, s * 0.258), { shade: 0.72 });
    for (let x = -2.52; x < 2.6; x += 0.24) p.add('stainless', hexBolt(0.016).rotateX(-Math.PI / 2).translate(x, 4.965, s * 0.215), {});
    for (const x of [-0.27, -0.09, 0.09, 0.27]) p.add('stainless', hexBolt(0.02).rotateY(s > 0 ? 0 : Math.PI).translate(x, 5.03, s * 0.25), {});
    p.add('castDark', box(0.2, 0.05, 0.42, 0.01).translate(s * 2.5, 4.55, 0), {});
    // Splice plates down the stiles.
    for (const z of [-0.155, 0.155]) { p.add('railSteel', box(0.16, 0.5, 0.02, 0.004).translate(s * 2.5, 3.6, z), { shade: 0.8 }); for (const y of [3.42, 3.54, 3.66, 3.78]) for (const x of [-0.05, 0.05]) p.add('stainless', hexBolt(0.012).rotateY(z > 0 ? 0 : Math.PI).translate(s * 2.5 + x, y, z + Math.sign(z) * 0.01), {}); }
  }
  for (const z of [0.55, 1.95]) for (const [x0, x1] of [[-2.4, -0.9], [-0.06, 0.16], [1.0, 2.4]] as const) lap(p, x0, x1, z);
  for (const x of [1.02, 1.72]) { p.add('railSteel', box(0.07, 0.006, 4.5, 0.002, { open: ['-y'] }).translate(x, ROOF_Y + 0.004, 0), { shade: 0.62 }); for (let z = -2.15; z < 2.2; z += 0.3) p.add('stainless', screw(0.011).rotateX(-Math.PI / 2).translate(x, ROOF_Y + 0.008, z), {}); }

  // The deck's gratings sit in flat frames, screwed at the crossings.
  const seams = [-0.84, 0.84];
  for (const v of seams) { p.add('galvDark', box(0.085, 0.006, 2 * H - 0.3, 0.002, { open: ['-y'] }).translate(v, 0.004, 0), {}); p.add('galvDark', box(2 * H - 0.3, 0.006, 0.085, 0.002, { open: ['-y'] }).translate(0, 0.0045, v), {}); }
  for (const s of [-1, 1]) p.add('galvDark', box(0.12, 0.006, 2 * H - 0.12, 0.002, { open: ['-y'] }).translate(s * (H - 0.1), 0.004, 0), {});
  p.add('galvDark', box(2 * H - 0.12, 0.006, 0.12, 0.002, { open: ['-y'] }).translate(0, 0.004, -H + 0.1), {});
  for (const x of [-H + 0.1, ...seams, H - 0.1]) for (const z of [-H + 0.1, ...seams]) for (const [dx, dz] of [[0.03, 0.03], [-0.03, -0.03]] as const) p.add('stainless', screw(0.01).rotateX(-Math.PI / 2).translate(x + dx, 0.0075, z + dz), {});

  // The ceiling between its stiffeners: pressed panels in frames, each bay its own, and a conduit down to the lamp.
  const over = new Part(), bays: [number, number, number, number][] = [
    [-0.82, -2.04, 0.58, -1.24], [0.62, -2.04, 2.04, -1.24], [-0.82, -1.08, 0.58, -0.26], [0.62, -1.08, 2.04, -0.26], [-2.04, 0.0, -1.1, 1.0], [-2.04, 1.04, -1.1, 2.05], [-1.06, 0.26, 0.0, 1.14], [-1.06, 1.18, 0.0, 2.05]];
  bays.forEach(([x0, z0, x1, z1], i) => {
    panel(over, i % 3 === 1 ? 'vent' : 'pressed', x0, x1, z0, z1, 0.004, { paint: i % 3 === 2 ? 'steelDark' : 'tealGrey', metal: 'railSteel', seed: 90 + i });
    for (const x of [x0 + 0.05, x1 - 0.05]) for (const z of [z0 + 0.05, (z0 + z1) / 2, z1 - 0.05]) over.add('stainless', hexBolt(0.011).translate(x, z, 0.018), {});
  });
  over.add('rubber', tube([[-0.65, 0.1, 0.045], [-0.65, 0.2, 0.045], [0.06, 0.22, 0.045], [0.06, 2.0, 0.045], [0.3, 2.2, 0.045]], 0.02, 8), {});
  for (const z of [0.5, 1.1, 1.7]) over.add('castDark', box(0.1, 0.03, 0.05, 0.006).translate(0.06, z, 0.05), {});
  p.merge(over, 0, roof, 0, 0, Math.PI / 2);

  // A framed vent in the ceiling, clear of the hatch, its bars proud of a dark plenum.
  const { x: vx, z: vz, w: vw, d: vd } = VENT;
  for (const s of [-1, 1]) { p.add('galvDark', box(vw + 0.16, 0.05, 0.08, 0.008, { open: ['+y'] }).translate(vx, roof - 0.025, vz + s * vd / 2), {}); p.add('galvDark', box(0.08, 0.05, vd, 0.008, { open: ['+y'] }).translate(vx + s * vw / 2, roof - 0.025, vz), {}); }
  for (let k = 1; k < 15; k++) p.add('steel', box(0.022, 0.03, vd - 0.06, 0.003, { open: ['+y'] }).translate(vx - vw / 2 + k * vw / 15, roof - 0.022, vz), {});
  for (let k = 1; k < 8; k++) p.add('steel', box(vw - 0.06, 0.016, 0.022, 0.003, { open: ['+y'] }).translate(vx, roof - 0.014, vz - vd / 2 + k * vd / 8), {});
  for (const x of [-1, 1]) for (let k = 0; k < 5; k++) p.add('stainless', hexBolt(0.013).rotateX(Math.PI / 2).translate(vx + x * vw / 2, roof - 0.05, vz - vd / 2 + 0.1 + k * (vd - 0.2) / 4), {});
  return p;
}

function lap(p: Part, x0: number, x1: number, z: number) {
  p.add('railSteel', box(x1 - x0, 0.007, 0.07, 0.002, { open: ['-y'] }).translate((x0 + x1) / 2, ROOF_Y + 0.004, z), { shade: 0.62 });
  for (let x = x0 + 0.08; x < x1 - 0.04; x += 0.24) p.add('stainless', screw(0.011).rotateX(-Math.PI / 2).translate(x, ROOF_Y + 0.009, z), {});
}
