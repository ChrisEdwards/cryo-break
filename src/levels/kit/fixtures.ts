// The ring's lights. Each is a housing, an emitter behind a real lens and a glow you can see, and it can carry a lamp.
// Every function returns a Part facing +z at its mounting plane (z = 0): place it on a wall as it is, or turn it
// (`mount`) for a ceiling or floor. Only ten lamps burn at once in the engine, so most fixtures should carry `wash`
// instead: a soft pool on the surface behind, which costs nothing.
import * as THREE from 'three';
import { barX, box, plate, rod, tube, turn, type V2 } from './shape';
import { Part, putWash, type Paint } from './paint';
import { hexBolt, screw } from './panels';
import type { V3 } from './shape';
import { glint } from './glints';

/** The ring's four lights and what they mean. */
export const JADE = 0xccf1dd, ROSE = 0xff8fb0, AMBER = 0xffb45c, COLD = 0xdce9f2;

export interface Glow {
  color?: number;
  /** Lens brightness: 1 standby, 3 working. */
  strength?: number;
  /** A real lamp: intensity and reach. */
  lamp?: [intensity: number, distance: number];
  /** Metres of fake bounce round it, and how strong. */
  wash?: [metres: number, strength: number];
  frost?: number;
  housing?: Paint;
}

/** Turns a Part's +z to face down from a ceiling, up from a floor, or any way, with its x kept along `along`. */
export function mount(at: V3, facing: V3, alongAxis: V3): THREE.Matrix4 {
  const z = new THREE.Vector3(...facing).normalize(), x = new THREE.Vector3(...alongAxis).normalize(), y = z.clone().cross(x).normalize();
  return new THREE.Matrix4().makeBasis(y.clone().cross(z), y, z).setPosition(...at);
}

const light = (p: Part, g: Glow, color: number, z: number, flat = true) => {
  if (g.lamp) p.lamp(0, 0, z + 0.14, color, g.lamp[0], g.lamp[1]);
  if (g.wash && flat) p.wash(color, g.wash[1], g.wash[0] * 2, g.wash[0] * 2, 0, 0, 0.004);
};

/** Recessed panel: a folded steel tray let into the surface, a stepped rim screwed over its edge, a ribbed lens 5 cm
 * back, and the emitter showing through it. Jade by default: the standby light. */
export function panelLight(w: number, h: number, g: Glow = {}): Part {
  const p = new Part(), color = g.color ?? JADE, k = g.strength ?? 1.1, metal = g.housing ?? 'aluminiumDark', rim = 0.055, frost = g.frost ?? 0;
  const W = w / 2 + rim, H = h / 2 + rim, c = 0.035;
  const ring = (x: number, y: number, cut: number): V2[] => [[-x + cut, -y], [x - cut, -y], [x, -y + cut], [x, y - cut], [x - cut, y], [-x + cut, y], [-x, y - cut], [-x, -y + cut]];
  p.add(metal, plate(ring(W, H, c), 0.05, { holes: [ring(w / 2, h / 2, 0.012)], c: 0.008 }).translate(0, 0, 0.05), { slide: true, frost });
  // The tray's sides, leaning in to the lens.
  for (const s of [-1, 1]) {
    p.add('white', box(w, 0.006, 0.05, 0.001).rotateX(s * 0.18).translate(0, s * (h / 2 - 0.002), 0.024), { shade: 0.85 });
    p.add('white', box(0.006, h, 0.05, 0.001).rotateY(-s * 0.18).translate(s * (w / 2 - 0.002), 0, 0.024), { shade: 0.85 });
  }
  p.lens(box(w - 0.01, h - 0.01, 0.01, 0.002, { open: ['-z'] }).translate(0, 0, 0.006), color, k * 0.55);
  // Emitter bars, brighter, read through the lens as the tubes behind it.
  const n = Math.max(1, Math.round(h / 0.24));
  for (let i = 0; i < n; i++) p.lens(box(w - 0.16, h / n * 0.34, 0.004, 0.001, { open: ['-z'] }).translate(0, h * ((i + 0.5) / n - 0.5), 0.0125), color, k * 1.5);
  // A safety bar across long lenses, and captive screws.
  if (w > 0.9) for (const x of [-w / 6, w / 6]) p.add(metal, box(0.014, h, 0.014, 0.003).translate(x, 0, 0.034), { frost });
  for (const sx of [-1, 1]) for (const sy of [-1, 1]) p.add('stainless', screw(0.009).translate(sx * (W - rim / 2), sy * (H - rim / 2), 0.05), { frost });
  light(p, g, color, 0.05);
  glint(p, [-w * 0.3, 0, 0.05], [w * 0.3, 0, 0.05], color, k * w * h * 2.4);
  return p;
}

