// The cryo-stasis unit: the pod every sleeper aboard Aegis-9 lies in (reference: reference-images/cryo-pod.jpeg).
// An octagonal capsule in pearl enamel with plum end caps and seals, a long framed canopy of frosted glass, hinge
// knuckles down one side and clamp latches down the other, an EMERGENCY MANUAL RELEASE box, gold couplings and braided
// coolant hoses into a base manifold, a vitals tablet on an arm, and a skid base it pivots on: sleepers lie back at REST
// (50°), and a thaw swings the capsule upright on its rams so the occupant can step out (your pod does, in the cold open).
//
// Frames (metres):
//   capsule Q: foot bottom y = 0, up the capsule's length +y, window side -z (front), x across. Built in Q, then moved
//              so the pivot (PIVOT_Q, the back-bottom hinge line) is the origin.
//   pod P:     origin on the floor under the pivot, front -z, pivot at (0, PH, 0). The capsule turns about the pivot's
//              x axis: a positive angle lays its head back (+z).
// Everything is a kit Part in the ring's paints. A closed pod shows nothing of its inside but what its canopy draws
// (render/materials/canopy.ts), so only yours, which opens, has an inside. The banks of them are pod-bank.ts.
import * as THREE from 'three';
import { Prop } from '../../game/furniture';
import type { LevelBuilder } from '../../game/level';
import { ball, box, extrude, plate, rod as post, tube, turn, along, type G, type V2, type V3 } from '../kit/shape';
import { Part, type Paint } from '../kit/paint';
import { roundRect } from '../kit/access';
import { hexBolt } from '../kit/panels';
import { CanopyBit, canopyMaterial, silhouette } from '../../render/materials/canopy';

/** the capsule's section: half-width, half-depth, corner chamfer */
export const POD = {
  W: 0.8, D: 0.62, C: 0.17,
  /** foot cap top, head cap bottom, capsule top (Q) */
  foot: 0.1, head: 2.2, top: 2.62,
  /** the canopy window (Q): half-width, bottom, top, corner radius */
  win: { hw: 0.5, y0: 0.16, y1: 2.08, r: 0.18 },
  /** inside floor the occupant stands on (Q) */
  floor: 0.06,
  /** the hinge line the capsule turns on (Q) and its height above the floor (P) */
  pivotQ: new THREE.Vector3(0, 0.3, 0.3), PH: 0.62,
  /** a sleeper's recline (radians from upright) */
  REST: (50 * Math.PI) / 180,
  /** the rams: base clevis (P) and capsule lug (Q) */
  ramBase: new THREE.Vector3(0.6, 0.3, 1.55), ramLug: new THREE.Vector3(0.6, 1.25, 0.62),
};
/** the coolant ports on the capsule's flanks (Q): above the trunnion cheeks, behind the release box */
const PORT = { y: 0.8, z: 0.25 };
/** Q → pivot-relative */
const qx = (x: number) => x, qy = (y: number) => y - POD.pivotQ.y, qz = (z: number) => z - POD.pivotQ.z;
/** where the occupant's eye is, pivot-relative, upright (your pod: the camera rides the capsule from here) */
export const EYE_REL = new THREE.Vector3(0, qy(POD.floor + 1.62), qz(-0.08));
/** where you stand inside an upright pod, in P (feet) */
export const STAND_P = new THREE.Vector3(0, POD.PH + qy(POD.floor), qz(-0.08));
/** the window glass in P, upright: centre and size (your pod's breakable pane) */
export const GLASS_P = {
  c: new THREE.Vector3(0, POD.PH + qy((POD.win.y0 + POD.win.y1) / 2), qz(-POD.D + 0.05)),
  w: POD.win.hw * 2, h: POD.win.y1 - POD.win.y0,
};

// ------------------------------------------------------------------ shared materials (made once per session)

/** the vault's decal sheet: labels, hazard bars, pod numbers, maker plates */
const SHEET = 2048, SHEET_H = 528;
type Cell = [number, number, number, number];
const CELLS: Record<string, Cell> = {
  caution: [0, 0, 600, 200], emergency: [600, 0, 560, 170], hazard: [1160, 0, 600, 80], warn: [1760, 0, 180, 160], rime: [1536, 164, 512, 256],
  unit: [0, 202, 900, 110], maker: [896, 202, 640, 120],
  // on the walls' own sheet: white letters only, so it holds one number a texel instead of four
  bay1: [0, 0, 640, 300], bay3: [640, 0, 640, 300], bay2: [1280, 0, 640, 300], ln2: [0, 300, 700, 180], stacks: [700, 300, 1000, 180],
};
const WALLS = new Set(['bay1', 'bay2', 'bay3', 'ln2', 'stacks']), WALLS_H = 480;
/** Pod numbers 2-01 to 2-09, six to a row. */
const NUMBERS = 9;
for (let i = 0; i < NUMBERS; i++) CELLS[`n2-0${i + 1}`] = [(i % 6) * 256, 324 + Math.floor(i / 6) * 100, 256, 100];
/** Each label's scuffs grow from where it lay on the first, larger sheet, so that repacking it changed no label. */
const SEEDS = new Map<Cell, number>([['unit', 0, 220], ['maker', 900, 220], ['bay1', 0, 900], ['bay3', 640, 900], ['bay2', 1280, 900], ['ln2', 0, 1220], ['stacks', 700, 1220]].map(([k, x, y]) => [CELLS[k as string]!, (x as number) * 7 + (y as number) * 3 + 11]));
for (let i = 0; i < NUMBERS; i++) SEEDS.set(CELLS[`n2-0${i + 1}`]!, (i % 8) * 256 * 7 + (360 + Math.floor(i / 8) * 110) * 3 + 11);

