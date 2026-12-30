// What the crane's driver worked with. Every piece stands in its own frame, +z toward whoever looks at it,
// except the chair, which faces +x.
import { Matrix4, Vector3 } from 'three';
import { Part, hash, type Paint } from '../kit/paint';
import { box, plate, rod, tube, turn, type V3 } from '../kit/shape';
import { bent, dense, fleece, soft } from './soft-shapes';

const { PI, sin, cos } = Math;
/** A disc or barrel lying toward +z. */
const face = (r: number, d: number, n = 16) => rod(r, d, n).rotateX(PI / 2);
const ringOf = (r: number, z: number, n = 24): V3[] => Array.from({ length: n + 1 }, (_, i) => [r * cos((i * 2 * PI) / n), r * sin((i * 2 * PI) / n), z]);
/** Hex head with a washer, standing on y = 0. */
export function bolt(p: Part, r: number, x: number, y: number, z: number, paint: Paint = 'railSteel') {
  p.add('steelDark', rod(r * 1.55, r * 0.35, 12).translate(x, y, z));
  p.add(paint, rod(r, r * 0.95, 6).translate(x, y + r * 0.3, z), { wear: 1.5 });
}
/** Armoured conduit: a ribbed skin with a collar at each end. */
export function armoured(p: Part, line: V3[], r: number, paint: Paint = 'galvDark') {
  let run = 0;
  const pts = dense(line, r * 0.42);
  for (let i = 1; i < pts.length; i++) run += new Vector3(...pts[i]).distanceTo(new Vector3(...pts[i - 1]));
  const turns = run / (r * 0.84);
  p.add(paint, tube(pts, (t) => r * (1 + 0.11 * cos(t * turns * PI * 2)), 10), { wear: 1.4 });
  for (const [a, c] of [
    [line[0], line[1]],
    [line[line.length - 1], line[line.length - 2]],
  ]) {
    const way = new Vector3(...c).sub(new Vector3(...a)).normalize();
    const at = (t: number) => new Vector3(...a).addScaledVector(way, t).toArray();
    p.add('railSteel', tube([at(-0.004), at(r * 1.7)], r * 1.42, 8, { caps: true }));
    p.add('steelDark', tube([at(r * 1.7), at(r * 2.3)], r * 1.24, 12, { caps: true }));
  }
}

function button(p: Part, x: number, y: number, z: number, paint: Paint, r = 0.018) {
  p.add('railSteel', turn([[r * 1.62, 0], [r * 1.62, 0.006], [r * 1.28, 0.012], [r * 1.12, 0.012]], 18).translate(x, y, z));
  p.add(paint, turn([[r * 1.1, 0.002], [r * 1.1, 0.019], [r * 0.98, 0.023], [0, 0.0235]], 18).translate(x, y, z), { shade: 0.72 });
}

function joystick(p: Part, x: number, y: number, z: number, lean: number) {
  const q = new Part(),
    boot: [number, number][] = [[0.079, 0]];
  for (let i = 0; i < 6; i++) boot.push([0.076 - i * 0.0098, 0.008 + i * 0.019], [0.062 - i * 0.0088, 0.018 + i * 0.019]);
  q.add('rubber', turn(boot, 26, { soft: true }));
  q.add('steelDark', turn([[0.093, -0.004], [0.093, 0.006], [0.074, 0.01]], 26));
  q.add('railSteel', rod(0.011, 0.13, 12).translate(0, 0.105, 0));
  q.add('hullBlack', turn([[0.012, 0.18], [0.022, 0.186], [0.026, 0.205], [0.025, 0.238], [0.031, 0.258], [0.03, 0.281], [0.02, 0.295], [0, 0.299]], 20, { soft: true }), { wear: 1.3 });
  q.add('red', rod(0.0085, 0.008, 12).translate(0.004, 0.296, 0));
  p.merge(q, x, y, z, 0, 0, lean);
}