/** Grow strip: a pressed reflector on two brackets with a frosted tube in it, its driver and its lead. Lies along x. */
export function growStrip(length: number, g: Glow = {}): Part {
  const p = new Part(), color = g.color ?? ROSE, k = g.strength ?? 1.9, metal = g.housing ?? 'white', frost = g.frost ?? 0, L = length;
  p.add(metal, barX([[0.03, 0.075], [0.05, 0.082], [0.105, 0.05], [0.1, 0.044], [0.056, 0.068], [0.044, 0.03], [0.044, -0.03], [0.056, -0.068], [0.1, -0.044], [0.105, -0.05], [0.05, -0.082], [0.03, -0.075]], L, { bevel: 0.002 }).translate(-L / 2, 0, 0), { slide: true, frost });
  p.lens(tube([[-L / 2 + 0.06, 0, 0.078], [L / 2 - 0.06, 0, 0.078]], 0.021, 12, { swap: true }), color, k);
  for (const s of [-1, 1]) {
    p.add('rubberGrey', rod(0.027, 0.05, 12).rotateZ(-Math.PI / 2).translate(s * (L / 2 - 0.04) - 0.025, 0, 0.078), {});
    p.add(metal, box(0.012, 0.17, 0.085, 0.004).translate(s * L / 2, 0, 0.062), { frost });
    p.add('stainless', box(0.05, 0.12, 0.032, 0.006, { open: ['-z'] }).translate(s * L * 0.34, 0, 0.016), { frost });
    p.add('stainless', screw().translate(s * L * 0.34, 0.045, 0.032), {});
  }
  p.add('aluminiumDark', box(0.2, 0.07, 0.045, 0.006, { open: ['-z'] }).translate(-L / 2 + 0.24, 0.12, 0.0225), { frost });
  p.add('rubber', tube([[-L / 2 + 0.14, 0.12, 0.02], [-L / 2 + 0.06, 0.125, 0.03], [-L / 2 + 0.03, 0.08, 0.05], [-L / 2 + 0.04, 0.03, 0.06]], 0.007, 6), {});
  glint(p, [-L / 2, 0, 0.08], [L / 2, 0, 0.08], color, k * L * 0.75);
  if (g.lamp) p.lamp(0, 0, 0.3, color, g.lamp[0], g.lamp[1]);
  if (g.wash) barWash(p, color, g.wash[1], L, g.wash[0]);
  return p;
}

