// One end of the crane. The bridge sits on a box beam; the beam stands on a sill; under the sill two arched bogies rock on
// forged pins, each with a pair of flanged wheels on the rail. Motor, brake and gearbox ride on the sill, on the catwalk's side.
// Origin at the rail's head, +x outboard, z along the track.
import { Part, hash } from '../kit/paint';
import { fringe, rime } from '../kit/ice';
import { motor } from '../kit/machines';
import { box, plate, rod, tube, turn, type V2, type V3 } from '../kit/shape';
import { armoured, bolt } from './crane-cab-gear';
import { bent } from './soft-shapes';

const { PI, sin, cos } = Math;
const slab = (x0: number, x1: number, y0: number, y1: number, z0: number, z1: number, c = 0.008) =>
  box(x1 - x0, y1 - y0, z1 - z0, c).translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
/** A barrel lying along x, growing outboard (s 1) or toward the walk (s -1). */
const lying = (r: number, l: number, n: number, s: number) => rod(r, l, n).rotateZ((-s * PI) / 2);
const stud = (p: Part, r: number, x: number, y: number, z: number, s: number) => {
  p.add('dispatchSteel', lying(r * 1.6, r * 0.4, 10, s).translate(x, y, z));
  p.add('railSteel', lying(r, r * 1.1, 6, s).translate(x + s * r * 0.35, y, z), { wear: 1.5 });
};
const FACE = -1; // the catwalk's side

export const WHEEL = 0.45, AXLE = 0.7, PIVOT = 1.66;

function wheel() {
  const p = new Part(), n = 44;
  // Dished web in dull black, the rolled part ground bright.
  p.add('hullBlack', turn([[0.366, 0.112], [0.352, 0.075], [0.33, 0.05], [0.15, 0.062], [0.12, 0.09]], n).rotateZ(-PI / 2), { shade: 0.85 });
  p.add('hullBlack', turn([[0.12, -0.09], [0.15, -0.062], [0.33, -0.05], [0.352, -0.075], [0.366, -0.112]], n).rotateZ(-PI / 2), { shade: 0.85 });
  for (const s of [-1, 1]) {
    const ring: V2[] = [[0.366, 0.112], [0.378, 0.134], [0.497, 0.134], [0.511, 0.122], [0.505, 0.104], [0.458, 0.092], [WHEEL, 0.086]];
    p.add('runwaySteel', turn(s > 0 ? [...ring].reverse() : ring.map(([r, y]): V2 => [r, -y]), n).rotateZ(-PI / 2), { wear: 1.2, shade: 0.78 });
  }
  p.add('cutSteel', turn([[WHEEL, -0.0865], [WHEEL + 0.0015, -0.05], [WHEEL + 0.0015, 0.05], [WHEEL, 0.0865]], n, { soft: true }).rotateZ(-PI / 2), { shade: 0.82 });
  for (const s of [-1, 1]) {
    p.add('dispatchSteel', turn([[0.13, 0], [0.13, 0.05], [0.105, 0.062], [0.085, 0.066], [0.085, 0.16]], 28).rotateZ((-s * PI) / 2).translate(s * 0.08, 0, 0), { wear: 1.5 });
    for (let i = 0; i < 6; i++) { const a = (i * PI) / 3 + 0.3; stud(p, 0.0125, s * 0.058, 0.235 * cos(a), 0.235 * sin(a), s); }
  }
  return p;
}

/** The arch between two wheels: a leg down to each axle, a boss for the pin at its crown. */
function arch(): V2[] {
  const out: V2[] = [[0.6, 0.29], [0.82, 0.29], [0.835, 0.5]];
  for (let i = 1; i <= 9; i++) { const a = (i / 9) * 1.18; out.push([0.4 + 0.435 * cos(a), 0.56 + 0.535 * sin(a)]); }
  out.push([0.2, 1.2], [-0.2, 1.2]);
  for (let i = 9; i >= 1; i--) { const a = (i / 9) * 1.18; out.push([-0.4 - 0.435 * cos(a), 0.56 + 0.535 * sin(a)]); }
  out.push([-0.835, 0.5], [-0.82, 0.29], [-0.6, 0.29]);
  for (let i = 0; i <= 14; i++) { const a = PI - (i / 14) * PI; out.push([0.575 * cos(a), 0.5 + 0.4 * sin(a)]); }
  return out;
}