/** The driver's seat: a heavy swivel chair with the controls on its arms. */
export function driverSeat() {
  const p = new Part();
  p.add('hullBlack', turn([[0.345, 0], [0.345, 0.03], [0.325, 0.045], [0.235, 0.053], [0.222, 0.075], [0.215, 0.148], [0.19, 0.166], [0, 0.166]], 40), { wear: 1.6 });
  for (let i = 0; i < 10; i++) {
    const a = (i * PI) / 5 + 0.2;
    bolt(p, 0.018, 0.284 * cos(a), 0.049, 0.284 * sin(a));
  }
  p.add('steelDark', turn([[0.152, 0.16], [0.152, 0.235], [0.17, 0.24], [0.17, 0.272], [0.14, 0.285], [0.12, 0.38]], 30));
  for (let i = 0; i < 12; i++) p.add('hullBlack', box(0.02, 0.066, 0.014, 0.003).translate(0.156, 0.198, 0).rotateY((i * PI) / 6));
  p.add('steelDark', box(0.42, 0.065, 0.5, 0.012).translate(-0.02, 0.405, 0));
  for (const z of [-0.2, 0.2]) p.add('steel', box(0.5, 0.034, 0.05, 0.006).translate(0.01, 0.448, z));
  p.add('railSteel', tube(bent([[0.18, 0.4, -0.12], [0.29, 0.4, -0.12], [0.29, 0.4, 0.12], [0.18, 0.4, 0.12]], 0.05), 0.011, 8));
  // Cushion worn hollow, its piping split at the front.
  const vinyl = (at: Vector3) => 0.44 + 0.1 * sin(at.x * 21 + at.z * 13) * sin(at.z * 17 - at.x * 9 + 1);
  p.add('dispatchHide', soft(0.56, 0.17, 0.55, { firm: 5, dent: (at, n) => (n.y > 0.4 ? -0.034 * Math.exp(-16 * (at.x + 0.05) ** 2 - 15 * at.z ** 2) : 0), shade: vinyl }).translate(0.02, 0.535, 0));
  p.add('leatherDark', tube(Array.from({ length: 49 }, (_, i): V3 => {
    const a = (i * PI) / 24, k = 1 / (cos(a) ** 6 + sin(a) ** 6) ** (1 / 6);
    return [0.02 + 0.277 * k * cos(a), 0.545, 0.272 * k * sin(a)];
  }), 0.006, 6));
  const back = new Part();
  // y up the back from its hinge, +x toward the driver.
  back.add('dispatchHide', soft(0.15, 0.72, 0.54, { firm: 5, shade: vinyl, dent: (at, n) => (n.x > 0.4 ? -0.02 * Math.exp(-14 * at.z ** 2 - 9 * (at.y + 0.1) ** 2) : 0) }).translate(0.045, 0.4, 0));
  back.add('hullBlack', soft(0.088, 0.76, 0.565, { firm: 9 }).translate(-0.045, 0.4, 0), { wear: 1.5 });
  back.add('dispatchHide', soft(0.05, 0.62, 0.45, { firm: 9, shade: (at) => 1.05 * vinyl(at) }).translate(-0.079, 0.37, 0));
  back.add('leatherDark', tube(bent([[-0.1, 0.09, -0.2], [-0.1, 0.655, -0.2], [-0.1, 0.655, 0.2], [-0.1, 0.09, 0.2], [-0.1, 0.09, -0.2]], 0.04), 0.0042, 5));
  back.add('dispatchHide', soft(0.16, 0.2, 0.4, { firm: 4, shade: vinyl }).translate(0.01, 0.87, 0));
  back.add('hullBlack', soft(0.07, 0.17, 0.33, { firm: 8 }).translate(-0.068, 0.87, 0));
  for (const z of [-0.09, 0.09]) back.add('railSteel', rod(0.013, 0.12, 10).translate(-0.025, 0.71, z));
  // The hide has cracked where the frame bears on it.
  for (let i = 0; i < 26; i++) {
    let y = 0.12 + 0.5 * hash(i, 2),
      z = 0.38 * (hash(i, 5) - 0.5);
    let a = hash(i, 9) * 6.28;
    const line: V3[] = [];
    for (let j = 0; j < 6; j++) {
      line.push([-0.1045, y, z]);
      a += 1.5 * (hash(i, j, 4) - 0.5);
      y = Math.min(0.64, Math.max(0.1, y + 0.021 * sin(a)));
      z = Math.min(0.19, Math.max(-0.19, z + 0.021 * cos(a)));
    }
    back.add('leather', tube(line, 0.0012, 4), { shadow: false });
  }
  // Two strips of tape over the worst split, one round the headrest.
  const strip = (w: number, y: number, z: number, turned: number) =>
    back.add('aluminium', box(0.0035, 0.052, w, 0.001).rotateX(turned).translate(-0.1065 - 0.0012 * Math.abs(turned), y, z), { shade: 0.86 });
  strip(0.235, 0.33, -0.03, 0.24);
  strip(0.17, 0.318, -0.055, -1.32);
  back.add('aluminium', box(0.004, 0.15, 0.058, 0.001).rotateX(0.13).translate(-0.106, 0.875, 0.1), { shade: 0.9 });
  // A sheepskin over the back, hanging down the side the door is on.
  const lies = (at: Vector3) => {
    const edge = 0.03 * sin(at.z * 33 + at.y * 9);
    return at.x > -0.028 + edge * 0.6 || (at.y > 0.36 + edge && at.x > -0.115);
  };
  back.add('jacket', soft(0.24, 1.02, 0.6, { firm: 6, dent: (at) => (lies(at) ? -0.004 : -0.034), shade: () => 0.52 }).translate(0.018, 0.5, 0));
  back.add('jacket', fleece(0.24, 1.02, 0.6, 6, lies, 9500).translate(0.018, 0.5, 0), { shadow: false, shade: 0.6 });
  for (const s of [-1, 1]) {
    p.add('hullBlack', turn([[0, 0], [0.082, 0], [0.086, 0.012], [0.086, 0.03], [0.07, 0.043], [0, 0.043]], 24).rotateX((s * PI) / 2).translate(-0.27, 0.53, s * 0.262));
    p.add('railSteel', rod(0.022, 0.02, 6).rotateX((s * PI) / 2).translate(-0.27, 0.53, s * 0.302));
  }
  p.merge(back, -0.25, 0.48, 0, 0, 0, 0.13);
  for (const s of [-1, 1]) p.merge(armrest(s), 0.1, 0, s * 0.43);
  // Control leads run down the back of the pedestal and through the floor.
  for (const [i, z] of [-0.085, 0, 0.085].entries()) {
    p.add('steelDark', box(0.05, 0.06, 0.052, 0.008).translate(-0.262, 0.4, z - 0.1));
    armoured(p, bent([[-0.29, 0.4, z - 0.1], [-0.345 - 0.02 * i, 0.37, z - 0.1], [-0.4 - 0.012 * i, 0.16, z * 0.8 - 0.05], [-0.41, 0.03, z * 0.7 - 0.02]], 0.09), 0.017, i === 1 ? 'steel' : 'galvDark');
  }
  p.add('steelDark', box(0.1, 0.03, 0.22, 0.008).translate(-0.41, 0.018, -0.02));
  return p;
}