/** The glow behind a tube: a lozenge with round ends, not the disc a round lamp makes. */
function barWash(p: Part, color: number, strength: number, L: number, reach: number) {
  const x = L / 2 - 0.1, at: number[] = [], uv: number[] = [];
  for (const [x0, x1, u0, u1] of [[-x - reach, -x, -1, 0], [-x, x, 0, 0], [x, x + reach, 0, 1]] as const)
    for (const [i, v] of [[0, -1], [1, -1], [1, 1], [0, -1], [1, 1], [0, 1]] as const) { at.push(i ? x1 : x0, v * reach, 0.004); uv.push(i ? u1 : u0, v); }
  const g = new THREE.BufferGeometry(), c = new THREE.Color(color).convertLinearToSRGB(), n = at.length / 3, tint = new Uint8Array(n * 4);
  for (let i = 0; i < n; i++) tint.set([c.r * 255, c.g * 255, c.b * 255, Math.min(255, strength * 255)], i * 4);
  g.setAttribute('position', new THREE.Float32BufferAttribute(at, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(at.map((_, i) => (i % 3 === 2 ? 1 : 0)), 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('color', new THREE.BufferAttribute(tint, 4, true));
  p.then((b, m) => putWash(b, g.applyMatrix4(m)));
}

/** Caged amber lantern standing on +y: rails, stair posts, the edge of a deck. The way-on light. */
export function lantern(g: Glow = {}, height = 0.3): Part {
  const p = new Part(), color = g.color ?? AMBER, k = g.strength ?? 2.8, metal = g.housing ?? 'castDark', frost = g.frost ?? 0, h = height, r = 0.055;
  p.add(metal, turn([[0, 0], [0.09, 0], [0.095, 0.008], [0.095, 0.02], [0.07, 0.034], [0.066, 0.05], [0.066, 0.062], [0, 0.062]], 20), { slide: true, frost });
  p.lens(turn([[r, 0.058], [r, h * 0.68], [r * 0.86, h * 0.76], [r * 0.4, h * 0.8]], 18, { soft: true }), color, k * 0.55);
  p.lens(rod(0.018, h * 0.5, 10).translate(0, 0.075, 0), color, k * 2);
  p.add(metal, turn([[0.084, h * 0.8], [0.088, h * 0.83], [0.078, h * 0.87], [0.046, h * 0.93], [0.02, h * 0.95], [0.016, h * 0.99], [0, h]], 20), { slide: true, frost: frost * 1.6 });
  for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2, x = Math.cos(a) * 0.078, z = Math.sin(a) * 0.078; p.add(metal, rod(0.006, h * 0.79, 6).translate(x, 0.02, z), { frost }); }
  for (const y of [h * 0.3, h * 0.56]) p.add(metal, new Hoop(0.079, 0.005).at(y), { frost });
  for (let i = 0; i < 3; i++) { const a = i / 3 * Math.PI * 2 + 0.4; p.add('stainless', hexBolt(0.009).rotateX(-Math.PI / 2).translate(Math.cos(a) * 0.082, 0.02, Math.sin(a) * 0.082), { frost }); }
  glint(p, [0, 0.07, 0], [0, h * 0.7, 0], color, k * 0.62);
  if (g.lamp) p.lamp(0, h * 0.5, 0.0, color, g.lamp[0], g.lamp[1]);
  if (g.wash) p.wash(color, g.wash[1], g.wash[0] * 2, g.wash[0] * 2, 0, 0.004, 0, 0, -Math.PI / 2);
  return p;
}
/** A thin horizontal hoop. */
class Hoop {
  constructor(private r: number, private t: number, private seg = 18) {}
  at(y: number) { const { r, t, seg } = this; return tube(Array.from({ length: seg + 1 }, (_, i): V3 => { const a = i / seg * Math.PI * 2; return [Math.cos(a) * r, y, Math.sin(a) * r]; }), t, 5); }
}

/** Round bulkhead light with a guard: beside doors and ladders. */
export function bulkhead(g: Glow = {}, r = 0.13): Part {
  const p = new Part(), color = g.color ?? AMBER, k = g.strength ?? 2.4, metal = g.housing ?? 'castGrey', frost = g.frost ?? 0;
  const face = (s: V2[], seg = 24) => turn(s, seg).rotateX(Math.PI / 2);
  p.add(metal, face([[0, 0], [r, 0], [r, 0.022], [r * 0.96, 0.032], [r * 0.86, 0.036], [r * 0.82, 0.03]]), { slide: true, frost });
  p.lens(turn([[r * 0.83, 0.026], [r * 0.74, 0.055], [r * 0.5, 0.078], [r * 0.2, 0.088], [0, 0.09]], 20, { soft: true }).rotateX(Math.PI / 2), color, k * 0.7);
  p.lens(turn([[r * 0.34, 0.082], [r * 0.2, 0.0895], [0, 0.092]], 14, { soft: true }).rotateX(Math.PI / 2), color, k * 2);
  for (const a of [0, Math.PI / 2]) {
    const pts: V3[] = Array.from({ length: 11 }, (_, i) => { const t = -1 + i / 5, q = Math.cos(t * Math.PI / 2); return [Math.cos(a) * t * r * 0.9, Math.sin(a) * t * r * 0.9, 0.03 + 0.076 * Math.sqrt(Math.max(0, q))]; });
    p.add(metal, tube(pts, 0.0055, 6), { frost });
  }
  for (let i = 0; i < 4; i++) { const a = (i + 0.5) * Math.PI / 2; p.add('stainless', screw(0.008).translate(Math.cos(a) * r * 0.92, Math.sin(a) * r * 0.92, 0.033), { frost }); }
  light(p, g, color, 0.1);
  glint(p, [0, 0, 0.09], [0, 0.02, 0.09], color, k * r * 7);
  return p;
}

/** Hooded strip low on a wall or a step, throwing its light at your feet. Lies along x, lens facing down. */
export function lowLamp(length: number, g: Glow = {}): Part {
  const p = new Part(), color = g.color ?? JADE, k = g.strength ?? 1.8, metal = g.housing ?? 'aluminiumDark', frost = g.frost ?? 0;
  p.add(metal, barX([[0, -0.03], [0.022, -0.03], [0.03, -0.012], [0.062, -0.006], [0.074, -0.028], [0.08, -0.024], [0.07, 0.012], [0.03, 0.034], [0, 0.034]], length, { bevel: 0.003 }).translate(-length / 2, 0, 0), { slide: true, frost });
  p.lens(box(length - 0.05, 0.004, 0.032, 0.001).rotateX(0.18).translate(0, -0.0125, 0.046), color, k);
  for (const s of [-1, 1]) p.add('rubberGrey', box(0.014, 0.068, 0.082, 0.004, { open: ['-z'] }).translate(s * length / 2, 0.002, 0.041), {});
  glint(p, [-length / 2, -0.02, 0.05], [length / 2, -0.02, 0.05], color, k * length * 0.5);
  if (g.lamp) p.lamp(0, -0.12, 0.12, color, g.lamp[0], g.lamp[1]);
  if (g.wash) p.wash(color, g.wash[1], length + g.wash[0], g.wash[0] * 1.8, 0, -g.wash[0] * 0.42, 0.004);
  return p;
}
