// The cryo-stasis unit: the pod every sleeper aboard Aegis-9 lies in (reference: reference-images/cryo-pod.jpeg).
// An octagonal off-white composite capsule with gunmetal end caps, a long framed canopy of frosted glass, hinge
// knuckles down one side and clamp latches down the other, an EMERGENCY MANUAL RELEASE box, braided coolant hoses
// into a base manifold, a vitals tablet on an arm, and a skid base it pivots on: sleepers lie back at REST (50°),
// and a thaw swings the capsule upright on its rams so the occupant can step out (your pod does, in the cold open).
//
// Frames (metres):
//   capsule Q: foot bottom y = 0, up the capsule's length +y, window side -z (front), x across. Built in Q, then moved
//              so the pivot (PIVOT_Q, the back-bottom hinge line) is the origin.
//   pod P:     origin on the floor under the pivot, front -z, pivot at (0, PH, 0). The capsule turns about the pivot's
//              x axis: a positive angle lays its head back (+z).
// Everything is a Prop (furniture.ts) so it merges into the level, or becomes a live object (your pod's capsule).
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { Prop } from '../../game/furniture';
import type { LevelBuilder } from '../../game/level';
import { at, cbox, cyl, sphere, torus, rod, fins, plan, norm, mirrorX, type P2 } from '../../render/models';
import { sag } from '../foundry/props';

type G = THREE.BufferGeometry;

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
const SHEET = 2048;
type Cell = [number, number, number, number];
const CELLS: Record<string, Cell> = {
  caution: [0, 0, 600, 200], emergency: [600, 0, 560, 170], hazard: [1160, 0, 600, 80], warn: [1760, 0, 180, 160],
  unit: [0, 220, 900, 110], maker: [900, 220, 640, 120], lidLock: [1540, 220, 500, 120], vent: [1160, 90, 600, 100],
  bay1: [0, 900, 640, 300], bay3: [640, 900, 640, 300], bay2: [1280, 900, 640, 300], ln2: [0, 1220, 700, 180], stacks: [700, 1220, 1000, 180],
  noStep: [1700, 1220, 340, 110],
};
/** pod numbers 2-01 … 2-16 and the stacks' rack labels */
for (let i = 1; i <= 16; i++) CELLS[`n2-${String(i).padStart(2, '0')}`] = [((i - 1) % 8) * 256, 360 + Math.floor((i - 1) / 8) * 110, 256, 100];
for (let i = 0; i < 12; i++) CELLS[`rack${i}`] = [(i % 6) * 340, 600 + Math.floor(i / 6) * 140, 340, 130];
export const RACK_LABELS = ['1-A', '1-B', '1-C', '1-D', '1-E', '1-F', '3-A', '3-B', '3-C', '3-D', '3-E', '3-F'];