function drawSheet(walls = false): HTMLCanvasElement {
  const c = document.createElement('canvas'); c.width = SHEET; c.height = walls ? WALLS_H : SHEET_H;
  const x = c.getContext('2d')!;
  const F = '"DIN Condensed", "DIN Alternate", "Arial Narrow", "Helvetica Neue", sans-serif';
  const wear = (r: Cell, k = 0.35) => { // scuffs and lost ink, so no label reads as freshly printed
    x.save(); x.globalCompositeOperation = 'destination-out';
    let s = SEEDS.get(r) ?? r[0] * 7 + r[1] * 3 + 11; const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
    for (let i = 0; i < 90 * k; i++) { x.fillStyle = `rgba(0,0,0,${0.2 + rnd() * 0.6})`; const w = 1 + rnd() * 5; x.fillRect(r[0] + rnd() * r[2], r[1] + rnd() * r[3], w, w * (0.3 + rnd())); }
    for (let i = 0; i < 6 * k; i++) { x.strokeStyle = `rgba(0,0,0,${0.3 + rnd() * 0.5})`; x.lineWidth = 1 + rnd() * 2; x.beginPath(); const sx = r[0] + rnd() * r[2], sy = r[1] + rnd() * r[3]; x.moveTo(sx, sy); x.lineTo(sx + (rnd() - 0.5) * 120, sy + (rnd() - 0.5) * 30); x.stroke(); }
    x.restore();
  };
  const tri = (cx: number, cy: number, s: number, fill: string, ink: string) => {
    x.fillStyle = fill; x.strokeStyle = ink; x.lineWidth = s * 0.09; x.lineJoin = 'round';
    x.beginPath(); x.moveTo(cx, cy - s * 0.5); x.lineTo(cx + s * 0.55, cy + s * 0.45); x.lineTo(cx - s * 0.55, cy + s * 0.45); x.closePath(); x.fill(); x.stroke();
    x.fillStyle = ink; x.font = `bold ${s * 0.62}px ${F}`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('!', cx, cy + s * 0.1);
  };
  const label = (r: Cell, bg: string, border: string) => { x.fillStyle = bg; x.fillRect(r[0] + 4, r[1] + 4, r[2] - 8, r[3] - 8); x.strokeStyle = border; x.lineWidth = 6; x.strokeRect(r[0] + 9, r[1] + 9, r[2] - 18, r[3] - 18); };
  const text = (t: string, px: number, py: number, size: number, col: string, align: CanvasTextAlign = 'left', weight = 'bold') => { x.fillStyle = col; x.font = `${weight} ${size}px ${F}`; x.textAlign = align; x.textBaseline = 'middle'; x.fillText(t, px, py); };
  const stripes = (r: Cell, a = '#e8b818', b = '#141414', w = 34) => {
    x.save(); x.beginPath(); x.rect(r[0], r[1], r[2], r[3]); x.clip(); x.fillStyle = a; x.fillRect(r[0], r[1], r[2], r[3]); x.fillStyle = b;
    for (let k = -r[3]; k < r[2] + r[3]; k += w * 2) { x.beginPath(); x.moveTo(r[0] + k, r[1] + r[3]); x.lineTo(r[0] + k + w, r[1] + r[3]); x.lineTo(r[0] + k + w + r[3], r[1]); x.lineTo(r[0] + k + r[3], r[1]); x.closePath(); x.fill(); }
    x.restore();
  };
  if (walls) {
    { const r = CELLS.ln2; text('LN2 SUPPLY ▶ ▶', r[0] + 10, r[1] + 90, 120, 'rgba(255,255,255,0.9)', 'left', '600'); wear(r, 0.5); }
    { const r = CELLS.stacks; text('STASIS STACKS · AUTHORISED', r[0] + 10, r[1] + 90, 92, 'rgba(255,255,255,0.9)', 'left', '600'); wear(r, 0.5); }
    for (const [k, t] of [['bay1', 'BAY 1'], ['bay3', 'BAY 3'], ['bay2', 'BAY 2']] as const) { const r = CELLS[k]; text(t, r[0] + r[2] / 2, r[1] + r[3] / 2, 230, 'rgba(255,255,255,0.95)', 'center', '600'); wear(r, 0.9); }
    x.globalCompositeOperation = 'destination-over'; x.fillStyle = '#000'; x.fillRect(0, 0, c.width, c.height);
    return c;
  }
  // CAUTION · LIQUID NITROGEN
  { const r = CELLS.caution; label(r, '#e9c21c', '#161410'); tri(r[0] + 95, r[1] + 100, 120, '#e9c21c', '#161410');
    text('CAUTION', r[0] + 175, r[1] + 58, 64, '#161410'); text('LIQUID NITROGEN · HIGH PRESSURE', r[0] + 175, r[1] + 115, 34, '#161410');
    text('COOLANT LOOP −196 °C · DO NOT VENT', r[0] + 175, r[1] + 155, 26, '#161410', 'left', '600'); wear(r); }
  // EMERGENCY / MANUAL RELEASE
  { const r = CELLS.emergency; x.fillStyle = '#efeeea'; x.fillRect(r[0] + 4, r[1] + 4, r[2] - 8, r[3] - 8); x.fillStyle = '#c8202a'; x.fillRect(r[0] + 4, r[1] + 4, r[2] - 8, 78);
    tri(r[0] + 52, r[1] + 44, 56, '#efeeea', '#c8202a'); text('EMERGENCY', r[0] + 100, r[1] + 45, 62, '#ffffff');
    text('MANUAL RELEASE  ▶', r[0] + 30, r[1] + 122, 48, '#161616'); wear(r, 0.5); }
  { const r = CELLS.hazard; stripes(r); wear(r, 0.8); }
  { const r = CELLS.warn; tri(r[0] + 90, r[1] + 86, 140, '#e9c21c', '#161410'); wear(r, 0.2); }
  // CRYO-STASIS UNIT (stencil, dark on transparent)
  { const r = CELLS.unit; text('CRYO-STASIS UNIT', r[0] + 12, r[1] + 58, 96, 'rgba(36,40,46,0.92)', 'left', '600'); wear(r, 0.6); }
  // maker's plate: brushed steel, serial, barcode
  { const r = CELLS.maker; const g = x.createLinearGradient(r[0], r[1], r[0] + r[2], r[1] + r[3]); g.addColorStop(0, '#9aa0a6'); g.addColorStop(0.5, '#c6cbd0'); g.addColorStop(1, '#8c9298'); x.fillStyle = g; x.fillRect(r[0] + 4, r[1] + 4, r[2] - 8, r[3] - 8);
    text('NORTHGATE CRYOSYSTEMS', r[0] + 22, r[1] + 36, 40, '#20252a'); text('MODEL CS-7 · AEGIS-9 VAULT · SER 7A-2210', r[0] + 22, r[1] + 82, 24, '#20252a', 'left', '600');
    for (let k = 0; k < 46; k++) { const w = (k * 7 % 3) + 1; x.fillStyle = '#20252a'; x.fillRect(r[0] + 470 + k * 3.4, r[1] + 22, w, 70); } wear(r, 0.3); }
  for (let i = 1; i <= NUMBERS; i++) { const k = `n2-${String(i).padStart(2, '0')}`, r = CELLS[k]; text(`2-${String(i).padStart(2, '0')}`, r[0] + r[2] / 2, r[1] + 54, 92, 'rgba(30,34,40,0.95)', 'center', '600'); wear(r, 0.5); }
  // Rime thick enough to bury a number: piled from soft clumps, ragged at its edge, a few crystals standing out.
  { const [ox, oy, w, h] = CELLS.rime; let s = 77; const r = () => ((s = (s * 16807) % 2147483647) / 2147483647);
    for (let i = 0; i < 2600; i++) {
      const a = r() * 6.283, d = Math.sqrt(r()), px = ox + w / 2 + Math.cos(a) * d * w * 0.42, py = oy + h / 2 + Math.sin(a) * d * h * 0.38, q = (6 + r() * 20) * (1.15 - d * 0.75), g = x.createRadialGradient(px, py, 0, px, py, q), v = 200 + r() * 55;
      g.addColorStop(0, `rgba(${v - 14},${v - 4},${v},${0.55 - 0.3 * d})`); g.addColorStop(1, `rgba(${v - 14},${v - 4},${v},0)`); x.fillStyle = g; x.fillRect(px - q, py - q, q * 2, q * 2);
    }
    x.lineCap = 'round';
    for (let i = 0; i < 900; i++) { const a = r() * 6.283, d = 0.4 + r() * 0.62, px = ox + w / 2 + Math.cos(a) * d * w * 0.44, py = oy + h / 2 + Math.sin(a) * d * h * 0.4, l = 2 + r() * 7, b = a + (r() - 0.5) * 1.6; x.strokeStyle = `rgba(246,251,255,${0.3 + r() * 0.6})`; x.lineWidth = 0.7 + r(); x.beginPath(); x.moveTo(px, py); x.lineTo(px + Math.cos(b) * l, py + Math.sin(b) * l); x.stroke(); } }
  return c;
}