function armrest(side: number) {
  const p = new Part();
  p.add('craneOrange', box(0.68, 0.16, 0.245, 0.022).translate(0, 0.665, 0), { wear: 1.4, slide: true });
  p.add('dispatchSteel', box(0.665, 0.018, 0.232, 0.006).translate(0, 0.752, 0), { wear: 1.5 });
  p.add('hullBlack', box(0.4, 0.2, 0.19, 0.022).translate(-0.02, 0.495, side * 0.006));
  p.add('steelDark', box(0.09, 0.07, 0.24, 0.01).translate(-0.13, 0.43, -side * 0.13));
  for (const x of [-0.31, 0.31]) for (const z of [-0.093, 0.093]) p.add('railSteel', rod(0.0085, 0.006, 8).translate(x, 0.76, z));
  for (const x of [-0.29, 0.29]) for (const y of [0.61, 0.72]) p.add('railSteel', face(0.0085, 0.006, 8).rotateY(side > 0 ? 0 : PI).translate(x, y, side * 0.122));
  joystick(p, 0.14, 0.761, 0, side * 0.09);
  const row: Paint[] = side < 0 ? ['pipeRed', 'pipeYellow', 'tubeGreen', 'pipeRed', 'pipeYellow', 'tubeGreen'] : ['pipeYellow', 'pipeRed', 'pvcBlue', 'tubeGreen', 'pipeRed', 'pvcGrey'];
  for (const [i, paint] of row.entries()) button(p, -0.02 - Math.floor(i / 2) * 0.083, 0.761, (i % 2 ? 1 : -1) * 0.058, paint, i === 3 ? 0.024 : 0.017);
  button(p, 0.285, 0.761, -0.055, 'pipeYellow', 0.013);
  button(p, 0.285, 0.761, 0.02, 'tubeGreen', 0.013);
  if (side > 0) return p;
  // The key is still in it.
  const q = new Part();
  q.add('steelDark', box(0.105, 0.105, 0.012, 0.012));
  q.add('railSteel', turn([[0.041, 0], [0.041, 0.016], [0.031, 0.026], [0.024, 0.027], [0.024, 0.02], [0, 0.02]], 24).rotateX(PI / 2).translate(0, 0, 0.005), { wear: 1.5 });
  q.add('brass', box(0.004, 0.03, 0.052, 0.001).translate(0, 0, 0.045));
  q.add('brass', turn([[0.02, -0.002], [0.02, 0.002], [0.008, 0.002], [0.008, -0.002]], 18).rotateZ(PI / 2).translate(0, 0, 0.078));
  q.add('railSteel', tube(ringOf(0.017, 0).map(([x, y]): V3 => [x * 0.3, y - 0.016, 0.082 + x]), 0.0018, 5));
  q.add('brass', box(0.026, 0.074, 0.003, 0.001).rotateZ(0.09).translate(0.001, -0.068, 0.082));
  q.decal({ kind: 'stencil', text: '07', size: 0.022, color: 0x2a2118 }, 0.002, -0.071, 0.084);
  return p.merge(q, -0.343, 0.665, -0.02, -PI / 2);
}