function drawSheet(): HTMLCanvasElement {
  const c = document.createElement('canvas'); c.width = c.height = SHEET;
  const x = c.getContext('2d')!;
  const F = '"DIN Condensed", "DIN Alternate", "Arial Narrow", "Helvetica Neue", sans-serif';
  const wear = (r: Cell, k = 0.35) => { // scuffs and lost ink, so no label reads as freshly printed
    x.save(); x.globalCompositeOperation = 'destination-out';
    let s = r[0] * 7 + r[1] * 3 + 11; const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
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
  // LID RELEASE: CRYO CONTROL ONLY (no AI's name on station hardware)
  { const r = CELLS.lidLock; label(r, '#f1efe8', '#c8202a'); text('LID RELEASE', r[0] + 26, r[1] + 42, 46, '#c8202a'); text('CRYO CONTROL ONLY · DO NOT FORCE', r[0] + 26, r[1] + 86, 26, '#1a1a1a', 'left', '600'); wear(r, 0.4); }
  { const r = CELLS.vent; label(r, '#2a2f35', '#e9c21c'); text('VENT · DO NOT OBSTRUCT', r[0] + 300, r[1] + 52, 44, '#e9c21c', 'center'); wear(r, 0.4); }
  { const r = CELLS.noStep; label(r, '#e9c21c', '#161410'); text('NO STEP', r[0] + 170, r[1] + 56, 56, '#161410', 'center'); wear(r, 0.6); }
  { const r = CELLS.ln2; text('LN2 SUPPLY ▶ ▶', r[0] + 10, r[1] + 90, 120, 'rgba(225,232,238,0.9)', 'left', '600'); wear(r, 0.5); }
  { const r = CELLS.stacks; text('STASIS STACKS · AUTHORISED', r[0] + 10, r[1] + 90, 92, 'rgba(225,232,238,0.9)', 'left', '600'); wear(r, 0.5); }
  for (const [k, t] of [['bay1', 'BAY 1'], ['bay3', 'BAY 3'], ['bay2', 'BAY 2']] as const) { const r = CELLS[k]; text(t, r[0] + r[2] / 2, r[1] + r[3] / 2, 230, 'rgba(232,238,242,0.95)', 'center', '600'); wear(r, 0.9); }
  for (let i = 1; i <= 16; i++) { const k = `n2-${String(i).padStart(2, '0')}`, r = CELLS[k]; text(`2-${String(i).padStart(2, '0')}`, r[0] + r[2] / 2, r[1] + 54, 92, 'rgba(30,34,40,0.95)', 'center', '600'); wear(r, 0.5); }
  RACK_LABELS.forEach((t, i) => { const r = CELLS[`rack${i}`]; x.fillStyle = '#e9c21c'; x.fillRect(r[0] + 10, r[1] + 10, 22, r[3] - 20); text(t, r[0] + 50, r[1] + 66, 120, 'rgba(232,238,242,0.95)', 'left', '600'); wear(r, 0.6); });
  return c;
}

/** the canopy's frost: thick ferns grown in from the frame over a dense veil: who is inside is barely a shadow */
export function frostTexture(seed: number, W = 256, H = 512, clear = 0.8): HTMLCanvasElement {
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const x = c.getContext('2d')!;
  let s = seed; const r = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  const g = x.createRadialGradient(W / 2, H * 0.52, 10, W / 2, H * 0.52, Math.max(W, H) * 0.6);
  // dense all over (Chris: the sleepers should be almost hidden): only a faint shadow shows through the middle
  g.addColorStop(0, `rgba(222,238,250,${clear})`); g.addColorStop(0.5, `rgba(228,241,251,${Math.min(0.95, clear + 0.08)})`); g.addColorStop(0.85, 'rgba(236,246,252,0.95)'); g.addColorStop(1, 'rgba(244,250,254,0.99)');
  x.fillStyle = g; x.fillRect(0, 0, W, H);
  for (let i = 0; i < W * H / 14; i++) { const px = r() * W, py = r() * H, e = Math.min(px, W - px, py, H - py) / (W / 2); x.fillStyle = `rgba(248,252,255,${(0.04 + r() * 0.3) * (1.1 - e)})`; x.fillRect(px, py, 1 + r() * 1.5, 1 + r() * 1.5); }
  x.lineCap = 'round';
  const fern = (px: number, py: number, a: number, len: number, w: number, d: number) => {
    if (d <= 0 || len < 2) return;
    const ex = px + Math.cos(a) * len, ey = py + Math.sin(a) * len;
    x.strokeStyle = `rgba(252,254,255,${0.16 + d * 0.13})`; x.lineWidth = w; x.beginPath(); x.moveTo(px, py); x.lineTo(ex, ey); x.stroke();
    const n = 2 + Math.floor(r() * 3);
    for (let k = 1; k <= n; k++) { const t = k / (n + 1), bx = px + (ex - px) * t, by = py + (ey - py) * t, bl = len * (0.35 + r() * 0.25) * (1 - t * 0.5); fern(bx, by, a + 1.05, bl, w * 0.6, d - 1); fern(bx, by, a - 1.05, bl, w * 0.6, d - 1); }
    fern(ex, ey, a + (r() - 0.5) * 0.4, len * 0.7, w * 0.8, d - 1);
  };
  for (let i = 0; i < 110; i++) {
    const side = Math.floor(r() * 4), t = r(), inset = r() * r() * 30;
    const [px, py, a] = side === 0 ? [t * W, inset, Math.PI / 2] : side === 1 ? [t * W, H - inset, -Math.PI / 2] : side === 2 ? [inset, t * H, 0] : [W - inset, t * H, Math.PI];
    fern(px, py, a + (r() - 0.5) * 1.6, 8 + r() * 26, 1.1, 3);
  }
  // condensation run-off: faint clearer tracks down the pane
  x.save(); x.globalCompositeOperation = 'destination-out';
  for (let i = 0; i < 5; i++) { let px = W * (0.15 + r() * 0.7), py = H * (0.05 + r() * 0.4); x.strokeStyle = 'rgba(0,0,0,0.14)'; x.lineWidth = 1.5 + r() * 2; x.beginPath(); x.moveTo(px, py); const L = H * (0.2 + r() * 0.5); for (let k = 0; k < L; k += 6) { px += (r() - 0.5) * 2; py += 6; x.lineTo(px, py); } x.stroke(); }
  x.restore();
  return c;
}

let shared: Record<string, THREE.Material> | null = null;
/** the pods' own materials: the decal sheet, the lit frosted canopy (two growths, so neighbours differ) */
export function podMaterials(): Record<string, THREE.Material> {
  if (shared) return shared;
  const sheet = new THREE.CanvasTexture(drawSheet()); sheet.colorSpace = THREE.SRGBColorSpace; sheet.anisotropy = 8;
  const decal = new THREE.MeshStandardMaterial({ map: sheet, transparent: true, roughness: 0.55, metalness: 0, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  decal.name = 'podDecal';
  const frost = (seed: number, name: string) => {
    const t = new THREE.CanvasTexture(frostTexture(seed)); t.colorSpace = THREE.SRGBColorSpace;
    // lit from inside: the frost glows faintly with the pod's own light, and still catches the room's
    const m = new THREE.MeshStandardMaterial({ map: t, color: 0xe6f4ff, transparent: true, roughness: 0.28, metalness: 0, emissive: 0x7fb6e0, emissiveMap: t, emissiveIntensity: 0.42, depthWrite: false, side: THREE.DoubleSide, envMapIntensity: 1.2 });
    m.name = name; return m;
  };
  shared = { podDecal: decal, podFrost: frost(2071, 'podFrost'), podFrost2: frost(9113, 'podFrost2') };
  return shared;
}
/** register the pods' materials with a level (static pods) and the game's set (your pod's live capsule) */
export function registerPodMaterials(b: LevelBuilder) {
  for (const name of ['podDecal', 'podFrost', 'podFrost2']) b.derive(name, 'steel', () => podMaterials()[name]!); // made when the level is built (not in headless tests)
}
export function ensurePodMaterials(mats: Record<string, THREE.Material>) { for (const [n, m] of Object.entries(podMaterials())) mats[n] ??= m; }

// ------------------------------------------------------------------ geometry helpers

const oct = (W: number, D: number, C: number): P2[] => [[-W + C, -D], [W - C, -D], [W, -D + C], [W, D - C], [W - C, D], [-W + C, D], [-W, D - C], [-W, -D + C]];
function rrect<T extends THREE.Path = THREE.Shape>(x0: number, y0: number, x1: number, y1: number, r: number, path: T = new THREE.Shape() as unknown as T): T {
  path.moveTo(x0 + r, y0); path.lineTo(x1 - r, y0); path.quadraticCurveTo(x1, y0, x1, y0 + r); path.lineTo(x1, y1 - r); path.quadraticCurveTo(x1, y1, x1 - r, y1);
  path.lineTo(x0 + r, y1); path.quadraticCurveTo(x0, y1, x0, y1 - r); path.lineTo(x0, y0 + r); path.quadraticCurveTo(x0, y0, x0 + r, y0);
  return path;
}
/** a plate with a hole in it (window frames, bezels), in the xy plane, `depth` along -z from z = 0 */
function framePlate(outer: THREE.Shape, hole: THREE.Path, depth: number, bevel = 0.008): G {
  outer.holes = [hole];
  const g = new THREE.ExtrudeGeometry(outer, { depth: depth - bevel * 2, bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel, bevelOffset: -bevel, bevelSegments: 1, curveSegments: 8 });
  g.translate(0, 0, -depth + bevel);
  return norm(g, 1);
}
/** a panel along an outline edge (a→b in x,z), from y0 to y1, `t` thick, its outer face on the edge */
function edgeSlab(a: P2, b: P2, y0: number, y1: number, t: number, inset = 0): G {
  const dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz), nx = dz / L, nz = -dx / L; // outward for a CCW-in-xz outline
  const g = cbox(L - inset * 2, y1 - y0, t, 0.006);
  return at(g, (a[0] + b[0]) / 2 - nx * t / 2, (y0 + y1) / 2, (a[1] + b[1]) / 2 - nz * t / 2, 0, Math.atan2(-dz, dx));
}
/** a decal quad from the sheet, centred at c, facing `face`, rotated `roll` in its own plane */
function decal(p: Prop, cell: string, c: [number, number, number], w: number, h: number, face: '-z' | '+z' | '+x' | '-x' | '+y' | '-y', roll = 0) {
  const r = CELLS[cell]; if (!r) return;
  const g = new THREE.PlaneGeometry(w, h);
  const uv = g.getAttribute('uv') as THREE.BufferAttribute;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, (r[0] + uv.getX(i) * r[2]) / SHEET, 1 - (r[1] + (1 - uv.getY(i)) * r[3]) / SHEET);
  if (roll) g.rotateZ(roll);
  if (face === '-z') g.rotateY(Math.PI); else if (face === '+x') g.rotateY(Math.PI / 2); else if (face === '-x') g.rotateY(-Math.PI / 2); else if (face === '+y') g.rotateX(-Math.PI / 2); else if (face === '-y') g.rotateX(Math.PI / 2);
  g.translate(c[0], c[1], c[2]);
  p.parts.push({ mat: 'podDecal', g, raw: true });
}
/** decal on a face of the pod (a ±x side face here, at height y, offset along z) */
const sideDecal = (p: Prop, cell: string, side: 1 | -1, y: number, z: number, w: number, h: number, roll = 0) => decal(p, cell, [side * (POD.W + 0.004), y, z], w, h, side > 0 ? '+x' : '-x', roll);

/** a hinge: knuckle barrel on the front-left corner, a leaf onto the frame and one onto the side, bolted */
function hinge(p: Prop, y: number) {
  const x = -POD.W + 0.03, z = -POD.D + 0.03;
  p.add('gunmetal', at(cyl(0.058, 0.32, 16), x - 0.02, y, z - 0.02));
  for (const k of [-1, 1]) p.add('steel', at(cyl(0.064, 0.012, 16), x - 0.02, y + k * 0.105, z - 0.02)); // knuckle seams
  p.add('steel', at(cyl(0.022, 0.38, 8), x - 0.02, y, z - 0.02)); // the pin
  p.add('gunmetal', at(cbox(0.2, 0.26, 0.03, 0.008), x + 0.12, y, -POD.D - 0.012)); // frame leaf
  p.add('gunmetal', at(cbox(0.03, 0.26, 0.24, 0.008), -POD.W - 0.012, y, z + 0.12)); // side leaf
  for (const [bx, by] of [[0.07, 0.08], [0.17, 0.08], [0.07, -0.08], [0.17, -0.08]]) {
    p.add('steel', at(cyl(0.014, 0.012, 6), x + bx, y + by, -POD.D - 0.03, Math.PI / 2));
    p.add('steel', at(cyl(0.014, 0.012, 6), -POD.W - 0.03, y + by, z + bx, 0, 0, Math.PI / 2));
  }
}
/** a clamp latch on the front-right corner: a base block, the over-centre lever and its hook onto the frame */
function latch(p: Prop, y: number) {
  const x = POD.W - 0.02, z = -POD.D + 0.02;
  p.add('gunmetal', at(cbox(0.05, 0.22, 0.2, 0.01), POD.W + 0.02, y, z + 0.11)); // base on the side
  p.add('gunmetal', at(cbox(0.12, 0.2, 0.05, 0.01), x - 0.05, y, -POD.D - 0.022)); // keeper on the frame
  p.add('steel', at(cbox(0.035, 0.3, 0.04, 0.008), x + 0.035, y + 0.02, z - 0.03, -0.35, 0, 0)); // lever
  p.add('steel', at(cyl(0.018, 0.09, 8), x + 0.035, y - 0.1, z - 0.01, 0, 0, Math.PI / 2)); // pivot
  p.add('steel', at(torus(0.035, 0.009, 5, 10, Math.PI), x + 0.035, y + 0.17, z - 0.07, 0, Math.PI / 2, 0)); // finger loop
}
/** a side port: a flanged boss and a chrome elbow fitting turning down toward the base */
function port(p: Prop, side: 1 | -1, y: number, z: number) {
  p.add('gunmetal', at(cyl(0.1, 0.05, 20), side * (POD.W + 0.02), y, z, 0, 0, Math.PI / 2));
  p.add('steel', at(cyl(0.07, 0.07, 16), side * (POD.W + 0.075), y, z, 0, 0, Math.PI / 2));
  for (let k = 0; k < 6; k++) { const a = (k / 6) * Math.PI * 2; p.add('steel', at(cyl(0.011, 0.02, 6), side * (POD.W + 0.05), y + Math.cos(a) * 0.082, z + Math.sin(a) * 0.082, 0, 0, Math.PI / 2)); }
  // elbow: a quarter torus from horizontal (out of the port) to vertical (down)
  const R = 0.07, e0 = torus(R, 0.042, 8, 10, Math.PI / 2); // quarter circle about (0,-R): leaves (0,0) along +x, ends at (R,-R) heading down
  e0.translate(0, -R, 0);
  p.add('pipe', at(side < 0 ? mirrorX(e0) : e0, side * (POD.W + 0.11), y, z));
}

// ------------------------------------------------------------------ the sleeper

/** a suited sleeper, standing in Q at the capsule's floor (the pod lies them back). `child`: a smaller suit, head bigger for its size */
export function sleeper(p: Prop, child = false) {
  const s = child ? 0.7 : 1, hs = child ? 1.18 : 1, y0 = POD.floor, z0 = -0.02;
  const S = (g: G, x: number, y: number, z: number) => at(g, x * s, y0 + y * s, z0 + z * s, 0, 0, 0, s);
  const suit = 'padded~c', plate = 'gunmetal~c', shell = 'podWhite~c';
  for (const k of [-1, 1]) {
    p.add(plate, S(cbox(0.12, 0.13, 0.27, 0.03), k * 0.11, 0.065, -0.04)); // boots
    p.add(suit, S(rod([0, 0.13, 0], [0, 0.48, -0.01], 0.064, 12), k * 0.11, 0, 0)); // shins
    p.add(shell, S(sphere(0.07, 12, 8), k * 0.11, 0.5, -0.05)); // knee caps
    p.add(suit, S(rod([0, 0.5, 0], [0, 0.88, 0.01], 0.085, 12), k * 0.11, 0, 0)); // thighs
    p.add(shell, S(sphere(0.095, 14, 10), k * 0.245, 1.42, 0)); // shoulder bells
    p.add(suit, S(rod([0, 1.4, 0], [0.03, 1.12, -0.03], 0.055, 10), k * 0.27, 0, 0)); // upper arms
    p.add(plate, S(cyl(0.06, 0.08, 10), k * 0.285, 1.08, -0.035)); // elbow ring
    p.add(suit, S(rod([0, 1.05, -0.04], [-0.02, 0.84, -0.1], 0.048, 10), k * 0.29, 0, 0)); // forearms
    p.add(plate, S(cbox(0.07, 0.12, 0.06, 0.02), k * 0.27, 0.78, -0.11)); // gloves
  }
  p.add(plate, S(cbox(0.36, 0.17, 0.24, 0.04), 0, 0.95, 0)); // belt and hip ring
  p.add(suit, S(cbox(0.4, 0.42, 0.25, 0.08), 0, 1.2, 0)); // torso
  p.add(shell, S(cbox(0.34, 0.26, 0.06, 0.03), 0, 1.3, -0.13)); // chest plate
  p.add(plate, S(cbox(0.12, 0.08, 0.03, 0.01), 0.07, 1.27, -0.165)); // suit controls
  p.add(plate, S(at(torus(0.1, 0.028, 6, 18), 0, 0, 0, Math.PI / 2), 0, 1.5, 0)); // neck ring
  // the helmet: a shell, a dark visor across the front, a crest
  const hy = 1.67, hr = 0.14 * hs;
  p.add(shell, S(at(sphere(hr, 18, 14), 0, 0, 0, 0, 0, 0, [1, 1.08, 1.04]), 0, hy, 0.01));
  const visor = new THREE.SphereGeometry(hr * 1.035, 18, 10, Math.PI * 1.17, Math.PI * 0.66, Math.PI * 0.3, Math.PI * 0.34);
  p.add('robotDark', S(norm(visor, 1), 0, hy, 0.01));
  p.add(plate, S(cbox(0.04, 0.05, hr * 2, 0.01), 0, hy + hr * 1.02, 0.01));
  // life-support lines from the chest into the cradle behind
  for (const k of [-1, 1]) p.add('hoseBlue', at(sag([k * 0.15 * s, y0 + 1.2 * s, z0 - 0.05 * s], [k * 0.28, y0 + 1.25 * s, 0.4], 0.06, 0.018, 8), 0, 0, 0));
}

// ------------------------------------------------------------------ the capsule

export interface CapsuleOpts {
  /** which composite lot the shell came from (neighbours differ) */
  lot?: 1 | 2;
  /** who is inside: a sleeper, a child, nobody (your pod, or the stacks' far copies skip it) */
  occupant?: 'adult' | 'child' | 'none';
  /** the canopy: frosted glass (a sleeper's), none (your pod: its pane is the breakable window, made by the game) */
  glass?: 'frost' | 'frost2' | 'none';
  /** pod number on the shell ("2-08") */
  number?: string;
  /** far copies for the stacks: no interior, no small fittings, no decals */
  far?: boolean;
  /** your pod: no lap bar in the merge (it is its own moving part) */
  ownLapBar?: boolean;
}

/** the capsule, pivot-relative (Q moved so POD.pivotQ is the origin), upright */
export function capsule(o: CapsuleOpts = {}): Prop {
  const p = new Prop(), { W, D, C, foot, head, top, win } = POD, white = o.lot === 2 ? 'podWhite2' : 'podWhite', far = !!o.far;
  const outline = oct(W, D, C);
  // --- shell: seven panels round the back and sides, split in three along the length; the gunmetal core shows in the seams
  const breaks = [foot, 0.86, 1.56, head];
  for (let e = 1; e < 8; e++) {
    const a = outline[e]!, b = outline[(e + 1) % 8]!;
    for (let k = 0; k < 3; k++) p.add(white, edgeSlab(a, b, breaks[k]! + 0.006, breaks[k + 1]! - 0.006, 0.05, 0.004));
  }
  // the gunmetal core that shows in the seams: the same seven faces, set in (open at the front, where the canopy is)
  const core = oct(W - 0.035, D - 0.035, C - 0.01);
  for (let e = 1; e < 8; e++) p.add('gunmetal', edgeSlab(core[e]!, core[(e + 1) % 8]!, foot, head, 0.02));
  // --- front: the canopy frame, its gunmetal bezel and the gasket
  {
    const outer = new THREE.Shape([new THREE.Vector2(-(W - C), foot), new THREE.Vector2(W - C, foot), new THREE.Vector2(W - C, head), new THREE.Vector2(-(W - C), head)]);
    p.add(white, at(framePlate(outer, rrect(-win.hw, win.y0, win.hw, win.y1, win.r, new THREE.Path()), 0.06), 0, 0, -D + 0.06));
    if (!far) {
      const bez = rrect(-win.hw - 0.05, win.y0 - 0.045, win.hw + 0.05, win.y1 + 0.045, win.r + 0.05);
      p.add('gunmetal', at(framePlate(bez, rrect(-win.hw, win.y0, win.hw, win.y1, win.r, new THREE.Path()), 0.025, 0.006), 0, 0, -D - 0.0));
      const gk = rrect(-win.hw, win.y0, win.hw, win.y1, win.r);
      p.add('rubber', at(framePlate(gk, rrect(-win.hw + 0.025, win.y0 + 0.025, win.hw - 0.025, win.y1 - 0.025, win.r - 0.02, new THREE.Path()), 0.03, 0.004), 0, 0, -D + 0.075));
    }
  }
  // the chamfer faces either side of the canopy (part of the frame): fill them so the front reads as one moulding
  // (outline edge 0 is the front face itself, covered by the frame plate above)
  // --- foot cap
  p.add('gunmetal', at(plan(oct(W + 0.03, D + 0.03, C + 0.01), foot, 0.02), 0, 0, 0));
  if (!far) {
    p.add('gunmetal', at(cbox(W * 2 - 0.3, 0.05, 0.08, 0.01), 0, foot * 0.5, -D - 0.05)); // kick plate lip
    // the sole: a sleeper's pod lies back and shows it to the room, so it is moulded like the reference's end cap
    p.add(white, at(cbox(1.1, 0.025, 0.86, 0.008), 0, -0.014, 0));
    for (const k of [-1, 1]) { p.add('vent', at(cbox(0.32, 0.012, 0.2, 0.004), k * 0.3, -0.032, 0.16)); p.add('steel', at(cbox(0.36, 0.014, 0.24, 0.004), k * 0.3, -0.03, 0.16)); }
    for (const k of [-1, 1]) p.add('gunmetal', at(cbox(0.04, 0.07, 0.04, 0.008), k * 0.16, -0.06, -0.3));
    p.add('steel', at(cyl(0.018, 0.36, 10), 0, -0.095, -0.3, 0, 0, Math.PI / 2)); // grab handle
    for (let i = 0; i < 10; i++) { const a = (i / 10) * Math.PI * 2; p.add('steel', at(cyl(0.014, 0.01, 6), Math.cos(a) * 0.62, -0.03, Math.sin(a) * 0.46)); }
    decal(p, 'hazard', [0, -0.028, -0.12], 0.5, 0.06, '-y');
    decal(p, 'warn', [0, -0.028, 0.32], 0.1, 0.09, '-y', Math.PI);
  }
  // --- head cap: a stepped gunmetal crown with a vent grille, a lifting handle and the umbilical coupling
  p.add('gunmetal', at(plan(oct(W + 0.03, D + 0.03, C + 0.01), 0.24, 0.02), 0, head, 0));
  p.add('gunmetal', at(plan(oct(W - 0.08, D - 0.08, C - 0.02), top - head - 0.24, 0.04), 0, head + 0.24, 0));
  if (!far) {
    p.add('vent', at(cbox(0.56, 0.13, 0.02, 0.005), 0, head + 0.12, -D - 0.035));
    p.add('steel', at(fins(5, 0.54, 0.035, 0.012, 0.024), 0, head + 0.12, -D - 0.05));
    p.add('emi_7fe0ff_2.4', at(cbox(0.5, 0.018, 0.01, 0.003), 0, head + 0.215, -D - 0.035)); // status bar across the crown
    p.add('steel', at(torus(0.16, 0.022, 6, 14, Math.PI), 0, top, 0.1, 0, 0, 0)); // handle
    p.add('gunmetal', at(cyl(0.12, 0.08, 18), 0, top + 0.03, -0.18), at(torus(0.12, 0.02, 6, 18), 0, top + 0.07, -0.18, Math.PI / 2)); // umbilical coupling
  }
  if (!far) {
    // --- hinges down the left, latches down the right, the manual release box, side ports
    hinge(p, 0.55); hinge(p, 1.75);
    latch(p, 0.72); latch(p, 1.6);
    p.add(white, at(cbox(0.1, 0.46, 0.36, 0.02), W + 0.05, 1.22, -0.08)); // release box
    p.add('gunmetal', at(cbox(0.03, 0.1, 0.24, 0.008), W + 0.1, 1.1, -0.08)); // pull slot
    p.add('steel', at(cbox(0.03, 0.03, 0.18, 0.008), W + 0.12, 1.1, -0.08)); // the pull handle
    decal(p, 'emergency', [W + 0.101, 1.32, -0.08], 0.32, 0.1, '+x');
    port(p, 1, PORT.y, PORT.z); port(p, -1, PORT.y, PORT.z);
    // status LEDs above the release box, the stencil and number down the right flank, a maker's plate on the left
    p.add('emi_40ff9a_3', at(cbox(0.012, 0.025, 0.025, 0.003), W + 0.006, 1.96, -0.2));
    p.add('emi_60b0ff_3', at(cbox(0.012, 0.025, 0.025, 0.003), W + 0.006, 1.96, -0.16));
    p.add('emi_ffb040_1.2', at(cbox(0.012, 0.025, 0.025, 0.003), W + 0.006, 1.96, -0.12));
    sideDecal(p, 'unit', 1, 1.6, 0.18, 0.9, 0.11, Math.PI / 2);
    if (o.number) { sideDecal(p, 'n2-' + o.number.slice(2), 1, 1.98, 0.2, 0.26, 0.1); decal(p, 'n2-' + o.number.slice(2), [0, foot + 0.05, -D - 0.032], 0.2, 0.078, '-z'); }
    sideDecal(p, 'maker', -1, 1.2, 0.05, 0.36, 0.068);
    sideDecal(p, 'caution', -1, 0.78, 0.1, 0.3, 0.1);
    sideDecal(p, 'warn', 1, 0.5, -0.3, 0.08, 0.072);
    // the back: a ribbed spine and the ram lugs
    p.add('gunmetal', at(cbox(0.34, head - foot - 0.2, 0.06, 0.012), 0, (head + foot) / 2, D + 0.03));
    p.add('steel', at(fins(9, 0.3, 0.05, 0.02, 0.18), 0, (head + foot) / 2, D + 0.06));
    for (const k of [-1, 1]) p.add('gunmetal', at(cbox(0.06, 0.16, 0.14, 0.012), k * POD.ramLug.x, POD.ramLug.y, D + 0.06), at(cyl(0.04, 0.16, 12), k * POD.ramLug.x, POD.ramLug.y, POD.ramLug.z + 0.08, 0, 0, Math.PI / 2));
    // --- inside: the padded cradle in quilted segments, bolsters, side rails, the inner light ring
    const cz = D - 0.1;
    for (const [y0, y1, w] of [[0.12, 0.42, 0.56], [0.45, 0.8, 0.6], [0.83, 1.2, 0.62], [1.23, 1.56, 0.64], [1.6, 1.98, 0.42]] as const)
      p.add('padded', at(cbox(w, y1 - y0, 0.12, 0.045), 0, (y0 + y1) / 2, cz));
    for (const k of [-1, 1]) {
      p.add('padded', at(cbox(0.1, 0.3, 0.16, 0.04), k * 0.27, 1.8, cz - 0.05, 0, k * 0.35, 0)); // head wings
      p.add('padded', at(cbox(0.08, 1.0, 0.14, 0.035), k * 0.36, 0.9, cz - 0.02)); // side bolsters
      p.add('gunmetal', at(cbox(0.05, head - foot - 0.1, 0.42, 0.01), k * (W - 0.12), (head + foot) / 2, 0.02)); // inner side rails
      p.add('vent', at(cbox(0.02, 0.18, 0.22, 0.004), k * (W - 0.15), 0.32, -0.1)); // mist vents low on the sides
    }
    p.add('emi_bfe6ff_2.2', at(cbox(win.hw * 2 - 0.1, 0.025, 0.02, 0.006), 0, win.y1 - 0.04, -D + 0.12)); // light bar over the window, inside
    p.add('emi_bfe6ff_1.4', at(cbox(0.5, 0.02, 0.3, 0.006), 0, head - 0.02, 0.05)); // ceiling panel
    p.add('gunmetal', at(cbox(win.hw * 2, 0.05, 0.12, 0.01), 0, POD.floor - 0.01, -0.35)); // floor plate
    if (!o.ownLapBar) lapBar(p, 0);
  }
  if (o.occupant === 'adult' || o.occupant === 'child') sleeper(p, o.occupant === 'child');
  else if (far) p.add('gunmetal', at(cbox(0.32, 1.5, 0.2, 0.1), 0, 0.95, -0.05), at(sphere(0.13, 10, 8), 0, 1.72, -0.04)); // the far copies' sleeper
  // --- canopy glass: curved slightly outward, rounded to the window
  if (o.glass && o.glass !== 'none') {
    const sg = new THREE.ShapeGeometry(rrect(-win.hw, win.y0, win.hw, win.y1, win.r), 10);
    const pos = sg.getAttribute('position') as THREE.BufferAttribute, uv = sg.getAttribute('uv') as THREE.BufferAttribute;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i), y = pos.getY(i);
      uv.setXY(i, (x + win.hw) / (win.hw * 2), (y - win.y0) / (win.y1 - win.y0));
      pos.setZ(i, -D + 0.05 - 0.035 * (1 - (x / win.hw) ** 2));
    }
    sg.computeVertexNormals();
    p.parts.push({ mat: o.glass === 'frost2' ? 'podFrost2' : 'podFrost', g: sg.toNonIndexed(), raw: true });
  }
  // pivot-relative
  for (const part of p.parts) part.g.translate(qx(0), -POD.pivotQ.y, -POD.pivotQ.z);
  return p;
}