function bogie(first: number) {
  const p = new Part(), shape = arch();
  for (const s of [-1, 1]) {
    const x = s * 0.235;
    p.add('craneOrange', plate(shape, 0.055, { back: true, c: 0.009 }).rotateY((s * PI) / 2).translate(x + s * 0.028, 0, 0), { slide: true, wear: 1.1 });
    // A rolled lip follows the arch, and a doubler carries the pin.
    const lip = shape.slice(-13, -2).map(([z, y]): V3 => [x, y - 0.004, -s * z]);
    p.add('craneOrange', tube(lip, 0.021, 7), { wear: 1.2, shade: 0.85 });
    p.add('dispatchSteel', turn([[0.19, 0], [0.19, 0.022], [0.165, 0.034], [0.1, 0.036]], 30).rotateZ((-s * PI) / 2).translate(x + s * 0.028, 1.07, 0), { wear: 1.6 });
    for (let i = 0; i < 8; i++) stud(p, 0.014, x + s * 0.056, 1.07 + 0.145 * cos((i * PI) / 4 + 0.39), 0.145 * sin((i * PI) / 4 + 0.39), s);
    for (const dz of [-AXLE, AXLE]) {
      const at = x + s * 0.03;
      // Plummer block: base, cap, end cover, four long studs.
      p.add('dispatchSteel', box(0.1, 0.3, 0.29, 0.024).translate(at + s * 0.05, 0.45, dz), { wear: 1.6, shade: 1.2 });
      p.add('dispatchSteel', lying(0.128, 0.045, 28, s).translate(at + s * 0.09, 0.45, dz), { wear: 1.5, shade: 1.1 });
      p.add('dispatchSteel', turn([[0.102, 0], [0.102, 0.05], [0.09, 0.062], [0, 0.064]], 28).rotateZ((-s * PI) / 2).translate(at + s * 0.125, 0.45, dz), { wear: 1.8 });
      for (const y of [-0.112, 0.112]) for (const z of [-0.108, 0.108]) {
        stud(p, 0.021, at + s * 0.1, 0.45 + y, dz + z, s);
        p.add('railSteel', lying(0.013, 0.045, 8, s).translate(at + s * 0.1, 0.45 + y, dz + z));
      }
      for (let i = 0; i < 3; i++) stud(p, 0.0085, at + s * 0.187, 0.45 + 0.06 * cos(i * 2.09), dz + 0.06 * sin(i * 2.09), s);
      p.add('brass', rod(0.011, 0.045, 8).translate(at + s * 0.055, 0.598, dz));
      p.add('brass', turn([[0.018, 0], [0.018, 0.012], [0.007, 0.022], [0, 0.024]], 10).translate(at + s * 0.055, 0.64, dz));
      if (s !== FACE) continue;
      // Grease squeezed out and frozen where it hung.
      for (let i = 0; i < 6; i++) {
        const z = dz - 0.1 + 0.04 * i + 0.012 * hash(i, dz), l = 0.03 + 0.12 * hash(i, dz, first) ** 2, y = 0.302 + (i % 2 ? 0 : 0.045);
        p.add('leatherDark', turn([[0, -l], [0.004, -l * 0.7], [0.009, -0.012], [0.013, 0], [0.006, 0.01], [0, 0.012]], 7, { soft: true }).translate(at + s * (0.06 + 0.035 * hash(i, 2)), y, z), { wet: 0.8, shade: 1.5 });
      }
      p.decal({ kind: 'stencil', text: String(dz > 0 ? first + 1 : first), size: 0.2, color: 0xe7dfcf, worn: 0.2 }, x + s * 0.0285, 0.845, dz * 0.93, (s * PI) / 2);
      p.decal({ kind: 'drip', w: 0.24, h: 0.46, seed: first, strength: 0.7 }, x + s * 0.029, 0.76, dz * 1.02, (s * PI) / 2);
    }
  }
  for (const s of [-1, 1]) for (const [z, y, w, h, kind, k] of [[0, 1.0, 0.5, 0.4, 'rust', 1], [-0.62, 0.95, 0.4, 0.4, 'scuff', 2], [0.62, 0.95, 0.4, 0.4, 'scuff', 3]] as const)
    p.decal({ kind, w, h, seed: first * 3 + k, strength: 0.85 }, s * 0.2938, y, z, (s * PI) / 2);
  // The pin goes right through, kept in by a plate let into its groove.
  p.add('runwaySteel', lying(0.088, 0.86, 28, 1).translate(-0.43, 1.07, 0), { wear: 1.4 });
  for (const s of [-1, 1]) {
    p.add('dispatchSteel', turn([[0.112, 0], [0.112, 0.03], [0.095, 0.045], [0.06, 0.047]], 26).rotateZ((-s * PI) / 2).translate(s * 0.335, 1.07, 0), { wear: 1.7 });
    p.add('railSteel', box(0.016, 0.045, 0.2, 0.004).translate(s * 0.39, 1.155, 0), { wear: 1.6 });
    for (const z of [-0.075, 0.075]) stud(p, 0.011, s * 0.398, 1.155, z, s);
  }
  return p;
}