/** Four instruments on a stand, each with a job of its own. `foot` is how far below the case the floor lies. */
export function gaugeStand(foot: number) {
  const p = new Part(), w = 1.04;
  p.add('dispatchSteel', box(w, 0.265, 0.085, 0.022), { wear: 1.7 });
  p.add('hullBlack', box(w - 0.05, 0.215, 0.02, 0.012).translate(0, 0, 0.038), { wear: 1.3 });
  for (const [i, d] of ([['t', 60, 0.71], ['m', 20, 0.29], ['A', 400, 0.02], ['K', 1800, 0.13]] as const).entries()) {
    const x = (i - 1.5) * 0.25;
    p.add('railSteel', turn([[0.112, 0], [0.112, 0.022], [0.104, 0.031], [0.096, 0.031], [0.093, 0.014]], 34).rotateX(PI / 2).translate(x, 0, 0.045), { wear: 1.6 });
    p.add('cream', face(0.096, 0.009, 32).translate(x, 0, 0.046), { shade: 0.5 });
    p.decal({ kind: 'dial', unit: d[0], max: d[1], at: d[2], w: 0.186 }, x, 0, 0.0565);
    for (const s of [-1, 1]) p.add('railSteel', face(0.006, 0.005, 8).translate(x + 0.108 * s, 0.108, 0.047));
  }
  for (const x of [-0.5, 0.5]) for (const y of [-0.105, 0.105]) p.add('railSteel', face(0.0095, 0.008, 6).translate(x, y, 0.042));
  p.add('steelDark', box(0.17, 0.12, 0.06, 0.012).translate(0.02, -0.02, -0.07));
  p.add('steel', box(0.075, foot - 0.1, 0.075, 0.008).translate(0.02, -foot / 2 + 0.05, -0.12));
  p.add('steelDark', box(0.21, 0.022, 0.21, 0.006).translate(0.02, -foot + 0.011, -0.12));
  for (const x of [-0.07, 0.07]) for (const z of [-0.07, 0.07]) bolt(p, 0.011, 0.02 + x, -foot + 0.022, -0.12 + z);
  armoured(p, bent([[0.15, -0.12, -0.02], [0.15, -0.26, -0.05], [0.1, -0.42, -0.1], [0.1, -foot + 0.02, -0.1]], 0.08), 0.013);
  return p;
}

/** Let into the wall, its door swung right back. The frame's face is z = 0, the foot y = 0, hinged on the right. */
export function electrics(w = 0.44, h = 1.74) {
  const p = new Part(), d = 0.27;
  p.add('dispatchSteel', box(w, h, 0.02, 0.004).translate(0, h / 2, -d));
  for (const s of [-1, 1]) p.add('dispatchSteel', box(0.022, h, d + 0.05, 0.004).translate((s * (w + 0.02)) / 2, h / 2, -d / 2 + 0.025), { wear: 1.5 });
  for (const y of [0.012, 0.6, h - 0.012]) p.add('dispatchSteel', box(w + 0.02, 0.024, d + 0.05, 0.004).translate(0, y, -d / 2 + 0.025), { wear: 1.4 });
  // Below: a shut door for the resistors, with its louvres.
  p.add('dispatchSteel', box(w - 0.02, 0.565, 0.02, 0.006, { border: 0.2 }).translate(0, 0.306, 0.028), { shade: 1.14 });
  for (let i = 0; i < 6; i++) {
    p.add('black', box(w * 0.55, 0.012, 0.006, 0.001).translate(0, 0.1 + i * 0.032, 0.039));
    p.add('dispatchSteel', box(w * 0.56, 0.009, 0.02, 0.003).rotateX(0.5).translate(0, 0.112 + i * 0.032, 0.044));
  }
  p.decal({ kind: 'warning', title: 'DANGER', text: '400 V INSIDE', w: 0.16, h: 0.105 }, 0, 0.44, 0.039);
  p.add('hullBlack', box(0.024, 0.09, 0.018, 0.005).translate(-w / 2 + 0.05, 0.35, 0.044));
  // Above: four rails of breakers and the looms between them.
  const wires: Paint[] = ['pipeRed', 'tubeOrange', 'rubber', 'cream', 'black', 'tubeAmber'];
  for (let row = 0; row < 4; row++) {
    const y = 0.75 + row * 0.27;
    p.add('railSteel', box(w - 0.03, 0.035, 0.012, 0.003).translate(0, y, -d + 0.03));
    for (let i = 0; i < 9; i++) {
      const x = (i - 4) * 0.042, off = hash(row, i) < 0.17;
      p.add(row === 2 ? 'dispatchCream' : 'cream', box(0.039, 0.092, 0.072, 0.004).translate(x, y, -d + 0.066), { shade: 0.82 + 0.2 * hash(i, row, 3) });
      p.add('black', box(0.02, 0.034, 0.01, 0.002).translate(x, y, -d + 0.102));
      p.add(off ? 'red' : 'black', box(0.015, 0.013, 0.02, 0.003).translate(x, y + (off ? -0.011 : 0.011), -d + 0.112));
      const c = wires[(i * 5 + row) % 6], sway = 0.02 * (hash(i, row, 7) - 0.5);
      p.add(c, tube(bent([[x, y + 0.046, -d + 0.066], [x + sway, y + 0.1, -d + 0.105 + sway], [x * 0.94 - sway, y + 0.165, -d + 0.1], [x, y + 0.224, -d + 0.066]], 0.03, 3), 0.0054, 5), { shadow: false });
    }
    p.decal({ kind: 'stencil', text: 'F' + (11 + row), size: 0.028, color: 0xd9d2bf }, -w / 2 + 0.036, y + 0.067, -d + 0.013);
  }
  for (const s of [-1, 1]) p.add('rubber', tube(bent([[s * 0.17, 0.62, -d + 0.05], [s * 0.185, 0.8, -d + 0.13], [s * 0.18, 1.5, -d + 0.12], [s * 0.17, h, -d + 0.09]], 0.08), 0.013, 7));
  // The door hangs off the right-hand jamb.
  const leaf = new Part(), high = h - 0.62;
  leaf.add('dispatchSteel', box(w, high, 0.018, 0.005).translate(w / 2, high / 2, 0), { shade: 1.08, wear: 1.7 });
  leaf.add('dispatchSteel', box(w - 0.08, high - 0.1, 0.012, 0.005, { border: 0.18 }).translate(w / 2, high / 2, 0.012), { shade: 1.2 });
  leaf.add('cream', box(0.21, 0.28, 0.003, 0).rotateZ(0.02).translate(w / 2 - 0.02, high * 0.62, 0.021));
  for (let i = 0; i < 9; i++) leaf.add('black', box(0.05 + 0.11 * hash(i, 4), 0.0035, 0.001, 0).translate(w / 2 - 0.075 + 0.02 * hash(i, 8), high * 0.62 + 0.1 - i * 0.024, 0.0232));
  for (let i = 0; i < 5; i++) leaf.add('black', box(w * 0.4, 0.01, 0.004, 0.001).translate(w / 2, 0.1 + i * 0.03, 0.0195));
  leaf.add('railSteel', box(0.03, 0.1, 0.028, 0.006).translate(w - 0.04, high * 0.5, 0.024));
  for (const y of [0.12, high / 2, high - 0.12]) leaf.add('railSteel', rod(0.012, 0.09, 10).translate(0, y - 0.045, 0.008));
  return p.merge(leaf, w / 2 + 0.012, 0.61, 0.05, -0.34);
}