/** the lap bar's hinge line across the side rails (Q) */
export const LAP = { y: POD.floor + 0.98, z: -0.12 };
/** the padded lap bar across the occupant's hips, hinged at the side rails; `open` swings it down out of the way
 *  (radians). Built in Q, or about its own hinge (`frame` 'hinge') for the live one in your pod */
export function lapBar(p: Prop, open: number, frame: 'q' | 'hinge' = 'q') {
  const g: G[] = [], pad: G[] = [], arm = 0.36;
  for (const k of [-1, 1]) g.push(at(cbox(0.04, 0.06, arm, 0.012), k * 0.56, 0, -arm / 2), at(cyl(0.05, 0.06, 14), k * 0.56, 0, 0, 0, 0, Math.PI / 2));
  g.push(at(cbox(1.1, 0.05, 0.05, 0.012), 0, 0, -arm));
  pad.push(at(cbox(0.7, 0.1, 0.1, 0.04), 0, 0.01, -arm + 0.02));
  const place = (x: G) => { x.rotateX(-open); if (frame === 'q') x.translate(0, LAP.y, LAP.z); return x; };
  p.add('gunmetal', ...g.map(place)); p.add('padded', ...pad.map(place));
  p.add('emi_ffb040_2', place(at(cbox(0.08, 0.02, 0.012, 0.004), 0.22, 0.05, -arm - 0.055))); // lock lamp on the bar
}