function gearbox() {
  const p = new Part(), w = 0.33, h = 0.36, d = 0.52;
  p.add('dispatchSteel', box(w, h * 0.52, d, 0.022).translate(0, h * 0.26 + 0.03, 0), { shade: 1.25, wear: 1.6 });
  p.add('dispatchSteel', box(w * 0.94, h * 0.44, d * 0.94, 0.035).translate(0, h * 0.76, 0), { shade: 1.18, wear: 1.6 });
  p.add('dispatchSteel', box(w + 0.05, 0.036, d + 0.06, 0.008).translate(0, h * 0.53 + 0.02, 0), { shade: 1.3, wear: 1.8 });
  p.add('dispatchSteel', box(w + 0.05, 0.03, d + 0.06, 0.006).translate(0, 0.015, 0), { wear: 1.7 });
  for (let i = 0; i < 5; i++) bolt(p, 0.0115, -w / 2 - 0.008, h * 0.53 + 0.038, (i - 2) * 0.118);
  for (const z of [-0.2, -0.1, 0.1, 0.2]) {
    p.add('dispatchSteel', slab(-w / 2 - 0.016, w / 2 + 0.016, 0.03, h * 0.5, z - 0.009, z + 0.009, 0.004), { shade: 1.2, wear: 1.7 });
    p.add('dispatchSteel', slab(-w * 0.47 - 0.014, w * 0.47 + 0.014, h * 0.57, h * 0.93, z - 0.008, z + 0.008, 0.004), { shade: 1.15, wear: 1.7 });
  }
  // Bearing cover facing the walk, inspection lid on top.
  p.add('dispatchSteel', turn([[0.1, 0], [0.1, 0.016], [0.078, 0.03], [0, 0.033]], 28).rotateZ(PI / 2).translate(-w / 2 - 0.012, 0.19, 0), { wear: 1.7 });
  for (let i = 0; i < 6; i++) stud(p, 0.0085, -w / 2 - 0.028, 0.19 + 0.087 * cos(i * 1.047), 0.087 * sin(i * 1.047), -1);
  p.add('dispatchSteel', box(0.18, 0.018, 0.24, 0.006).translate(0, h + 0.008, 0.06), { wear: 1.5 });
  for (const x of [-0.07, 0.07]) for (const z of [-0.03, 0.15]) bolt(p, 0.0085, x, h + 0.017, z);
  p.add('brass', rod(0.016, 0.03, 6).translate(-0.08, h, -0.17));
  for (const s of [-1, 1]) p.add('dispatchSteel', turn([[0.075, 0], [0.075, 0.03], [0.055, 0.045], [0.035, 0.047]], 24).rotateX((s * PI) / 2).translate(0, 0.21, (s * d) / 2 - s * 0.01), { wear: 1.6 });
  return p;
}