/** Bracketed to the wall at its middle: hose clipped, pin in, label rubbed. The bottle stands on y = 0. */
export function extinguisher() {
  const p = new Part(), z = 0.105;
  p.add('fireOxide', turn([[0, 0.006], [0.066, 0.004], [0.081, 0.02], [0.081, 0.36], [0.074, 0.396], [0.05, 0.425], [0.031, 0.437]], 34, { soft: true }).translate(0, 0, z), { shade: 1.55, wear: 1.2 });
  p.add('hullBlack', turn([[0.0825, 0.01], [0.0825, 0.035]], 30).translate(0, 0, z));
  p.add('brass', turn([[0.029, 0.43], [0.029, 0.452], [0.022, 0.458], [0.022, 0.48], [0, 0.48]], 16).translate(0, 0, z));
  p.add('railSteel', box(0.044, 0.034, 0.07, 0.007).translate(0, 0.487, z + 0.006));
  p.add('railSteel', box(0.03, 0.009, 0.17, 0.003).rotateX(-0.42).translate(0, 0.54, z + 0.07));
  p.add('railSteel', box(0.026, 0.009, 0.14, 0.003).rotateX(-0.05).translate(0, 0.497, z + 0.088));
  p.add('railSteel', tube(ringOf(0.021, 0).map(([x, y]): V3 => [0.034, 0.503 + y, z + x + 0.01]), 0.0021, 5));
  p.add('cream', face(0.019, 0.012, 18).translate(-0.006, 0.462, z + 0.026));
  p.add('rubber', tube(bent([[-0.024, 0.485, z], [-0.1, 0.49, z + 0.01], [-0.113, 0.36, z + 0.02], [-0.108, 0.14, z + 0.02], [-0.103, 0.08, z + 0.02]], 0.05), 0.0105, 9));
  p.add('hullBlack', turn([[0.013, 0], [0.019, 0.01], [0.013, 0.07], [0.011, 0.09]], 14).translate(-0.103, 0.01, z + 0.02));
  p.add('cream', turn([[0.0822, 0.14], [0.0822, 0.29]], 22, { from: -0.95, arc: 1.9 }).rotateY(-PI / 2).translate(0, 0, z), { shade: 0.86 });
  for (let i = 0; i < 6; i++) p.add('black', box(0.066 - (i % 3) * 0.013, 0.004, 0.0015, 0).translate(-0.004, 0.27 - i * 0.02, z + 0.0826));
  for (const y of [0.11, 0.33]) {
    p.add('railSteel', turn([[0.086, y], [0.086, y + 0.024], [0.0835, y + 0.024], [0.0835, y]], 26).translate(0, 0, z));
    p.add('railSteel', box(0.03, 0.03, 0.03, 0.004).translate(0.03, y + 0.012, z + 0.085));
    p.add('steelDark', box(0.1, 0.05, 0.03, 0.005).translate(0, y + 0.012, 0.014));
  }
  return p;
}

/** Hung from y = 0, caged, still burning. */
export function cagedLamp() {
  const p = new Part();
  p.add('steelDark', turn([[0, -0.028], [0.12, -0.028], [0.15, -0.024], [0.158, 0]], 34));
  p.add('galvDark', turn([[0.1, -0.074], [0.128, -0.07], [0.135, -0.052], [0.135, -0.03], [0.12, -0.026]], 34), { wear: 1.5 });
  for (let i = 0; i < 4; i++) p.add('railSteel', rod(0.012, 0.012, 6).translate(0.14, -0.036, 0).rotateY((i * PI) / 2 + 0.4));
  p.lens(turn([[0, -0.196], [0.05, -0.19], [0.082, -0.17], [0.096, -0.135], [0.098, -0.07]], 26, { soft: true }), 0xffa236, 2.1);
  for (const [r, y] of [[0.117, -0.088], [0.117, -0.135], [0.096, -0.178]] as const) p.add('steelDark', tube(ringOf(r, 0, 28).map(([x, z]): V3 => [x, y, z]), 0.0052, 6));
  for (let i = 0; i < 8; i++) {
    const a = (i * PI) / 4 + 0.2, at = (r: number, y: number): V3 => [r * cos(a), y, r * sin(a)];
    p.add('steelDark', tube(bent([at(0.121, -0.06), at(0.121, -0.15), at(0.088, -0.206), at(0.02, -0.215)], 0.04, 4), 0.0052, 6));
  }
  return p;
}