/** the capsule's hinge-line clevises on the base (they don't turn), and the pin */
function trunnions(p: Prop) {
  const { PH } = POD;
  for (const k of [-1, 1]) {
    p.add('gunmetal', at(plan([[-0.05, -0.45], [0.05, -0.45], [0.05, 0.35], [-0.05, 0.35]], PH + 0.06, 0.012), k * 0.9, 0.14, 0)); // cheek plate
    p.add('steel', at(cyl(0.11, 0.06, 20), k * 0.96, PH, 0, 0, 0, Math.PI / 2), at(cyl(0.045, 0.04, 6), k * 1.0, PH, 0, 0, 0, Math.PI / 2));
  }
  p.add('steel', at(cyl(0.05, 1.86, 16), 0, PH, 0, 0, 0, Math.PI / 2));
}

/** the skid base: rails, the foot cradle, the trunnions, the manifold with its valve and gauges, the tablet arm */
export function podBase(o: { lot?: 1 | 2; tablet?: boolean } = {}): Prop {
  const p = new Prop(), white = o.lot === 2 ? 'podWhite2' : 'podWhite';
  // rails: white end castings, gunmetal channel between, feet
  for (const k of [-1, 1]) {
    p.add('gunmetal', at(cbox(0.16, 0.14, 2.6, 0.02), k * 0.98, 0.07, 0.45));
    p.add(white, at(cbox(0.2, 0.18, 0.4, 0.04), k * 0.98, 0.09, -1.0), at(cbox(0.2, 0.18, 0.4, 0.04), k * 0.98, 0.09, 1.9));
    for (const z of [-1.08, 1.98]) p.add('steel', at(cyl(0.07, 0.03, 12), k * 1.12, 0.015, z), at(cyl(0.02, 0.02, 6), k * 1.12, 0.04, z));
    p.add('vent', at(cbox(0.01, 0.07, 0.9, 0.003), k * 1.065, 0.075, 0.6));
  }
  for (const z of [-0.95, 0.55, 1.85]) p.add('gunmetal', at(cbox(1.8, 0.1, 0.14, 0.015), 0, 0.05, z));
  // the foot cradle the capsule stands on when upright: a tread-plate top, white nose casting, hazard bar, LEDs
  p.add('gunmetal', at(cbox(1.66, 0.18, 1.25, 0.03), 0, 0.23, -0.4));
  p.add('floor', at(cbox(1.5, 0.012, 1.1, 0.003), 0, 0.326, -0.4));
  p.add(white, at(cbox(1.86, 0.24, 0.22, 0.06), 0, 0.12, -1.12));
  decal(p, 'hazard', [-0.45, 0.17, -1.232], 0.7, 0.08, '-z');
  decal(p, 'caution', [0.42, 0.14, -1.232], 0.6, 0.2, '-z');
  for (const [i, c] of (['emi_60b0ff_4', 'emi_40ff9a_4', 'emi_ffb040_3'] as const).entries()) p.add(c, at(cyl(0.012, 0.01, 8), -0.86 + i * 0.05, 0.12, -1.234, Math.PI / 2));
  trunnions(p);
  // rear post and ram clevises
  p.add('gunmetal', at(cbox(1.5, 0.2, 0.22, 0.03), 0, 0.2, POD.ramBase.z));
  for (const k of [-1, 1]) p.add('steel', at(cbox(0.05, 0.12, 0.14, 0.01), k * (POD.ramBase.x + 0.06), POD.ramBase.y + 0.04, POD.ramBase.z), at(cbox(0.05, 0.12, 0.14, 0.01), k * (POD.ramBase.x - 0.06), POD.ramBase.y + 0.04, POD.ramBase.z));
  // the manifold on the right rail: a white housing, a red handwheel, two gauges, braided feed lines in from the deck
  p.add(white, at(cbox(0.3, 0.46, 0.6, 0.04), 1.2, 0.3, 0.2));
  p.add('gunmetal', at(cbox(0.32, 0.06, 0.62, 0.01), 1.2, 0.54, 0.2));
  p.add('emi_ff3a2a_0.6', at(torus(0.085, 0.014, 6, 20), 1.36, 0.36, 0.05, 0, Math.PI / 2)); // handwheel (red, catches the light)
  for (let k = 0; k < 3; k++) p.add('steel', at(cbox(0.012, 0.16, 0.012, 0.003), 1.365, 0.36, 0.05, k * (Math.PI / 3), 0, 0));
  p.add('steel', at(cyl(0.025, 0.06, 10), 1.34, 0.36, 0.05, 0, 0, Math.PI / 2));
  for (const z of [0.26, 0.4]) { p.add('steel', at(cyl(0.05, 0.03, 18), 1.36, 0.38, z, 0, 0, Math.PI / 2)); p.add('emi_d8f0ff_0.5', at(cyl(0.04, 0.005, 18), 1.377, 0.38, z, 0, 0, Math.PI / 2)); }
  decal(p, 'ln2', [1.352, 0.2, 0.25], 0.36, 0.09, '+x');
  // the tablet arm off the front-right of the rail: post, elbow knuckle, and the bezel the live screen sits in
  if (o.tablet !== false) {
    p.add('gunmetal', at(cyl(0.045, 1.0, 12), 1.16, 0.62, -0.92), at(cyl(0.07, 0.08, 14), 1.16, 0.14, -0.92));
    p.add('steel', at(sphere(0.06, 12, 8), 1.16, 1.14, -0.92));
    p.add('gunmetal', at(rod([1.16, 1.14, -0.92], [1.3, 1.3, -1.06], 0.035, 10), 0, 0, 0));
    p.add(white, at(cbox(0.46, 0.34, 0.05, 0.03), 0, 0, 0).applyMatrix4(TABLET), at(cbox(0.1, 0.06, 0.04, 0.01), 0, -0.2, 0.01).applyMatrix4(TABLET));
    for (const k of [-1, 1]) p.add('gunmetal', at(torus(0.07, 0.014, 5, 10, Math.PI), k * 0.26, 0, 0.01, 0, 0, -k * Math.PI / 2).applyMatrix4(TABLET));
    for (let i = 0; i < 4; i++) p.add(i === 0 ? 'emi_40ff9a_3' : 'emi_7fe0ff_1.5', at(cbox(0.035, 0.018, 0.01, 0.003), -0.1 + i * 0.05, -0.21, -0.028).applyMatrix4(TABLET));
  }
  return p;
}
/** the tablet's frame in P: the live screen faces -z of this frame */
const TABLET_TILT = 0.32, TABLET_YAW = -0.62;
export const TABLET = new THREE.Matrix4().compose(new THREE.Vector3(1.34, 1.36, -1.1), new THREE.Quaternion().setFromEuler(new THREE.Euler(TABLET_TILT, TABLET_YAW, 0, 'YXZ')), new THREE.Vector3(1, 1, 1));