/** the canopy's glass, in Q: where its middle lies, and how far its sides fall back from it */
const PANE_Z = -POD.D + 0.015, BOW = 0.035;
let shared: Record<string, THREE.Material> | null = null;
/** the pods' own materials: the decal sheet, and the lit, frosted canopy with a sleeper behind it */
export function podMaterials(): Record<string, THREE.Material> {
  if (shared) return shared;
  const sheet = new THREE.CanvasTexture(drawSheet()); sheet.colorSpace = THREE.SRGBColorSpace; sheet.anisotropy = 8;
  const decal = new THREE.MeshStandardMaterial({ map: sheet, transparent: true, roughness: 0.55, metalness: 0, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  decal.name = 'podDecal';
  const white = new THREE.CanvasTexture(drawSheet(true)); white.format = THREE.RedFormat; white.anisotropy = 8;
  const wall = new THREE.MeshStandardMaterial({ color: new THREE.Color().setRGB(229 / 255, 235 / 255, 240 / 255, THREE.SRGBColorSpace), map: white, transparent: true, roughness: 0.55, metalness: 0, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  wall.name = 'wallDecal';
  wall.onBeforeCompile = (q) => { q.fragmentShader = q.fragmentShader.replace('#include <map_fragment>', 'diffuseColor.a *= texture2D(map, vMapUv).r;'); };
  wall.customProgramCacheKey = () => 'wallDecal';
  const figure = (child: boolean) => silhouette(sleeper(child).map((g) => g.translate(0, -POD.win.y0, 0)));
  return shared = { podDecal: decal, wallDecal: wall, podCanopy: canopyMaterial(() => [figure(false), figure(true)]) };
}
/** register the pods' materials with a level (static pods) and the game's set (your pod's live capsule) */
export function registerPodMaterials(b: LevelBuilder) {
  for (const name of ['podDecal', 'wallDecal', 'podCanopy']) b.derive(name, 'steel', () => podMaterials()[name]!); // made when the level is built (not in headless tests)
}
export function ensurePodMaterials(mats: Record<string, THREE.Material>) { for (const [n, m] of Object.entries(podMaterials())) mats[n] ??= m; }

// ------------------------------------------------------------------ geometry helpers

const TURN = Math.PI / 2;
/** hinges, clamps, posts: the caps' plum, nearly black */
const dark = (p: Part, g: G) => p.add('plum', g, { shade: 0.55 });
/** a shape turned (x, then y, then z) and moved */
const at = (g: G, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0): G => { if (rx || ry || rz) g.applyQuaternion(new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz))); return g.translate(x, y, z); };
/** a cylinder about its own middle, standing on y */
const cyl = (r: number, h: number, seg = 16, c?: number) => post(r, h, seg, c).translate(0, -h / 2, 0);
/** a round bar from a to b */
const bar = (a: THREE.Vector3 | V3, b: THREE.Vector3 | V3, r: number, seg = 12): G => { const A = Array.isArray(a) ? a : a.toArray() as V3, B = Array.isArray(b) ? b : b.toArray() as V3; return along(post(r, Math.hypot(B[0] - A[0], B[1] - A[1], B[2] - A[2]), seg), A, B); };
/** part of a ring in the xy plane */
const hoop = (R: number, r: number, seg: number, n: number, arc = Math.PI * 2) => tube(Array.from({ length: n + 1 }, (_, i): V3 => { const a = arc * i / n; return [Math.cos(a) * R, Math.sin(a) * R, 0]; }), r, seg, { caps: arc < 6 });
const oct = (W: number, D: number, C: number): V2[] => [[-W + C, -D], [W - C, -D], [W, -D + C], [W, D - C], [W - C, D], [-W + C, D], [-W, D - C], [-W, -D + C]];
/** a plan outline [x, z] stood up from y = 0 */
const slab = (outline: V2[], h: number, c: number) => extrude(outline.map(([x, z]): V2 => [x, -z]), h, { bevel: c }).rotateX(-TURN);
/** a row of blades up y */
const blades = (p: Part, n: number, w: number, d: number, t: number, gap: number, put: (g: G) => G) => { for (let i = 0; i < n; i++) dark(p, put(box(w, t, d, t / 3).translate(0, (i - (n - 1) / 2) * gap, 0))); };
const { hw, y0: SILL, y1: LINTEL, r: CORNER } = POD.win;
const window_ = (grow: number, r = CORNER + grow, n = 10): V2[] => roundRect((hw + grow) * 2, LINTEL - SILL + grow * 2, r, n).map(([x, y]): V2 => [x, y + (SILL + LINTEL) / 2]);
/** a plate with a window in it, its face at z, looking out of the pod (-z) */
const face = (outer: V2[], hole: V2[], z: number, d: number, c: number) => plate(outer, d, { holes: [hole], c }).rotateY(Math.PI).translate(0, 0, z);
/** a panel along an outline edge (a→b in x,z), from y0 to y1, `t` thick, its outer face on the edge */
function edgeSlab(a: V2, b: V2, y0: number, y1: number, t: number, inset = 0): G {
  const dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz), nx = dz / L, nz = -dx / L; // outward for a CCW-in-xz outline
  return at(box(L - inset * 2, y1 - y0, t, 0.006), (a[0] + b[0]) / 2 - nx * t / 2, (y0 + y1) / 2, (a[1] + b[1]) / 2 - nz * t / 2, 0, Math.atan2(-dz, dx));
}
type Face = '-z' | '+z' | '+x' | '-x' | '+y' | '-y';
/** a decal quad from the sheet, centred at c, facing `face`, rotated `roll` in its own plane */
function decal(p: Part, cell: string, c: V3, w: number, h: number, face: Face, roll = 0) {
  const r = CELLS[cell]; if (!r) return; const walls = WALLS.has(cell);
  const g = new THREE.PlaneGeometry(w, h).toNonIndexed();
  const uv = g.getAttribute('uv') as THREE.BufferAttribute;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, (r[0] + uv.getX(i) * r[2]) / SHEET, 1 - (r[1] + (1 - uv.getY(i)) * r[3]) / (walls ? WALLS_H : SHEET_H));
  if (roll) g.rotateZ(roll);
  if (face === '-z') g.rotateY(Math.PI); else if (face === '+x') g.rotateY(TURN); else if (face === '-x') g.rotateY(-TURN); else if (face === '+y') g.rotateX(-TURN); else if (face === '-y') g.rotateX(TURN);
  g.translate(c[0], c[1], c[2]);
  raw(p, walls ? 'wallDecal' : 'podDecal', g);
}
/** a shape in one of the pods' own materials */
function raw(p: Part, mat: string, g: G) { p.then((b, m) => b.geo(mat, g.clone().applyMatrix4(m), { nativeUV: true, castShadow: false, batch: 'pod' })); }
/** decal on a side of the capsule, at height y, offset along z */
const sideDecal = (p: Part, cell: string, side: 1 | -1, y: number, z: number, w: number, h: number, roll = 0) => decal(p, cell, [side * (POD.W + 0.004), y, z], w, h, side > 0 ? '+x' : '-x', roll);