export function craneTruck(index: number) {
  const p = new Part(), top = 2.4, low = 1.79;
  // Box beam: side plates, wide flanges, stiffeners with their bolts.
  p.add('craneOrange', slab(-0.37, 0.25, low, top - 0.07, -3.12, 3.12, 0.01), { slide: true, wear: 1 });
  p.add('dispatchSteel', slab(-0.52, 0.38, low - 0.085, low, -3.2, 3.2, 0.012), { wear: 1.7, frost: 0.05 });
  p.add('dispatchSteel', slab(-0.5, 0.36, top - 0.075, top, -3.2, 3.2, 0.012), { wear: 1.6, frost: 0.1 });
  for (const [k, z] of [-2.98, -2.72, -1.86, -1.46, 1.46, 1.86, 2.72, 2.98].entries())
    for (const s of [-1, 1]) {
      const x = s < 0 ? -0.37 : 0.25;
      p.add('craneOrange', slab(Math.min(x, x + s * 0.095), Math.max(x, x + s * 0.095), low + 0.002, top - 0.077, z - 0.017, z + 0.017, 0.005), { wear: 1.4, shade: 0.92 });
      p.add('craneOrange', slab(Math.min(x, x + s * 0.013), Math.max(x, x + s * 0.013), low + 0.004, top - 0.08, z + 0.02, z + 0.12, 0.003), { wear: 1.3 });
      if (s < 0) for (let i = 0; i < 5; i++) stud(p, 0.0145, x - 0.013, low + 0.07 + i * 0.1, z + 0.075 - 0.002 * k, -1);
    }
  // Inspection covers in their ring of screws; one plain, one with a hand grip.
  for (const [z, w, h] of [[-0.62, 0.62, 0.34], [0.62, 0.42, 0.3], [2.3, 0.44, 0.32], [-2.3, 0.44, 0.32]] as const) {
    p.add(z > 2 ? 'dispatchSteel' : 'craneOrange', box(0.014, h, w, 0.0055).translate(-0.378, 2.06, z), { wear: 1.8, shade: 1.08 });
    for (const a of [-1, 0, 1]) for (const c of [-1, 1]) stud(p, 0.008, -0.385, 2.06 + c * (h / 2 - 0.026), z + a * (w / 2 - 0.028), -1);
    p.decal({ kind: 'rust', w: w * 0.8, h: 0.3, seed: Math.round(z * 3 + 9), strength: 0.7 }, -0.3862, 1.94, z, -PI / 2);
  }
  p.decal({ kind: 'stencil', text: index ? 'B' : 'A', size: 0.3, color: 0xe7dfcf, worn: 0.25 }, -0.3705, 2.08, 1.16, -PI / 2);
  for (const z of [-2.5, -1.1, 0.1, 1.2, 2.5]) p.decal({ kind: 'drip', w: 0.5, h: 0.5, seed: Math.round(z + 5), strength: 0.65 }, -0.3706, 2.07, z, -PI / 2);
  // The sill hangs from the beam on two end posts and a saddle over each pin.
  p.add('dispatchSteel', slab(-0.45, 0.33, 1.215, 1.3, -2.92, 2.92, 0.012), { wear: 1.7 });
  for (const s of [-1, 1]) {
    for (const x of [-0.34, 0.2]) p.add('dispatchSteel', slab(x - 0.012, x + 0.012, 1.3, low - 0.08, s * 2.76 - 0.13, s * 2.76 + 0.13, 0.004), { wear: 1.6 });
    p.add('dispatchSteel', slab(-0.33, 0.19, 1.3, low - 0.08, s * 2.76 - 0.011, s * 2.76 + 0.011, 0.004), { wear: 1.4 });
    p.add('dispatchSteel', slab(-0.4, 0.26, 1.3, 1.322, s * 2.76 - 0.17, s * 2.76 + 0.17), { wear: 1.7 });
    for (const x of [-0.375, 0.235]) for (const z of [-0.14, 0.14]) bolt(p, 0.015, x, 1.322, s * 2.76 + z);
    p.add('dispatchSteel', plate([[-0.3, 1.33], [0.22, 1.33], [0.16, low - 0.08], [-0.24, low - 0.08]], 0.026, { back: true, c: 0.004 }).translate(0, 0, s * PIVOT + 0.013), { wear: 1.5 });
    for (const x of [-0.22, 0.14]) p.add('dispatchSteel', plate([[-0.14, 1.33], [0.14, 1.33], [0.05, low - 0.08], [-0.05, low - 0.08]], 0.02, { back: true, c: 0.004 }).rotateY(PI / 2).translate(x, 0, s * PIVOT), { wear: 1.5 });
    p.add('steel', slab(-0.34, 0.26, 1.3, 1.335, s * PIVOT - 0.17, s * PIVOT + 0.17), { wear: 1.5 });
    for (const x of [-0.31, 0.23]) for (const z of [-0.13, 0.13]) bolt(p, 0.016, x, 1.335, s * PIVOT + z);
    // Two lugs reach down either side of the arch's crown.
    for (const x of [-0.325, 0.325]) p.add('dispatchSteel', plate([[-0.17, 1.225], [-0.15, 1.07], [-0.09, 0.95], [0.09, 0.95], [0.15, 1.07], [0.17, 1.225]], 0.03, { back: true, c: 0.006 }).rotateY(PI / 2).translate(x - 0.004 + 0.015, 0, s * PIVOT), { wear: 1.6 });
    // Buffer on a bolted flange.
    const end = new Part();
    end.add('dispatchSteel', box(0.54, 0.5, 0.045, 0.02).translate(0, 0, 0.02), { wear: 1.7 });
    for (const x of [-0.21, 0.21]) for (const y of [-0.19, 0.19]) end.add('railSteel', rod(0.024, 0.03, 6).rotateX(PI / 2).translate(x, y, 0.04), { wear: 1.6 });
    end.add('dispatchSteel', turn([[0.22, 0], [0.22, 0.03], [0.185, 0.045], [0.185, 0.09]], 34).rotateX(PI / 2).translate(0, 0, 0.04), { wear: 1.5 });
    end.add('rubber', turn([[0.18, 0], [0.192, 0.02], [0.192, 0.17], [0.176, 0.2], [0.1, 0.212], [0, 0.214]], 34, { soft: true }).rotateX(PI / 2).translate(0, 0, 0.11), { shade: 1.25 });
    p.merge(end, -0.06, 2.06, s * 3.12, s > 0 ? 0 : PI);
    // Rail sweep: a shoe a finger's width off the head.
    p.add('dispatchSteel', slab(-0.1, 0.1, 0.32, 1.22, s * 2.86 - 0.022, s * 2.86 + 0.022, 0.006), { wear: 1.6 });
    p.add('rubber', slab(-0.13, 0.13, 0.02, 0.36, s * 2.89 - 0.02, s * 2.89 + 0.02, 0.006), { shade: 1.3 });
    p.merge(bogie(s < 0 ? 1 : 3), 0, 0, s * PIVOT);
    for (const dz of [s * PIVOT - AXLE, s * PIVOT + AXLE]) {
      const angle = Math.asin(dz / 32);
      p.merge(wheel(), 32 * (cos(angle) - 1), WHEEL, dz, -angle, dz * 1.9);
    }
  }
  // Drive line along the sill, all of it within reach of the catwalk. In its own frame: motor at -z, gearbox at +z.
  const x = -0.17, y = 1.505, q = new Part();
  q.add('dispatchSteel', slab(-0.19, 0.19, 1.3, 1.325, -1.0, 1.33, 0.006), { wear: 1.5 });
  q.merge(motor(0.152, 0.62, { paint: 'craneOrange', frost: 0, box: 2.2 }), 0, y, -0.29, 0, -PI / 2);
  for (let i = 0; i < 4; i++) q.add('black', turn([[0.03 + i * 0.024, 0], [0.042 + i * 0.024, 0.002]], 20).rotateX(-PI / 2).translate(0, y, -0.905 + i * 0.004));
  for (const z of [-0.42, -0.74]) q.add('craneOrange', slab(-0.17, 0.17, 1.325, 1.39, z - 0.035, z + 0.035, 0.008), { wear: 1.4 });
  // Brake: drum, two shoes on their levers, the spring rod over the top.
  q.add('cutSteel', rod(0.183, 0.12, 36).rotateX(PI / 2).translate(0, y, -0.21), { shade: 0.7, wear: 2 });
  for (const s of [-1, 1]) {
    q.add('dispatchSteel', turn([[0.186, 0], [0.206, 0], [0.206, 0.09], [0.186, 0.09]], 14, { from: s > 0 ? -0.62 : PI - 0.62, arc: 1.24 }).rotateX(PI / 2).translate(0, y, -0.195), { wear: 1.6 });
    q.add('steel', slab(s * 0.215 - 0.014, s * 0.215 + 0.014, 1.325, 1.695, -0.18, -0.12, 0.006), { wear: 1.6 });
  }
  q.add('railSteel', lying(0.0095, 0.5, 8, 1).translate(-0.25, 1.668, -0.15));
  q.merge(gearbox(), 0, 1.325, 0.33);
  const shaft = (z0: number, z1: number, r: number) => q.add('cutSteel', rod(r, z1 - z0, 20).rotateX(PI / 2).translate(0, 1.535, z0), { shade: 0.72, wear: 2 });
  shaft(-0.36, 0.1, 0.034);
  shaft(0.58, 1.3, 0.036);
  for (const z of [0.64, 1.1]) {
    q.add('steel', turn([[0.075, 0], [0.075, 0.03], [0.055, 0.034], [0.055, 0.075], [0.075, 0.079], [0.075, 0.11]], 26).rotateX(PI / 2).translate(0, 1.535, z), { wear: 1.8 });
    for (let i = 0; i < 6; i++) q.add('railSteel', rod(0.008, 0.02, 6).rotateX(PI / 2).translate(0.063 * cos(i * 1.047), 1.535 + 0.063 * sin(i * 1.047), z + 0.108));
  }
  // The shaft's far bearing carries the pinion case that drops to the wheels, on the wall's side.
  q.add('dispatchSteel', box(0.24, 0.3, 0.12, 0.02).translate(0, 1.45, 1.34), { wear: 1.6, shade: 1.2 });
  q.add('steel', slab(0, 0.6, 1.49, 1.58, 1.3, 1.38), { wear: 1.4 });
  p.merge(q, x, 0, 0);
  p.add('steel', slab(0.36, 0.52, 0.32, 1.62, 0.72, 1.36, 0.05), { wear: 1.4 });
  // Feeds: a junction box on the beam, armoured cable to the motor and the brake.
  p.add('dispatchSteel', box(0.09, 0.2, 0.15, 0.012).translate(-0.42, 2.02, -0.28), { wear: 1.5 });
  for (const h of [-0.08, 0.08]) for (const z of [-0.055, 0.055]) stud(p, 0.0065, -0.465, 2.02 + h, -0.28 + z, -1);
  p.add('dispatchSteel', rod(0.013, 0.26, 10).translate(-0.4, 2.12, -0.3));
  armoured(p, bent([[-0.42, 1.92, -0.31], [-0.53, 1.8, -0.27], [-0.54, 1.66, -0.2], [-0.45, 1.56, -0.5], [-0.31, 1.54, -0.56]], 0.12), 0.023);
  armoured(p, bent([[-0.44, 1.92, -0.25], [-0.47, 1.75, -0.22], [-0.45, 1.6, -0.16], [-0.39, 1.55, -0.15]], 0.09), 0.013);
  for (const z of [-1.0, 1.02]) p.add('dispatchSteel', tube(bent([[-0.39, 2.31, z], [-0.415, 2.31, z], [-0.415, 1.82, z], [-0.415, 1.75, z + 0.03]], 0.03), 0.014, 8));
  if (index) for (const z of [-2.2, 2.2]) {
    // A bulkhead lamp under the flange lights each pair of wheels.
    p.add('hullBlack', slab(-0.5, -0.41, 1.585, low - 0.085, z - 0.17, z + 0.17, 0.014), { wear: 1.5 });
    p.lens(box(0.05, 0.02, 0.27, 0.006).translate(-0.455, 1.578, z), 0xffc98c, 2);
    p.lamp(-1.35, 1.5, z * 0.86, 0xffdcb4, 5.5, 4.4);
  }
  // Bolts along both edges, weld beads where plate meets plate, and what eleven years of melt and frost left.
  for (let z = -2.55; z < 2.6; z += 0.3) {
    if (Math.abs(Math.abs(z) - PIVOT) > 0.2) bolt(p, 0.0125, -0.415, 1.3, z);
    bolt(p, 0.0125, -0.475, low, z + 0.06);
  }
  for (const y of [low + 0.004, top - 0.08]) p.add('dispatchSteel', tube([[-0.374, y, -3.1], [-0.374, y, 3.1]], 0.009, 5), { shade: 1.4 });
  for (const s of [-1, 1]) {
    for (const [z, w, k] of [[0.55, 0.9, 1], [1.75, 0.8, 2], [2.75, 0.5, 3]] as const) {
      p.decal({ kind: k % 2 ? 'drip' : 'rust', w, h: 0.08, seed: k + s, strength: 0.8 }, -0.5206, low - 0.042, s * z, -PI / 2);
      p.decal({ kind: k % 2 ? 'rust' : 'drip', w, h: 0.08, seed: k + s + 5, strength: 0.8 }, -0.4506, 1.257, s * z, -PI / 2);
    }
    fringe(p, [-0.5, low - 0.083, s * 0.35], [-0.5, low - 0.083, s * 1.35], { max: 0.17, seed: s + 4, density: 11, cover: 0.5 });
    fringe(p, [-0.43, 1.217, s * 2.05], [-0.43, 1.217, s * 2.9], { max: 0.2, seed: s + 9, density: 12, cover: 0.6 });
  }
  rime(p, [-0.512, low - 0.002, -3.1], [-0.512, low - 0.002, 3.1], { r: 0.016, seed: 5 + index, cover: 0.55 });
  rime(p, [-0.492, top, -3.1], [-0.492, top, 3.1], { r: 0.022, seed: 8 + index, cover: 0.7 });
  return p;
}