/** the rams for a capsule at `tilt`: [cylinder, rod] geometry per side, in P */
export function ramParts(tilt: number): { mat: string; g: G }[] {
  const out: { mat: string; g: G }[] = [];
  for (const k of [-1, 1]) {
    const lug = lugAt(tilt, k), base = new THREE.Vector3(k * POD.ramBase.x, POD.ramBase.y, POD.ramBase.z);
    const d = lug.clone().sub(base), L = d.length(); d.normalize();
    const c0 = base.clone(), c1 = base.clone().addScaledVector(d, Math.min(0.78, L - 0.08));
    const r0 = lug.clone().addScaledVector(d, -Math.min(0.95, L - 0.05)), r1 = lug.clone();
    out.push({ mat: 'gunmetal', g: rod(c0, c1, 0.058, 12) }, { mat: 'steel', g: rod(c1.clone().addScaledVector(d, -0.02), c1.clone().addScaledVector(d, 0.03), 0.068, 12) }, { mat: 'pipe', g: rod(r0, r1, 0.03, 10) });
  }
  return out;
}
/** the capsule's ram lug for side k, in P, at `tilt` */
export function lugAt(tilt: number, k: number) {
  const v = new THREE.Vector3(k * POD.ramLug.x, POD.ramLug.y - POD.pivotQ.y, POD.ramLug.z - POD.pivotQ.z + 0.08);
  return v.applyAxisAngle(new THREE.Vector3(1, 0, 0), tilt).add(new THREE.Vector3(0, POD.PH, 0));
}
/** a side port's elbow outlet, in P, at `tilt` (the braided hose runs from here down to the manifold) */
export function portAt(tilt: number, k: number) {
  const v = new THREE.Vector3(k * (POD.W + 0.18), PORT.y - 0.07 - POD.pivotQ.y, PORT.z - POD.pivotQ.z);
  return v.applyAxisAngle(new THREE.Vector3(1, 0, 0), tilt).add(new THREE.Vector3(0, POD.PH, 0));
}
/** the braided hoses from the capsule's ports to the base, at `tilt` */
export function hoseParts(tilt: number): { mat: string; g: G }[] {
  const out: { mat: string; g: G }[] = [];
  for (const k of [-1, 1]) {
    const a = portAt(tilt, k), b = new THREE.Vector3(k > 0 ? 1.2 : -1.02, k > 0 ? 0.56 : 0.16, k > 0 ? 0.42 : 0.7);
    const mid = a.clone().lerp(b, 0.5).add(new THREE.Vector3(k * 0.12, -0.15, 0));
    const curve = new THREE.CatmullRomCurve3([a, a.clone().add(new THREE.Vector3(0, -0.12, 0)), mid, b]);
    out.push({ mat: 'hoseBlue', g: new THREE.TubeGeometry(curve, 18, 0.042, 8, false) });
    out.push({ mat: 'steel', g: rod(b.clone().add(new THREE.Vector3(0, 0.05, 0)), b.clone().add(new THREE.Vector3(0, -0.04, 0)), 0.055, 12) }); // ferrule
  }
  return out;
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

/**
 * A whole sleeping pod (base, capsule at its tilt, rams, hoses, tablet screen), ready to place. The tablet's live
 * vitals screen is registered on the level by place().
 */
export function sleeperPod(o: CapsuleOpts & { tilt?: number; screen?: 'podVitals' | 'pod' | false } = {}): Prop {
  const tilt = o.tilt ?? POD.REST, p = podBase({ lot: o.lot });
  const cap = capsule(o); cap.turn(tilt, 0, 0, 0, POD.PH, 0);
  p.parts.push(...cap.parts);
  for (const r of [...ramParts(tilt), ...hoseParts(tilt)]) p.add(r.mat, r.g);
  podSolids(p, tilt);
  if (o.screen !== false) tabletScreen(p, o.screen ?? 'podVitals', o.number ? 'POD ' + o.number : 'POD');
  return p;
}

/** the live screen in a pod base's tablet: 'podVitals' a sleeper's, 'pod' your pod's unit display */
export function tabletScreen(p: Prop, kind: 'pod' | 'podVitals', label: string) {
  const c = new THREE.Vector3(0, 0.01, -0.028).applyMatrix4(TABLET);
  p.live(kind, [c.x, c.y, c.z], 0.38, 0.27, label, TABLET_TILT, TABLET_YAW);
}

/** a decal from the vault's sheet stuck flat on the level (signs, bay numbers) */
export function wallDecal(b: LevelBuilder, cell: string, c: [number, number, number], w: number, h: number, face: '-z' | '+z' | '+x' | '-x' | '+y') {
  const p = new Prop(); decal(p, cell, c, w, h, face); p.place(b, 0, 0, 0, 0);
}

/** merge a prop's parts per material (the stacks' instanced pods, your pod's moving capsule) */
export function mergeByMat(p: Prop): Map<string, G> {
  const by = new Map<string, G[]>();
  for (const part of p.parts) {
    const g = part.g.index ? part.g.toNonIndexed() : part.g.clone();
    for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(k)) g.deleteAttribute(k);
    if (!g.getAttribute('uv')) g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(g.getAttribute('position').count * 2), 2));
    (by.get(part.mat) ?? by.set(part.mat, []).get(part.mat)!).push(g);
  }
  const out = new Map<string, G>();
  for (const [m, gs] of by) out.set(m, mergeGeometries(gs, false)!);
  return out;
}