/** A desk fan on a wall arm. Its hub is the origin and it blows along +z. */
export function fan() {
  const p = new Part(), r = 0.21;
  for (const [k, z] of [[1, 0.035], [1, -0.035], [0.74, 0.066], [0.42, 0.076]] as const) p.add('steelDark', tube(ringOf(r * k, z, 34), k === 1 ? 0.0052 : 0.0032, 6));
  for (let i = 0; i < 26; i++) {
    const a = (i * 2 * PI) / 26, at = (k: number, z: number): V3 => [r * k * cos(a), r * k * sin(a), z];
    p.add('steelDark', tube([at(0.17, 0.079), at(0.42, 0.078), at(0.74, 0.067), at(0.96, 0.045), at(1.004, 0.02), at(1.004, -0.02), at(0.95, -0.05), at(0.3, -0.075)], 0.0021, 4), { shadow: false });
  }
  p.add('dispatchSteel', turn([[0, 0.088], [0.03, 0.087], [0.04, 0.078], [0.04, 0.07]], 20, { soft: true }).rotateX(PI / 2));
  for (let i = 0; i < 4; i++)
    p.add('aluminiumDark', plate([[-0.028, 0.03], [0.034, 0.03], [0.085, 0.12], [0.07, 0.178], [0.01, 0.187], [-0.045, 0.14]], 0.003, { back: true, c: 0 }).rotateY(0.42).rotateZ((i * PI) / 2 + 0.3), { shade: 0.85 });
  p.add('hullBlack', turn([[0, -0.2], [0.045, -0.196], [0.06, -0.175], [0.062, -0.09], [0.05, -0.065], [0, -0.06]], 24, { soft: true }).rotateX(PI / 2));
  for (let i = 0; i < 5; i++) p.add('black', box(0.05, 0.004, 0.006, 0).translate(0, 0.061, -0.115 - i * 0.012));
  return p;
}

/** Drawn on card and taped up: four signals a slinger makes with one hand. No words. */
export function signalsCard() {
  const p = new Part(), w = 0.36, h = 0.47;
  p.add('cream', box(w, h, 0.003, 0), { shade: 0.93 });
  p.decal({ kind: 'bloom', w: 0.3, h: 0.3, seed: 1, strength: 0.4, color: 0x6b4a24 }, 0.06, -0.1, 0.0015);
  const ink = (line: [number, number][], x: number, y: number, k: number, mirror = 1) =>
    p.add('black', tube(line.map(([u, v]): V3 => [x + u * k * mirror, y + v * k, 0.0035]), 0.0017, 4), { shadow: false });
  ink([[-1, 1.33], [1, 1.33], [1, -1.33], [-1, -1.33], [-1, 1.33]], 0, 0, 0.162);
  ink([[0, 1.33], [0, -1.33]], 0, 0, 0.162);
  ink([[-1, 0], [1, 0]], 0, 0, 0.162);
  const palm: [number, number][] = [[-0.3, -1], [-0.34, -0.42], [-0.72, 0.02], [-0.66, 0.16], [-0.34, -0.02], [-0.36, 0.72], [-0.27, 0.8], [-0.18, 0.72], [-0.15, 0.2], [-0.12, 0.92], [-0.02, 1], [0.06, 0.92], [0.07, 0.22], [0.14, 0.84], [0.23, 0.9], [0.31, 0.82], [0.27, 0.16], [0.38, 0.58], [0.47, 0.6], [0.53, 0.5], [0.44, -0.3], [0.32, -0.55], [0.32, -1], [-0.3, -1]];
  const point: [number, number][] = [[-1, 0.34], [-0.45, 0.4], [0, 0.44], [0.86, 0.36], [0.94, 0.26], [0.86, 0.16], [0.16, 0.16], [0.24, 0.04], [0.16, -0.08], [0.18, -0.22], [0.08, -0.3], [0.06, -0.42], [-0.08, -0.48], [-0.5, -0.4], [-1, -0.36], [-1, 0.34]];
  const cuff = (x: number, y: number) => ink([[-0.4, -0.78], [0.42, -0.78]], x, y, 0.062);
  ink(palm, -0.082, 0.112, 0.062); cuff(-0.082, 0.112);
  ink(point, 0.082, 0.112, 0.064, -1);
  ink(palm, -0.076, -0.104, 0.056); cuff(-0.076, -0.104);
  ink([[-0.84, -0.5], [-1.02, 0.1], [-0.84, 0.66]], -0.076, -0.104, 0.056);
  ink([[-1.02, 0.42], [-0.84, 0.66], [-0.66, 0.44]], -0.076, -0.104, 0.056);
  ink(palm, 0.09, -0.104, 0.056, -1); cuff(0.09, -0.104);
  for (const x of [-0.92, 0.94]) ink([[x, -0.2], [x, 0.4]], 0.09, -0.104, 0.05);
  for (const x of [-1, 1]) for (const y of [-1, 1])
    p.add('dispatchCream', box(0.095, 0.034, 0.002, 0).rotateZ(-x * y * 0.72 + 0.1 * x).translate(x * w * 0.485, y * h * 0.485, 0.0045), { shade: 1.12, shadow: false });
  return p;
}