/** a hinge: knuckle barrel on the front-left corner, a leaf onto the frame and one onto the side, bolted */
function hinge(p: Part, y: number) {
  const x = -POD.W + 0.03, z = -POD.D + 0.03;
  dark(p, at(turn([[0, -0.16], [0.052, -0.16], [0.058, -0.154], [0.058, -0.058], [0.053, -0.054], [0.053, -0.049], [0.058, -0.045], [0.058, 0.045], [0.053, 0.049], [0.053, 0.054], [0.058, 0.058], [0.058, 0.154], [0.052, 0.16], [0, 0.16]], 18), x - 0.02, y, z - 0.02));
  p.add('stainless', at(cyl(0.022, 0.38, 10), x - 0.02, y, z - 0.02)); // the pin
  dark(p, at(box(0.2, 0.26, 0.03, 0.008), x + 0.12, y, -POD.D - 0.012)); // frame leaf
  dark(p, at(box(0.03, 0.26, 0.24, 0.008), -POD.W - 0.012, y, z + 0.12)); // side leaf
  for (const [bx, by] of [[0.07, 0.08], [0.17, 0.08], [0.07, -0.08], [0.17, -0.08]] as const) {
    p.add('stainless', at(hexBolt(0.014), x + bx, y + by, -POD.D - 0.027, 0, Math.PI));
    p.add('stainless', at(hexBolt(0.014), -POD.W - 0.027, y + by, z + bx, 0, -TURN));
  }
}
/** a clamp latch on the front-right corner: a base block, the over-centre lever and its hook onto the frame */
function latch(p: Part, y: number) {
  const x = POD.W - 0.02, z = -POD.D + 0.02;
  dark(p, at(box(0.05, 0.22, 0.2, 0.01), POD.W + 0.02, y, z + 0.11)); // base on the side
  dark(p, at(box(0.12, 0.2, 0.05, 0.01), x - 0.05, y, -POD.D - 0.022)); // keeper on the frame
  p.add('stainless', at(box(0.035, 0.3, 0.04, 0.008), x + 0.035, y + 0.02, z - 0.03, -0.35, 0, 0)); // lever
  p.add('stainless', at(cyl(0.018, 0.09, 10), x + 0.035, y - 0.1, z - 0.01, 0, 0, TURN)); // pivot
  p.add('stainless', at(hoop(0.035, 0.009, 6, 10, Math.PI), x + 0.035, y + 0.17, z - 0.07, 0, TURN, 0)); // finger loop
  for (const [by, bz] of [[0.08, 0.05], [0.08, 0.17], [-0.08, 0.05], [-0.08, 0.17]] as const) p.add('stainless', at(hexBolt(0.011), POD.W + 0.045, y + by, z + bz, 0, TURN));
}
/** a coolant port: a bolted boss, and the gold coupling whose sleeve frosts, turned to point out of the side */
function port(p: Part, side: 1 | -1, y: number, z: number) {
  const out = (g: G, x: number) => at(side > 0 ? g.rotateZ(-TURN) : g.rotateZ(TURN), side * x, y, z), { W } = POD;
  p.add('castGrey', out(turn([[0, 0], [0.1, 0], [0.1, 0.02], [0.094, 0.026], [0.07, 0.026], [0.066, 0.034], [0, 0.034]], 28), W));
  for (let k = 0; k < 6; k++) { const a = (k / 6) * Math.PI * 2; p.add('stainless', at(hexBolt(0.0095), side * (W + 0.026), y + Math.cos(a) * 0.083, z + Math.sin(a) * 0.083, 0, side * TURN)); }
  p.add('gold', out(turn([[0.05, 0], [0.058, 0], [0.063, 0.005], [0.063, 0.045], [0.058, 0.05], [0.046, 0.05]], 28, { flute: (a, i) => i > 0 && i < 4 ? 1 - 0.05 * (Math.sin(a * 24) > 0 ? 1 : 0) : 1 }), W + 0.03));
  p.add('pvcWhite', out(turn([[0.043, 0], [0.043, COUPLE.sleeve], [0, COUPLE.sleeve]], 20), W + 0.076), { frost: 0.62 });
  ferrule(p, [side * (W + 0.076 + COUPLE.sleeve), y, z], [side, 0, 0]);
}
/** how far a coupling stands out of the capsule: its nut, its frosted sleeve, and the ferrule that takes the hose */
const COUPLE = { sleeve: 0.06, reach: 0.076 + 0.06 + 0.05 };
/** steel, a gold band, steel: the end of a braided hose */
function ferrule(p: Part, a: V3, d: V3) {
  const lay = (g: G) => along(g, a, [a[0] + d[0], a[1] + d[1], a[2] + d[2]]);
  p.add('stainless', lay(turn([[0.04, 0], [0.047, 0], [0.05, 0.003], [0.05, 0.016], [0.047, 0.018]], 20)));
  p.add('gold', lay(turn([[0.046, 0.018], [0.049, 0.02], [0.049, 0.034], [0.046, 0.036]], 20)));
  p.add('stainless', lay(turn([[0.047, 0.036], [0.05, 0.038], [0.05, 0.052], [0.046, 0.055], [0.042, 0.055]], 20)));
}

// ------------------------------------------------------------------ the sleeper

/** a suited sleeper, standing in Q at the capsule's floor. Only their shape: the canopy draws it as a shadow, with no face.
 *  `child`: a smaller suit, head bigger for its size */
export function sleeper(child = false): THREE.BufferGeometry[] {
  const s = child ? 0.7 : 1, hs = child ? 1.18 : 1, y0 = POD.floor, z0 = -0.02, out: THREE.BufferGeometry[] = [];
  const add = (g: THREE.BufferGeometry, x: number, y: number, z: number) => out.push(g.scale(s, s, s).translate(x * s, y0 + y * s, z0 + z * s));
  const limb = (a: V3, b: V3, r: number) => { const A = new THREE.Vector3(...a), d = new THREE.Vector3(...b).sub(A); return new THREE.CapsuleGeometry(r, d.length(), 5, 14).applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.clone().normalize())).translate(...A.addScaledVector(d, 0.5).toArray()); };
  // The suit is padded in rolls, a hand's breadth each.
  const rolls = (a: V3, b: V3, r: number, squash: V3 = [1, 1, 1]) => { const n = Math.round(Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) / 0.085); for (let i = 0; i <= n; i++) { const t = i / n, g = new THREE.SphereGeometry(r, 18, 12).scale(squash[0], 0.5 * squash[1], squash[2]); add(g, a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t); } };
  const solid = (a: V3, b: V3, r: number) => add(limb([0, 0, 0], [b[0] - a[0], b[1] - a[1], b[2] - a[2]], r), a[0], a[1], a[2]);
  for (const k of [-1, 1]) {
    add(new THREE.CapsuleGeometry(0.07, 0.14, 4, 12).rotateX(TURN), k * 0.11, 0.075, -0.04); // boots
    rolls([k * 0.11, 0.18, 0], [k * 0.115, 0.48, -0.01], 0.078); add(new THREE.SphereGeometry(0.074, 14, 10), k * 0.115, 0.52, -0.045); // shins, knees
    rolls([k * 0.118, 0.56, 0], [k * 0.12, 0.88, 0.01], 0.1); // thighs
    add(new THREE.SphereGeometry(0.115, 16, 12), k * 0.215, 1.4, 0); // shoulders
    rolls([k * 0.255, 1.35, 0], [k * 0.27, 1.08, -0.03], 0.078); rolls([k * 0.265, 1.04, -0.05], [k * 0.17, 0.94, -0.16], 0.068); // arms, folded in
    solid([k * 0.25, 1.36, 0.02], [k * 0.265, 1.06, 0], 0.066); solid([k * 0.265, 1.06, -0.02], [k * 0.17, 0.93, -0.12], 0.056); solid([k * 0.115, 0.15, 0.01], [k * 0.12, 0.92, 0.02], 0.068);
    add(limb([0, 0, 0], [-k * 0.05, -0.05, 0], 0.045), k * 0.13, 0.93, -0.18); // hands
  }
  rolls([0, 0.94, 0], [0, 1.4, 0], 0.21, [1, 1.2, 0.72]); add(new THREE.CapsuleGeometry(0.17, 0.3, 5, 16).scale(1, 1, 0.75), 0, 1.17, 0.02); // body
  add(new THREE.CapsuleGeometry(0.05, 0.18, 4, 12).rotateZ(TURN).scale(1, 1.4, 1), 0, 1.31, -0.12); // chest pack
  add(new THREE.TorusGeometry(0.1, 0.034, 8, 24).rotateX(TURN), 0, 1.5, 0); // neck ring
  add(new THREE.SphereGeometry(0.155 * hs, 24, 18).scale(1, 1.08, 1.04), 0, 1.67, 0.01); // helmet
  return out;
}

// ------------------------------------------------------------------ the capsule

export interface CapsuleOpts {
  /** which enamel lot the shell came from (neighbours differ) */
  lot?: 1 | 2;
  /** who is inside. 'none': your pod, which opens, so it has an inside and no canopy (its pane is the breakable window, made by the game) */
  occupant?: 'adult' | 'child' | 'none';
  /** pod number on the shell ("2-08") */
  number?: string;
  /** frosted harder than the rest, over its number plates too */
  frosted?: boolean;
  /** which patches of the canopy have stayed clear, 0..15 */
  seed?: number;
}

/** the canopy as one curved pane, in Q, its uv telling the canopy's material who is behind it */
export function canopy(o: CapsuleOpts = {}, coarse = false): THREE.BufferGeometry {
  const seed = o.seed ?? 0, bits = (seed % 2 ? CanopyBit.mirror : 0) + (o.occupant === 'child' ? CanopyBit.child : 0) + (o.frosted ? CanopyBit.heavy : 0) + CanopyBit.seed * seed;
  // Strips up and down follow the bow; the round corners come from cutting each strip to the window's edge.
  const n = coarse ? 2 : 16, xs = Array.from({ length: n + 1 }, (_, i) => -Math.cos(Math.PI * i / n) * hw), h = LINTEL - SILL, pos: number[] = [], nor: number[] = [], uv: number[] = [];
  if (coarse) { const k = hw - CORNER * 0.5; xs.splice(0, 3, -hw, -k, k, hw); }
  const edge = (x: number) => { const over = Math.max(0, Math.abs(x) - (hw - CORNER)); return CORNER - Math.sqrt(Math.max(0, CORNER * CORNER - over * over)); };
  const put = (x: number, top: boolean) => {
    const e = edge(x), y = top ? LINTEL - e : SILL + e, a = Math.atan(2 * BOW * x / (hw * hw));
    pos.push(x, y, PANE_Z + BOW * (x / hw) ** 2); nor.push(Math.sin(a), 0, -Math.cos(a));
    // Seen from outside, its left is the pod's +x.
    uv.push(bits + 0.001 + 0.998 * (0.5 - x / (2 * hw)), (y - SILL) / h);
  };
  for (let i = 0; i + 1 < xs.length; i++) { const a = xs[i]!, b = xs[i + 1]!; put(a, false); put(a, true); put(b, true); put(a, false); put(b, true); put(b, false); }
  // The lit bar across the crown.
  const y = POD.head + 0.215, z = -POD.D - 0.036, l = 0.25, t = 0.011, q = [[-l, y - t], [-l, y + t], [l, y + t], [l, y - t]] as const;
  for (const i of [0, 1, 2, 0, 2, 3]) { pos.push(q[i]![0], q[i]![1], z); nor.push(0, 0, -1); uv.push(CanopyBit.lamp + 0.5, 0.5); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  return g;
}

/** the capsule, pivot-relative (Q moved so POD.pivotQ is the origin), upright */
export function capsule(o: CapsuleOpts = {}): Part {
  const p = new Part(), { W, D, C, foot, head, top } = POD, white: Paint = o.lot === 2 ? 'pearlWarm' : 'pearl', open = !o.occupant || o.occupant === 'none';
  const outline = oct(W, D, C);
  // --- shell: seven panels round the back and sides, split in three along the length; the dark core shows in the seams
  const breaks = [foot, 0.86, 1.56, head];
  for (let e = 1; e < 8; e++) {
    const a = outline[e]!, b = outline[(e + 1) % 8]!;
    for (let k = 0; k < 3; k++) p.add(white, edgeSlab(a, b, breaks[k]! + 0.006, breaks[k + 1]! - 0.006, 0.05, 0.004), { slide: true });
  }
  const core = oct(W - 0.035, D - 0.035, C - 0.01);
  for (let e = 1; e < 8; e++) p.add('plum', edgeSlab(core[e]!, core[(e + 1) % 8]!, foot, head, 0.02), { shade: 0.5 });
  // --- front: the canopy frame, its plum bezel and the gasket
  p.add(white, face([[-(W - C), foot], [W - C, foot], [W - C, head], [-(W - C), head]], window_(0), -D, 0.06, 0.008));
  p.add('plum', face(window_(0.05), window_(0, CORNER), -D - 0.025, 0.026, 0.009));
  p.add('rubber', face(window_(0.004), window_(-0.022), -D + 0.002, 0.04, 0.004));
  // --- foot cap
  p.add('plum', slab(oct(W + 0.03, D + 0.03, C + 0.01), foot, 0.02));
  p.add('plum', at(box(W * 2 - 0.3, 0.05, 0.08, 0.01), 0, foot * 0.5, -D - 0.05)); // kick plate lip
  // the sole: a sleeper's pod lies back and shows it to the room, so it is moulded like the reference's end cap
  p.add(white, at(box(1.1, 0.025, 0.86, 0.008), 0, -0.014, 0));
  for (const k of [-1, 1]) {
    p.add('plum', at(plate(roundRect(0.38, 0.26, 0.03, 3), 0.014, { holes: [roundRect(0.31, 0.19, 0.02, 3)], c: 0.004 }).rotateX(TURN), k * 0.3, -0.04, 0.16));
    p.add('black', at(box(0.32, 0.004, 0.2, 0), k * 0.3, -0.0285, 0.16));
    for (let i = 0; i < 6; i++) dark(p, at(box(0.31, 0.012, 0.008, 0.002), k * 0.3, -0.034, 0.16 - 0.075 + i * 0.03, 0.5));
  }
  for (const k of [-1, 1]) dark(p, at(box(0.04, 0.07, 0.04, 0.008), k * 0.16, -0.06, -0.3));
  p.add('stainless', at(cyl(0.018, 0.36, 12), 0, -0.095, -0.3, 0, 0, TURN)); // grab handle
  for (let i = 0; i < 10; i++) { const a = (i / 10) * Math.PI * 2; p.add('stainless', at(hexBolt(0.012), Math.cos(a) * 0.62, -0.0265, Math.sin(a) * 0.46, TURN)); }
  decal(p, 'hazard', [0, -0.028, -0.12], 0.5, 0.06, '-y');
  decal(p, 'warn', [0, -0.028, 0.32], 0.1, 0.09, '-y', Math.PI);
  // --- head cap: a stepped plum crown with a vent grille, a lifting handle and the umbilical coupling
  p.add('plum', slab(oct(W + 0.03, D + 0.03, C + 0.01), 0.24, 0.02).translate(0, head, 0));
  p.add('plum', slab(oct(W - 0.08, D - 0.08, C - 0.02), top - head - 0.24, 0.04).translate(0, head + 0.24, 0));
  p.add('black', at(box(0.56, 0.13, 0.02, 0.005), 0, head + 0.12, -D - 0.035));
  blades(p, 5, 0.54, 0.035, 0.012, 0.024, (g) => at(g, 0, head + 0.12, -D - 0.05));
  p.add('stainless', at(hoop(0.16, 0.022, 8, 14, Math.PI), 0, top, 0.1)); // handle
  dark(p, at(turn([[0, 0], [0.12, 0], [0.12, 0.05], [0.14, 0.055], [0.14, 0.08], [0.1, 0.085], [0.1, 0.06], [0, 0.06]], 22), 0, top - 0.01, -0.18)); // umbilical coupling
  // --- hinges down the left, latches down the right, the manual release box, the coolant ports
  hinge(p, 0.55); hinge(p, 1.75);
  latch(p, 0.72); latch(p, 1.6);
  p.add(white, at(box(0.1, 0.46, 0.36, 0.02), W + 0.05, 1.22, -0.08)); // release box
  p.add('black', at(box(0.03, 0.1, 0.24, 0.008), W + 0.088, 1.1, -0.08)); // pull slot
  p.add('red', at(box(0.03, 0.03, 0.18, 0.008), W + 0.115, 1.1, -0.08)); // the pull handle
  decal(p, 'emergency', [W + 0.101, 1.32, -0.08], 0.32, 0.1, '+x');
  port(p, 1, PORT.y, PORT.z); port(p, -1, PORT.y, PORT.z);
  // status LEDs above the release box, the stencil and number down the right flank, a maker's plate on the left
  for (const [z, c, k] of [[-0.2, 0x40ff9a, 2.4], [-0.16, 0x60b0ff, 2.4], [-0.12, 0xffb040, 1.2]] as const) p.lens(at(box(0.012, 0.025, 0.025, 0.003), W + 0.006, 1.96, z), c, k);
  sideDecal(p, 'unit', 1, 1.6, 0.18, 0.9, 0.11, TURN);
  if (o.number) { sideDecal(p, 'n2-' + o.number.slice(2), 1, 1.98, 0.2, 0.26, 0.1); p.add(white, at(box(0.24, 0.084, 0.012, 0.004), 0, 0.05, -D - 0.094)); decal(p, 'n2-' + o.number.slice(2), [0, 0.05, -D - 0.103], 0.2, 0.078, '-z'); }
  // frozen over: nothing says whose they are
  if (o.frosted) {
    decal(p, 'rime', [W + 0.007, 1.97, 0.2], 0.56, 0.3, '+x'); decal(p, 'rime', [W + 0.009, 1.99, 0.18], 0.44, 0.24, '+x', Math.PI);
    decal(p, 'rime', [0, 0.05, -D - 0.106], 0.56, 0.17, '-z'); decal(p, 'rime', [0.02, 0.05, -D - 0.109], 0.4, 0.15, '-z', Math.PI);
  }
  sideDecal(p, 'maker', -1, 1.2, 0.05, 0.36, 0.068);
  sideDecal(p, 'caution', -1, 0.78, -0.12, 0.3, 0.1);
  sideDecal(p, 'warn', 1, 0.5, -0.3, 0.08, 0.072);
  // the back: a ribbed spine and the ram lugs
  p.add('plum', at(box(0.34, head - foot - 0.2, 0.06, 0.012), 0, (head + foot) / 2, D + 0.03));
  blades(p, 9, 0.3, 0.05, 0.02, 0.18, (g) => at(g, 0, (head + foot) / 2, D + 0.06));
  for (const k of [-1, 1]) dark(p, at(box(0.06, 0.16, 0.14, 0.012), k * POD.ramLug.x, POD.ramLug.y, D + 0.06)), dark(p, at(cyl(0.04, 0.16, 14), k * POD.ramLug.x, POD.ramLug.y, POD.ramLug.z + 0.08, 0, 0, TURN));
  if (open) inside(p); else raw(p, 'podCanopy', canopy(o));
  // pivot-relative
  return new Part().merge(p, 0, -POD.pivotQ.y, -POD.pivotQ.z);
}

/** what is behind the canopy, for a pod that opens: the padded cradle, side rails, the light over the window */
function inside(p: Part) {
  const { W, D, foot, head, win } = POD, cz = D - 0.1;
  for (const [y0, y1, w] of [[0.12, 0.42, 0.56], [0.45, 0.8, 0.6], [0.83, 1.2, 0.62], [1.23, 1.56, 0.64], [1.6, 1.98, 0.42]] as const)
    p.add('pad', at(box(w, y1 - y0, 0.12, 0.045), 0, (y0 + y1) / 2, cz), { shade: 1.45, slide: true });
  for (const k of [-1, 1]) {
    p.add('pad', at(box(0.1, 0.3, 0.16, 0.04), k * 0.27, 1.8, cz - 0.05, 0, k * 0.35, 0), { shade: 1.45 }); // head wings
    p.add('pad', at(box(0.08, 1.0, 0.14, 0.035), k * 0.36, 0.9, cz - 0.02), { shade: 1.4 }); // side bolsters
    p.add('castGrey', at(box(0.05, head - foot - 0.1, 0.42, 0.01), k * (W - 0.12), (head + foot) / 2, 0.02)); // inner side rails
    p.add('black', at(box(0.02, 0.18, 0.22, 0.004), k * (W - 0.15), 0.32, -0.1)); // mist vents low on the sides
  }
  // The canopy's frame as you see it from your back: pearl panels with sunk screws, and the ridged seal the frost grows out of.
  const lining = -D + 0.062, ridge = (grow: number, z: number, d: number) => plate(window_(grow + 0.03, 0.2), d, { holes: [window_(grow)], c: 0.007 }).translate(0, 0, z);
  p.add('plum', ridge(-0.012, -D + 0.044, 0.05)).add('plum', ridge(0.017, -D + 0.05, 0.062)).add('plum', ridge(0.046, -D + 0.05, 0.044));
  const seams = [foot + 0.02, 0.62, 1.2, 1.78, head - 0.02], outer = W - 0.03, clear = hw + 0.074;
  for (const s of [-1, 1]) for (let i = 0; i < 4; i++) {
    const a = seams[i]! + 0.003, b = seams[i + 1]! - 0.003;
    p.add('pearl', at(box(outer - clear, b - a, 0.03, 0.005), s * (outer + clear) / 2, (a + b) / 2, lining), { slide: true });
    for (const y of [a + 0.05, b - 0.05]) p.add('stainless', turn([[0.0125, 0], [0.0125, 0.004], [0.0085, 0.004], [0.007, 0.001], [0, 0.001]], 18).rotateX(TURN).translate(s * (clear + 0.045), y, lining + 0.0135)).add('black', at(cyl(0.0045, 0.002, 6), s * (clear + 0.045), y, lining + 0.0165, TURN));
  }
  for (const [y0, y1] of [[foot, SILL - 0.07], [LINTEL + 0.07, head]] as const) p.add('pearl', at(box(clear * 2 - 0.006, y1 - y0, 0.03, 0.005), 0, (y0 + y1) / 2, lining));
  p.lens(at(box(win.hw * 2 - 0.1, 0.025, 0.02, 0.006), 0, win.y1 - 0.04, -D + 0.12), 0xbfe6ff, 2.2); // light bar over the window, inside
  p.lens(at(box(0.5, 0.02, 0.3, 0.006), 0, head - 0.02, 0.05), 0xbfe6ff, 1.4); // ceiling panel
  dark(p, at(box(win.hw * 2, 0.05, 0.12, 0.01), 0, POD.floor - 0.01, -0.35)); // floor plate
}

/** the lap bar's hinge line across the side rails (Q) */
export const LAP = { y: POD.floor + 0.98, z: -0.12 };
/** the padded lap bar across the occupant's hips, about its own hinge */
export function lapBar(): Part {
  const p = new Part(), arm = 0.36;
  for (const k of [-1, 1]) { p.add('castGrey', at(box(0.04, 0.06, arm, 0.012), k * 0.56, 0, -arm / 2)); p.add('castGrey', at(cyl(0.05, 0.06, 16), k * 0.56, 0, 0, 0, 0, TURN)); }
  p.add('castGrey', at(box(1.1, 0.05, 0.05, 0.012), 0, 0, -arm));
  p.add('pad', at(box(0.7, 0.1, 0.1, 0.04), 0, 0.01, -arm + 0.02), { shade: 1.3 });
  // The latch at its end, with the lock lamp let into it. (It was a strip hung 3 cm off the bar, and read as a stray yellow line.)
  p.add('castDark', at(box(0.1, 0.075, 0.075, 0.012), 0.45, 0, -arm)).add('black', at(cyl(0.013, 0.004, 16), 0.45, 0.0385, -arm));
  p.lens(at(cyl(0.008, 0.005, 16), 0.45, 0.04, -arm), 0xffb040, 1.2);
  return p;
}

/** the capsule's hinge-line clevises on the base (they don't turn), and the pin */
function trunnions(p: Part) {
  const { PH } = POD;
  for (const k of [-1, 1]) {
    p.add('plum', slab([[-0.05, -0.35], [0.05, -0.35], [0.05, 0.45], [-0.05, 0.45]], PH + 0.06, 0.012).translate(k * 0.9, 0.14, 0)); // cheek plate
    p.add('stainless', at(cyl(0.11, 0.06, 22), k * 0.96, PH, 0, 0, 0, TURN)); p.add('stainless', at(cyl(0.045, 0.04, 6), k * 1.0, PH, 0, 0, 0, TURN));
  }
  p.add('stainless', at(cyl(0.05, 1.86, 16), 0, PH, 0, 0, 0, TURN));
}

/** the skid base: rails, the foot cradle, the trunnions, the manifold with its valve and gauges, the tablet arm */
export function podBase(o: { lot?: 1 | 2; tablet?: boolean } = {}): Part {
  const p = new Part(), white: Paint = o.lot === 2 ? 'pearlWarm' : 'pearl';
  // rails: white end castings, plum channel between, feet
  for (const k of [-1, 1]) {
    p.add('plum', at(box(0.16, 0.14, 2.6, 0.02), k * 0.98, 0.07, 0.45));
    p.add(white, at(box(0.2, 0.18, 0.4, 0.04), k * 0.98, 0.09, -1.0)); p.add(white, at(box(0.2, 0.18, 0.4, 0.04), k * 0.98, 0.09, 1.9));
    for (const z of [-1.08, 1.98]) { p.add('stainless', at(cyl(0.07, 0.03, 16), k * 1.12, 0.015, z)); p.add('stainless', at(cyl(0.02, 0.02, 6), k * 1.12, 0.04, z)); }
    p.add('black', at(box(0.01, 0.07, 0.9, 0.003), k * 1.065, 0.075, 0.6));
  }
  for (const z of [-0.95, 0.55, 1.85]) p.add('plum', at(box(1.8, 0.1, 0.14, 0.015), 0, 0.05, z));
  // the foot cradle the capsule stands on when upright: a ribbed rubber top, white nose casting, hazard bar, LEDs
  p.add('plum', at(box(1.66, 0.18, 1.25, 0.03), 0, 0.23, -0.4));
  p.add('rubberGrey', at(box(1.5, 0.012, 1.1, 0.003), 0, 0.326, -0.4));
  for (let i = 0; i < 9; i++) p.add('rubberGrey', at(box(1.44, 0.008, 0.05, 0.003), 0, 0.335, -0.86 + i * 0.115));
  p.add(white, at(box(1.86, 0.24, 0.22, 0.06), 0, 0.12, -1.12));
  decal(p, 'hazard', [-0.45, 0.17, -1.232], 0.7, 0.08, '-z');
  decal(p, 'caution', [0.42, 0.14, -1.232], 0.6, 0.2, '-z');
  for (const [i, c] of ([0x60b0ff, 0x40ff9a, 0xffb040] as const).entries()) p.lens(at(cyl(0.012, 0.01, 8), -0.86 + i * 0.05, 0.12, -1.234, TURN), c, 3);
  trunnions(p);
  // rear post and ram clevises
  p.add('plum', at(box(1.5, 0.2, 0.22, 0.03), 0, 0.2, POD.ramBase.z));
  for (const k of [-1, 1]) for (const f of [-1, 1]) p.add('castGrey', at(box(0.05, 0.12, 0.14, 0.01), k * (POD.ramBase.x + f * 0.06), POD.ramBase.y + 0.04, POD.ramBase.z));
  // the manifold on the right rail: a white housing, a red handwheel, two gauges, braided feed lines in from the deck
  p.add(white, at(box(0.3, 0.46, 0.6, 0.04), 1.2, 0.3, 0.2));
  p.add('plum', at(box(0.32, 0.06, 0.62, 0.01), 1.2, 0.54, 0.2));
  p.add('red', at(hoop(0.085, 0.014, 8, 22), 1.36, 0.36, 0.05, 0, TURN)); // handwheel
  for (let k = 0; k < 3; k++) p.add('stainless', at(box(0.012, 0.16, 0.012, 0.003), 1.365, 0.36, 0.05, k * (Math.PI / 3), 0, 0));
  p.add('stainless', at(cyl(0.025, 0.06, 12), 1.34, 0.36, 0.05, 0, 0, TURN));
  for (const z of [0.26, 0.4]) { p.add('stainless', at(turn([[0, 0], [0.05, 0], [0.05, 0.028], [0.047, 0.031], [0.042, 0.031], [0.042, 0.026], [0, 0.026]], 22).rotateZ(-TURN), 1.346, 0.38, z)); p.lens(at(cyl(0.04, 0.003, 18, 0.0005), 1.374, 0.38, z, 0, 0, TURN), 0xd8f0ff, 0.5); }
  decal(p, 'ln2', [1.352, 0.2, 0.25], 0.36, 0.09, '+x');
  // the tablet arm off the front-right of the rail: post, elbow knuckle, and the bezel the live screen sits in
  if (o.tablet !== false) {
    dark(p, at(cyl(0.045, 1.0, 16), 1.16, 0.62, -0.92)); dark(p, at(cyl(0.07, 0.08, 18), 1.16, 0.14, -0.92));
    p.add('stainless', at(ball(0.06, 16, 10), 1.16, 1.14, -0.92));
    dark(p, bar([1.16, 1.14, -0.92], [1.3, 1.3, -1.06], 0.035, 12));
    const t = new Part();
    t.add(white, box(0.46, 0.34, 0.05, 0.03)); t.add(white, at(box(0.1, 0.06, 0.04, 0.01), 0, -0.2, 0.01));
    for (const k of [-1, 1]) dark(t, at(hoop(0.07, 0.014, 6, 10, Math.PI), k * 0.26, 0, 0.01, 0, 0, -k * TURN));
    for (let i = 0; i < 4; i++) t.lens(at(box(0.035, 0.018, 0.01, 0.003), -0.1 + i * 0.05, -0.21, -0.028), i === 0 ? 0x40ff9a : 0x7fe0ff, i === 0 ? 2.4 : 1.5);
    p.mergeAt(t, TABLET);
  }
  return p;
}
/** the tablet's frame in P: the live screen faces -z of this frame */
const TABLET_TILT = 0.32, TABLET_YAW = -0.62;
export const TABLET = new THREE.Matrix4().compose(new THREE.Vector3(1.34, 1.36, -1.1), new THREE.Quaternion().setFromEuler(new THREE.Euler(TABLET_TILT, TABLET_YAW, 0, 'YXZ')), new THREE.Vector3(1, 1, 1));

/** the capsule's ram lug for side k, in P, at `tilt` */
export function lugAt(tilt: number, k: number) {
  const v = new THREE.Vector3(k * POD.ramLug.x, POD.ramLug.y - POD.pivotQ.y, POD.ramLug.z - POD.pivotQ.z + 0.08);
  return v.applyAxisAngle(new THREE.Vector3(1, 0, 0), tilt).add(new THREE.Vector3(0, POD.PH, 0));
}
/** a coupling's mouth, in P, at `tilt` (the braided hose runs from here down to the manifold) */
export function portAt(tilt: number, k: number) {
  const v = new THREE.Vector3(k * (POD.W + COUPLE.reach), PORT.y - POD.pivotQ.y, PORT.z - POD.pivotQ.z);
  return v.applyAxisAngle(new THREE.Vector3(1, 0, 0), tilt).add(new THREE.Vector3(0, POD.PH, 0));
}
/** what spans the base and the capsule while it is at `tilt`: the two rams, and the braided hoses from its ports, in P */
export function podRig(tilt: number): Part {
  const p = new Part();
  for (const k of [-1, 1]) {
    const lug = lugAt(tilt, k), base = new THREE.Vector3(k * POD.ramBase.x, POD.ramBase.y, POD.ramBase.z);
    const d = lug.clone().sub(base), L = d.length(); d.normalize();
    const c1 = base.clone().addScaledVector(d, Math.min(0.78, L - 0.08)), r0 = lug.clone().addScaledVector(d, -Math.min(0.95, L - 0.05));
    dark(p, bar(base, c1, 0.058, 16)); p.add('stainless', bar(c1.clone().addScaledVector(d, -0.02), c1.clone().addScaledVector(d, 0.03), 0.068, 16)); p.add('aluminium', bar(r0, lug, 0.03, 12));
    const a = portAt(tilt, k), b = new THREE.Vector3(k > 0 ? 1.2 : -1.02, k > 0 ? 0.6 : 0.2, k > 0 ? 0.42 : 0.7), drop = b.clone().add(new THREE.Vector3(0, 0.14, 0));
    const run = new THREE.CatmullRomCurve3([a, a.clone().add(new THREE.Vector3(k * 0.1, -0.015, 0)), a.clone().lerp(drop, 0.5).add(new THREE.Vector3(k * 0.12, 0.03, 0)), drop, b]);
    const line = run.getSpacedPoints(22).map((v) => v.toArray() as V3);
    p.add('hoseBraid', tube(line, 0.042, 12, { swap: true }));
    const mid = run.getPointAt(0.5), way = run.getTangentAt(0.5); ferrule(p, mid.toArray() as V3, way.toArray() as V3);
    ferrule(p, [b.x, b.y - 0.04, b.z], [0, 1, 0]);
  }
  return p;
}

/** colliders for a pod at `tilt` (P, axis-aligned boxes before the pod's yaw) */
export function podSolids(p: Prop, tilt: number) {
  p.solid([0, 0.17, 0.45], [1.05, 0.17, 1.55]); // base
  if (tilt < 0.1) return; // an upright pod's walls are built by the level (it can be walked into)
  // a reclined capsule as three stepped boxes down its back
  p.solid([0, 0.85, -0.27], [0.8, 0.65, 0.58]);
  p.solid([0, 1.6, 0.75], [0.8, 0.8, 0.45]);
  p.solid([0, 2.15, 1.6], [0.8, 0.65, 0.4]);
}

/** Place a pod: what you see, and what the level has to know (colliders and the live tablet). */
export function placePod(b: LevelBuilder, look: Part, fixed: Prop, x: number, y: number, z: number, yaw = 0) { look.place(b, [x, y, z], yaw); fixed.place(b, x, y, z, yaw); }

/** a whole sleeping pod (base, capsule at its tilt, rams, hoses), in P */
export function podBody(o: CapsuleOpts & { tilt?: number; tablet?: boolean } = {}): Part {
  const tilt = o.tilt ?? POD.REST, p = podBase({ lot: o.lot, tablet: o.tablet });
  p.merge(capsule({ occupant: 'adult', ...o }), 0, POD.PH, 0, 0, tilt);
  return p.merge(podRig(tilt));
}
/** The same, stood in the level with its colliders and its live vitals screen. */
export function sleeperPod(b: LevelBuilder, o: CapsuleOpts & { tilt?: number; screen?: 'podVitals' | 'pod' | false }, x: number, y: number, z: number, yaw = 0) {
  const fixed = new Prop(); podSolids(fixed, o.tilt ?? POD.REST);
  if (o.screen !== false) tabletScreen(fixed, o.screen ?? 'podVitals', o.number ? 'POD ' + o.number : 'POD');
  placePod(b, podBody(o), fixed, x, y, z, yaw);
}

/** the live screen in a pod base's tablet: 'podVitals' a sleeper's, 'pod' your pod's unit display */
export function tabletScreen(p: Prop, kind: 'pod' | 'podVitals', label: string) {
  const c = new THREE.Vector3(0, 0.01, -0.028).applyMatrix4(TABLET);
  p.live(kind, [c.x, c.y, c.z], 0.38, 0.27, label, TABLET_TILT, TABLET_YAW);
}

/** a decal from the vault's sheet stuck flat on the level (signs, bay numbers) */
export function wallDecal(b: LevelBuilder, cell: string, c: [number, number, number], w: number, h: number, face: '-z' | '+z' | '+x' | '-x' | '+y') {
  const p = new Part(); decal(p, cell, c, w, h, face); p.place(b, [0, 0, 0]);
}