/** Fist microphone on its hook, with a curled lead. */
export function handset() {
  const p = new Part();
  p.add('steelDark', box(0.15, 0.24, 0.022, 0.012).translate(0.02, 0, 0.011), { wear: 1.4 });
  for (const y of [-0.1, 0.1]) p.add('railSteel', face(0.008, 0.006, 6).translate(0.075, y, 0.022));
  p.add('railSteel', box(0.05, 0.02, 0.03, 0.004).translate(0, 0.045, 0.035));
  p.add('hullBlack', soft(0.092, 0.165, 0.056, { firm: 5 }).translate(0, 0, 0.066), { wear: 1.2 });
  for (let i = 0; i < 6; i++) p.add('black', box(0.052, 0.0055, 0.004, 0.001).translate(0, 0.052 - i * 0.012, 0.094));
  p.add('steel', turn([[0, 0.006], [0.019, 0.005], [0.021, 0]], 16, { soft: true }).rotateX(PI / 2).translate(0, -0.036, 0.0925));
  p.add('rubber', box(0.012, 0.075, 0.032, 0.005).translate(-0.048, 0.005, 0.066));
  const lead = bent([[0, -0.085, 0.066], [0.004, -0.17, 0.085], [-0.015, -0.34, 0.085], [0.05, -0.43, 0.07], [0.105, -0.33, 0.05], [0.09, -0.2, 0.03], [0.075, -0.08, 0.026]], 0.07, 10), path: V3[] = [];
  const line = dense(lead, 0.0021);
  for (let i = 0; i < line.length; i++) {
    const a = i * 0.78, k = Math.min(1, i / 24, (line.length - 1 - i) / 24) * 0.0115;
    path.push([line[i][0] + k * cos(a), line[i][1] + k * 0.45 * sin(a * 0.5 + 1), line[i][2] + k * sin(a)]);
  }
  p.add('rubber', tube(path, 0.0036, 5), { shadow: false });
  return p;
}

export function flask() {
  const p = new Part();
  p.add('stainless', turn([[0, 0], [0.05, 0], [0.053, 0.008], [0.053, 0.205], [0.047, 0.232], [0.041, 0.24]], 30, { soft: true }), { wear: 1.8 });
  for (const y of [0.026, 0.19]) p.add('steelDark', turn([[0.0538, y], [0.0538, y + 0.008]], 28));
  p.add('stainless', turn([[0.044, 0.238], [0.045, 0.244], [0.043, 0.302], [0.038, 0.31], [0, 0.311]], 28), { shade: 0.8, wear: 2 });
  p.add('railSteel', tube(bent([[0.052, 0.06, 0], [0.09, 0.064, 0], [0.09, 0.172, 0], [0.052, 0.176, 0]], 0.03), 0.0055, 7));
  return p;
}
export function tinMug() {
  const p = new Part();
  p.add('stainless', turn([[0, 0.002], [0.041, 0], [0.044, 0.006], [0.044, 0.096], [0.0465, 0.1], [0.044, 0.103], [0.041, 0.097], [0.041, 0.016], [0, 0.012]], 28), { wear: 1.8 });
  p.add('leatherDark', turn([[0.041, 0.03], [0, 0.031]], 24), { shade: 0.5, wet: 1 });
  p.add('stainless', tube(bent([[0.042, 0.08, 0], [0.082, 0.08, 0], [0.076, 0.03, 0], [0.042, 0.022, 0]], 0.025), 0.0052, 7));
  return p;
}
/** A leather work glove lying palm down, fingers along +x. */
export function glove(seed: number) {
  const p = new Part(), paint: Paint = seed % 2 ? 'leather' : 'quiltTan';
  const tone = (at: Vector3) => 0.8 + 0.24 * sin(at.x * 60 + seed) * sin(at.z * 70);
  p.add(paint, soft(0.12, 0.042, 0.1, { firm: 3.4, shade: tone, dent: (at) => 0.004 * sin(at.x * 90 + at.z * 40) }).translate(0, 0.021, 0));
  p.add(paint, soft(0.1, 0.05, 0.112, { firm: 4, shade: (at) => 0.7 * tone(at), dent: (at) => 0.005 * sin(at.z * 95) }).translate(-0.085, 0.025, 0));
  p.add('leatherDark', tube(bent([[-0.045, 0.047, -0.05], [-0.045, 0.049, 0.05]], 0.01), 0.0022, 4));
  for (let i = 0; i < 4; i++) {
    const z = -0.037 + i * 0.0245, long = [0.066, 0.083, 0.079, 0.055][i], curl = 0.008 + 0.016 * hash(seed, i);
    p.add(paint, tube(bent([[0.035, 0.024, z], [0.075, 0.032, z * 1.12], [0.06 + long * 0.62, 0.028, z * 1.2], [0.045 + long, curl, z * 1.24]], 0.03), (t) => 0.0128 * Math.sqrt(Math.max(0.05, 1 - t ** 9)) * (1 + 0.07 * sin(t * 25 + i)), 9, { caps: true }));
  }
  p.add(paint, tube(bent([[-0.03, 0.022, 0.035], [0.015, 0.026, 0.074], [0.05, 0.016, 0.084]], 0.03), (t) => 0.0145 * Math.sqrt(Math.max(0.05, 1 - t ** 8)), 9, { caps: true }));
  return p;
}

/** The plate every freight button in the hall wears: a little shutter in relief over the button's place. It lies flat,
 * its head toward -x. */
export function doorPlate() {
  const p = new Part();
  p.add('dispatchSteel', box(0.56, 0.045, 0.5, 0.018).translate(0, -0.022, 0), { wear: 1.9 });
  for (const a of [-1, 1]) for (const c of [-1, 1]) bolt(p, 0.013, a * 0.243, -0.002, c * 0.212);
  // Door frame, roller box and slats, half raised over a dark opening.
  p.add('hullBlack', box(0.2, 0.006, 0.28, 0.002).translate(-0.12, 0.002, 0));
  for (const s of [-1, 1]) p.add('railSteel', box(0.21, 0.014, 0.018, 0.004).translate(-0.118, 0.006, s * 0.143), { wear: 1.8 });
  p.add('railSteel', box(0.032, 0.018, 0.33, 0.005).translate(-0.226, 0.008, 0), { wear: 1.8 });
  p.add('railSteel', box(0.012, 0.01, 0.34, 0.003).translate(-0.012, 0.005, 0), { wear: 1.8 });
  for (let i = 0; i < 5; i++) p.add('railSteel', box(0.019, 0.016, 0.262, 0.004).translate(-0.194 + i * 0.0235, 0.006, 0), { shade: 0.9, wear: 1.9 });
  return p;
}

/** The button box, bolted to a wall at z = 0 with its foot at y = 0. Its face leans back so that a hand falls on it. */
export const LEAN = 0.42;
export function buttonBox(height: number, whole = true) {
  const p = new Part(), w = 0.52, rise = 0.54, low = 0.36, high = low - rise * Math.tan(LEAN), y0 = height - rise / 2;
  const side = plate([[0, y0], [low, y0], [high, y0 + rise], [0, y0 + rise]], w - 0.02, { back: true, c: 0.004 });
  p.add('craneOrange', side.rotateY(-PI / 2).translate(-w / 2 + 0.01, 0, 0), { wear: 1.6 });
  p.add('dispatchSteel', box(w + 0.06, rise + 0.08, 0.022, 0.006).translate(0, height, 0.012), { wear: 1.4 });
  for (const s of [-1, 1]) for (const y of [y0 - 0.02, y0 + rise + 0.02]) p.add('railSteel', face(0.013, 0.012, 6).translate(s * 0.265, y, 0.022));
  const sinL = sin(LEAN), cosL = cos(LEAN);
  if (whole) p.mergeAt(doorPlate(), new Matrix4().makeBasis(new Vector3(0, -cosL, sinL), new Vector3(0, sinL, cosL), new Vector3(-1, 0, 0)).setPosition(0, height + 0.012, (low + high) / 2 + 0.03));
  // The lead comes up from the deck in armoured conduit, saddled to the wall.
  for (const [x, r] of [[0.06, 0.034], [-0.09, 0.021]]) {
    armoured(p, [[x, y0 - 0.005, 0.13], [x, y0 - 0.24, 0.13]], r);
    p.add('galvDark', rod(r * 0.93, y0 - 0.25, 14).translate(x, 0, 0.13), { wear: 1.4 });
    p.add('railSteel', turn([[r * 1.9, 0], [r * 1.9, 0.012], [r * 1.3, 0.022], [r, 0.05]], 16).translate(x, 0, 0.13));
    for (const y of [0.16, y0 - 0.32]) {
      if (y < 0.1) continue;
      p.add('steelDark', box(r * 3.6, 0.026, 0.018, 0.004).translate(x, y, 0.13 + r * 0.7));
      p.add('steelDark', box(0.026, 0.05, 0.12, 0.004).translate(x, y, 0.06));
      for (const s of [-1, 1]) p.add('railSteel', face(0.007, 0.007, 6).translate(x + s * r * 1.45, y, 0.139 + r * 0.7));
    }
  }
  return p;
}
/** Where the button sits on that box, for a pedestal at `cabSwitch` whose wall is 28 cm behind it. */
const down = 0.108, mid = 0.36 - 0.27 * Math.tan(LEAN) + 0.03;
export const BUTTON_SEAT = { at: [0, 1.182 - down * cos(LEAN), mid + 0.058 - 0.34 + down * sin(LEAN)] as [number, number, number], tilt: LEAN };
