// THE FOUNDRY TITAN'S SKIN: the art for every piece of the loader (render/titan.ts places the pieces). The station's
// civilian livery (white enamel, blue service bands; AEGIS-9 markings, never the AI's name) on a foundry machine that has worked hot metal for years: chips on
// every edge it has knocked, rust weeping from its bolts, oil from its rams, slag spatter up its legs, the ladle arm
// scorched, the exhaust stacks tempered blue. Every face is drawn knowing its size (metres, y down from its top edge).
import { FacePaint, surf, type Finish, type SkinSpec } from './skin';
import type { Axis } from './skin/atlas';
import type { RGB } from './materials/recipes';
import * as THREE from 'three';

// ------------------------------------------------------------------ finishes
const OXIDE: RGB = [0.4, 0.19, 0.12], GREY_PRIMER: RGB = [0.52, 0.53, 0.51], STEEL: RGB = [0.58, 0.6, 0.62];
const F = {
  /** the station's white enamel */
  enamel: { color: '#d7dbd6', rough: 0.36, metal: 0, paint: true, wear: 0.5, dirt: 0.55, rust: 0.45, grain: 0.006, roughVar: 0.14, primer: GREY_PRIMER, bare: STEEL },
  /** livery blue (manifolds, small housings) */
  blue: { color: '#2b5fc0', rough: 0.4, metal: 0, paint: true, wear: 0.5, dirt: 0.5, rust: 0.4, grain: 0.006, roughVar: 0.12, primer: GREY_PRIMER, bare: STEEL },
  /** the frame: welded plate, painted dark graphite over red oxide */
  frame: { color: '#2c3035', rough: 0.52, metal: 0.12, paint: true, wear: 0.55, dirt: 0.7, rust: 0.55, grain: 0.01, roughVar: 0.16, primer: OXIDE, bare: STEEL },
  /** steel castings: sand-cast pitting under the graphite paint */
  cast: { color: '#33363a', rough: 0.64, metal: 0.1, paint: true, wear: 0.5, dirt: 0.8, rust: 0.6, grain: 0.05, roughVar: 0.18, primer: OXIDE, bare: STEEL },
  /** machined bare steel: pins, rings, joint balls */
  steel: { color: '#8b9096', rough: 0.3, metal: 1, paint: false, wear: 0, dirt: 0.55, rust: 0.3, grain: 0.003, roughVar: 0.16, primer: STEEL, bare: STEEL },
  /** hard-chromed ram rods */
  chrome: { color: '#cdd2d7', rough: 0.09, metal: 1, paint: false, wear: 0, dirt: 0.25, rust: 0.05, grain: 0.001, roughVar: 0.05, primer: STEEL, bare: STEEL },
  rubber: { color: '#1c1d1e', rough: 0.86, metal: 0, paint: false, wear: 0, dirt: 0.55, rust: 0, grain: 0.012, roughVar: 0.08, primer: STEEL, bare: STEEL },
  /** stainless braided hydraulic hose */
  braid: { color: '#7d8287', rough: 0.42, metal: 0.95, paint: false, wear: 0, dirt: 0.75, rust: 0.1, grain: 0.004, roughVar: 0.1, primer: STEEL, bare: STEEL },
} satisfies Record<string, Finish>;

const BLUE = '#2b5fc0', INK = '#16191c', WHITE = '#e2e5e0';
const spec = (finish: Finish, decal?: (p: FacePaint) => void, o: Partial<SkinSpec> = {}): SkinSpec => ({ finish, decal, ...o });

// ------------------------------------------------------------------ shared marks
/** the AEGIS-9 station mark: a ring, a planet's limb rising, three orbit lines */
function stationMark(p: FacePaint, x: number, y: number, s: number, color = BLUE) {
  const c = p.layer('col');
  c.save(); c.strokeStyle = color; c.fillStyle = color; c.lineWidth = s * 0.09;
  c.beginPath(); c.arc(x, y, s * 0.5, 0, Math.PI * 2); c.stroke();
  c.beginPath(); c.arc(x, y + s * 0.04, s * 0.24, Math.PI, 0); c.closePath(); c.fill();
  c.lineWidth = s * 0.06; for (let i = 0; i < 3; i++) { const yy = y + s * (0.14 + i * 0.1), hw = s * (0.36 - i * 0.07); c.beginPath(); c.moveTo(x - hw, yy); c.lineTo(x + hw, yy); c.stroke(); }
  c.restore();
}
/** bolts round a rectangle's border */
function boltFrame(p: FacePaint, x: number, y: number, w: number, h: number, pitch = 0.22, r = 0.02) {
  const nx = Math.max(2, Math.round(w / pitch) + 1), ny = Math.max(2, Math.round(h / pitch) + 1);
  p.bolts(x, y, x + w, y, nx, r); p.bolts(x, y + h, x + w, y + h, nx, r);
  p.bolts(x, y + h / (ny - 1), x, y + h - h / (ny - 1), ny - 2, r); p.bolts(x + w, y + h / (ny - 1), x + w, y + h - h / (ny - 1), ny - 2, r);
}
/** general knocks and scrapes over a face, scaled to its size */
function knocks(p: FacePaint, k = 1) {
  const a = p.w * p.h;
  p.scratches(Math.round(a * 9 * k), 0, 0, p.w, p.h, 0.1);
  for (let i = 0; i < Math.round(a * 1.5 * k); i++) p.scuff(p.r(0, p.w), p.r(p.h * 0.3, p.h), p.r(0.08, 0.22), p.r(0.03, 0.08), 0.22);
}
/** a stencilled lift point: shackle symbol and the words */
function liftPoint(p: FacePaint, x: number, y: number, s: number) {
  const c = p.layer('col');
  c.save(); c.strokeStyle = INK; c.lineWidth = s * 0.08; c.beginPath(); c.arc(x, y - s * 0.12, s * 0.2, Math.PI, 0); c.lineTo(x + s * 0.2, y + s * 0.12); c.moveTo(x - s * 0.2, y - s * 0.12); c.lineTo(x - s * 0.2, y + s * 0.12); c.stroke();
  c.beginPath(); c.moveTo(x - s * 0.3, y + s * 0.14); c.lineTo(x + s * 0.3, y + s * 0.14); c.stroke(); c.restore();
  p.text('LIFT', x, y + s * 0.42, s * 0.3, INK, { align: 'center' });
}

// ------------------------------------------------------------------ the pieces
export const TS = {
  hazard: (share?: string) => spec(F.enamel, (p) => { p.hazard(-0.05, -0.05, p.w + 0.1, p.h + 0.1, 0.085); knocks(p, 2); }, { wear: 0.75, share }),
  steel: (share?: string, o: Partial<SkinSpec> = {}) => spec(F.steel, (p) => { if (p.side) p.brushed(0, 0, p.w, p.h, p.axis === 'wrap'); }, { map: 'wrap', share, ...o }),
  frame: (share?: string, o: Partial<SkinSpec> = {}) => spec(F.frame, (p) => knocks(p, 0.6), { share, ...o }),
  rubber: (share?: string, o: Partial<SkinSpec> = {}) => spec(F.rubber, undefined, { share, ...o }),

  // ---- pelvis
  hipCasting: () => spec(F.cast, (p) => {
    if (!p.side) return;
    p.weld(0, p.h * 0.5, p.w, p.h * 0.5, 0.012); // the casting's parting line
    p.bolts(0.12, 0.08, p.w - 0.12, 0.08, Math.round(p.w / 0.18), 0.022);
    if (p.axis === '-z' || p.axis === '+z') {
      p.text('HX-8  0410', p.w / 2, p.h * 0.3, 0.16, '#3a3d41', { align: 'center', style: 'emboss', spacing: 0.02 });
      p.text('AEGIS-9 · DECK 6 FOUNDRY · HEAT 2207', p.w / 2, p.h * 0.72, 0.06, '#3a3d41', { align: 'center', style: 'emboss' });
      p.oil(p.w * 0.3, 0.1); p.oil(p.w * 0.72, 0.1, 0.015, 0.6);
    } else p.text('2.9 T', p.w / 2, p.h * 0.3, 0.12, '#3a3d41', { align: 'center', style: 'emboss' });
    knocks(p, 0.5);
  }, { hide: ['+y', '-y'] }),
  slewRing: () => spec(F.steel, (p) => {
    // the bearing faces: old grease, dark and wet, packed with grit
    if (p.axis !== 'wrap') { p.area(0, 0, p.w, p.h, { color: '#2a2722', surf: surf(0.35, 0.5, false) }); for (let i = 0; i < 30; i++) p.oil(p.r(0, p.w), p.r(0, p.h), p.r(0.05, 0.2), 0.6); return; }
    // gear teeth round the ring, packed with old grease
    for (let x = 0; x < p.w; x += 0.055) { p.area(x, 0.05, 0.022, p.h - 0.1, { hgt: 0.25, color: '#24221e', surf: surf(0.25, 0.4, false) }); }
    p.band(0, 0.04, '#6f7479'); for (let i = 0; i < 18; i++) p.oil(p.r(0, p.w), 0.02, 0.03, 0.8);
  }, { hide: ['-y'], map: 'wrap', dirt: 0.8 }),
  hipSkirt: (s: number) => spec(F.enamel, (p) => {
    const outer = (s > 0 && p.axis === '+x') || (s < 0 && p.axis === '-x');
    if (p.side) { p.band(p.h - 0.2, p.h - 0.06, BLUE); p.bolts(0.1, 0.08, p.w - 0.1, 0.08, Math.max(2, Math.round(p.w / 0.2)), 0.02); }
    if (outer) {
      p.panel(0.12, 0.2, p.w - 0.24, p.h - 0.48, { r: 0.05, bolts: true });
      p.warn(0.4, 0.52, 0.32, 'crush'); p.text('PINCH POINT', 0.66, 0.46, 0.1, INK); p.text('HIP ACTUATOR', 0.66, 0.58, 0.07, INK);
      p.text(s < 0 ? 'LH' : 'RH', p.w - 0.3, 0.52, 0.26, BLUE, { align: 'center' });
      p.oil(p.w * 0.5, 0.02);
    }
    knocks(p, 1.2);
  }, { hide: [s > 0 ? '-x' : '+x', '+y'] }),
  /** a machined pin or axle: bolt circle and grease point on its end caps */
  pin: (share: string) => spec(F.steel, (p) => {
    if (p.axis === 'wrap') return p.brushed(0, 0, p.w, p.h, true);
    const cx = p.w / 2, cy = p.h / 2;
    const R = Math.min(p.w, p.h) * 0.36;
    for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2; p.bolt(cx + Math.cos(a) * R, cy + Math.sin(a) * R, R * 0.1); }
    p.area(cx - R * 0.3, cy - R * 0.3, R * 0.6, R * 0.6, { hgt: 0.7 }); p.oil(cx, cy, R * 0.1); p.text('GREASE', cx, cy + R * 0.5, R * 0.16, '#2a2a2a', { align: 'center' });
  }, { map: 'wrap', share }),

  // ---- legs
  thighPlate: (s: number) => spec(F.enamel, (p) => {
    if (p.axis === '-z') {
      p.band(0.05, 0.17, BLUE); p.panel(0.1, 0.28, p.w - 0.2, p.h - 0.55, { r: 0.05 });
      p.bolts(0.12, 0.24, p.w - 0.12, 0.24, 5); p.bolts(0.12, p.h - 0.16, p.w - 0.12, p.h - 0.16, 5);
      p.text(s < 0 ? 'L' : 'R', p.w / 2, p.h * 0.45, 0.5, BLUE, { align: 'center' });
      p.text('THIGH  HX8-211', p.w / 2, p.h * 0.7, 0.07, INK, { align: 'center' });
      p.dent(p.w * 0.3, p.h * 0.82, 0.08);
    } else if (p.side) { p.band(0.05, 0.17, BLUE); p.oil(p.w * 0.5, 0.25, 0.02, 0.6); }
    knocks(p, 1.3);
  }, { hide: ['+z'] }),
  thighSide: (s: number) => spec(F.enamel, (p) => {
    const outer = (s > 0 && p.axis === '+x') || (s < 0 && p.axis === '-x');
    if (!outer) return knocks(p);
    // front of the robot at the face's right on the right leg, at its left on the left leg
    const fx = (t: number) => (s > 0 ? p.w - t : t);
    p.panel(0.08, 0.12, p.w - 0.16, p.h - 0.3, { r: 0.06 });
    p.rivets(0.14, 0.18, p.w - 0.14, 0.18, 7); p.rivets(0.14, p.h - 0.24, p.w - 0.14, p.h - 0.24, 7);
    stationMark(p, fx(0.32), 0.48, 0.3);
    p.text(s < 0 ? 'LOAD LEG · L' : 'LOAD LEG · R', fx(0.32), 0.78, 0.075, INK, { align: 'center' });
    p.text('9 400 kg', fx(0.32), 0.88, 0.065, INK, { align: 'center' });
    p.area(fx(0.72) - 0.03, 0.2, 0.06, p.h - 0.45, { color: BLUE });
    p.tag(fx(0.62) - 0.07, p.h - 0.52, 0.14, 0.09, 'HX8-L2' + (s < 0 ? '1' : '2'));
    p.oil(fx(0.55), 0.1, 0.02, 0.8);
    knocks(p, 1.3);
  }, { hide: [s > 0 ? '-x' : '+x'] }),
  shinCore: () => spec(F.frame, (p) => {
    if (!p.side) return;
    p.weld(p.w * 0.5, 0.05, p.w * 0.5, p.h - 0.05, 0.016);
    p.bolts(0.1, 0.1, p.w - 0.1, 0.1, 4); p.oil(p.w * 0.3, 0.14); p.oil(p.w * 0.7, 0.14, 0.015, 0.6);
    p.spatter(30, 0, p.h * 0.5, p.w, p.h * 0.5, 0.012);
    knocks(p, 0.8);
  }, { share: 'shinCore' }),
  shinGuard: (s: number) => spec(F.enamel, (p) => {
    if (p.axis === '-z') {
      p.band(0.04, 0.12, BLUE);
      p.text('01', p.w / 2, p.h * 0.36, 0.42, BLUE, { align: 'center', spacing: 0.02 });
      p.text(s < 0 ? 'SHIN GUARD · LH' : 'SHIN GUARD · RH', p.w / 2, p.h * 0.6, 0.06, INK, { align: 'center' });
      p.dent(p.w * 0.3, p.h * 0.72, 0.1); p.dent(p.w * 0.72, p.h * 0.5, 0.07); p.dent(p.w * 0.55, p.h * 0.88, 0.12);
      p.spatter(70, 0, p.h * 0.45, p.w, p.h * 0.55, 0.02);
      p.scorch(p.w * (s < 0 ? 0.25 : 0.8), p.h * 0.8, 0.12);
    }
    p.bolts(0.08, 0.2, 0.08, p.h - 0.15, 6, 0.018); p.bolts(p.w - 0.08, 0.2, p.w - 0.08, p.h - 0.15, 6, 0.018);
    knocks(p, 2.2);
  }, { hide: ['+z'], wear: 0.7, detail: 1.25 }),
  footCasting: () => spec(F.cast, (p) => {
    if (p.side) {
      p.weld(0, p.h * 0.45, p.w, p.h * 0.45, 0.01);
      p.text(p.axis === '-z' || p.axis === '+z' ? 'HX8' : 'HX-8  FOOT  3.6 T', p.w / 2, p.h * 0.25, 0.09, '#3a3d41', { align: 'center', style: 'emboss' });
      p.spatter(60, 0, p.h * 0.2, p.w, p.h * 0.8, 0.02, 1);
      // foundry sand caked along the bottom
      for (let i = 0; i < 40; i++) p.area(p.r(0, p.w), p.h - p.r(0, 0.1), p.r(0.02, 0.1), 0.2, { color: '#3b3128', surf: surf(0.95, 0, false) });
    }
    knocks(p, 1.6);
  }, { wear: 0.75, dirt: 1, share: 'footCasting' }),
  toe: () => spec(F.enamel, (p) => { p.spatter(26, 0, 0, p.w, p.h, 0.018, 1); knocks(p, 3); if (p.side) p.band(0.03, 0.09, BLUE); }, { wear: 0.95, dirt: 0.9, share: 'toe' }),
  heel: () => spec(F.enamel, (p) => { p.spatter(20, 0, 0, p.w, p.h, 0.015, 1); knocks(p, 3); }, { wear: 0.9, dirt: 0.9, share: 'heel' }),
  footDeck: () => spec(F.enamel, (p) => {
    if (p.axis === '+y') {
      p.hazard(0, 0, p.w, 0.12); p.hazard(0, p.h - 0.12, p.w, 0.12, 0.085, -1);
      p.text('NO STEP', p.w / 2, p.h * 0.5, 0.2, INK, { align: 'center', rot: Math.PI / 2 });
      p.text('CRUSH ZONE', p.w / 2 + 0.24, p.h * 0.5, 0.08, INK, { align: 'center', rot: Math.PI / 2 });
      p.spatter(40, 0, 0, p.w, p.h, 0.015, 1);
    } else p.band(0, p.h, BLUE);
    knocks(p, 1.5);
  }, { share: 'footDeck', wear: 0.7 }),
  sole: () => spec(F.rubber, (p) => {
    if (p.axis !== '-y') return;
    for (let y = 0.06; y < p.h - 0.06; y += 0.16) for (let x = 0.06; x < p.w - 0.06; x += 0.2) p.area(x + ((y * 10) % 2 > 1 ? 0.05 : 0), y, 0.14, 0.1, { hgt: 0.8 });
  }, { share: 'sole' }),

  // ---- hydraulics
  ramBarrel: (r: number) => spec(F.frame, (p) => {
    if (p.axis !== 'wrap') return;
    p.band(p.h * 0.18, p.h * 0.26, BLUE);
    for (const k of [0.25, 0.75]) { const x = p.w * k; p.text('HYD · 280 BAR', x, p.h * 0.48, Math.min(0.07, r * 0.5), WHITE, { align: 'center', rot: Math.PI / 2 }); }
    p.weld(0, 0.03, p.w, 0.03, 0.012); p.oil(p.front, 0.05, 0.02); p.oil(p.front + 0.15, 0.06, 0.012, 0.6);
    knocks(p, 0.8);
  }, { map: 'wrap', share: `ram${r}` }),
  ramRod: (r: number) => spec(F.chrome, (p) => { if (p.axis === 'wrap') { p.brushed(0, 0, p.w, p.h, true, 40); for (let i = 0; i < 6; i++) p.oil(p.r(0, p.w), p.r(0, p.h * 0.3), 0.01, 0.5); } }, { map: 'wrap', share: `rod${r}` }),
  hose: (len: number, r: number, share: string) => spec(F.braid, (p) => {
    p.braid(0.028);
    // fittings' sleeves at both ends, a yellow pressure-rating band, cable ties
    for (const x of [0.05, p.w - 0.25]) p.area(x, 0, 0.2, p.h, { color: '#1f2022', surf: surf(0.8, 0, false), hgt: 0.55 });
    p.area(p.w * 0.3, 0, 0.16, p.h, { color: '#d9a51e', surf: surf(0.5, 0, true), hgt: 0.56 });
    p.text('HP 350 BAR', p.w * 0.3 + 0.08, p.h * 0.25, 0.05, INK, { align: 'center', rot: Math.PI / 2 }); p.text('HP 350 BAR', p.w * 0.3 + 0.08, p.h * 0.75, 0.05, INK, { align: 'center', rot: Math.PI / 2 });
    for (const t of [0.55, 0.8]) p.area(p.w * t, 0, 0.025, p.h, { color: '#111', surf: surf(0.6, 0, false), hgt: 0.62 });
    for (let i = 0; i < 10; i++) p.oil(p.r(0, p.w), p.r(0, p.h), 0.015, 0.5);
  }, { map: 'native', native: [len, 2 * Math.PI * r], share }),

  // ---- torso
  waist: () => spec(F.cast, (p) => {
    if (!p.side) return;
    p.bolts(0.15, p.h - 0.08, p.w - 0.15, p.h - 0.08, Math.round(p.w / 0.2));
    if (p.axis === '-z') p.text('AEGIS-9 HEAVY WORKS · HX-8 · 0001', p.w / 2, p.h * 0.42, 0.09, '#3a3d41', { align: 'center', style: 'emboss', spacing: 0.01 });
    knocks(p, 0.6);
  }, { hide: ['+y', '-y'] }),
  post: () => spec(F.frame, (p) => {
    if (!p.side) return;
    p.weld(0.03, 0.1, 0.03, p.h - 0.1, 0.014);
    p.bolts(p.w * 0.5, 0.12, p.w * 0.5, 0.3, 2, 0.022); p.bolts(p.w * 0.5, p.h - 0.3, p.w * 0.5, p.h - 0.12, 2, 0.022);
    p.oil(p.w * 0.5, 0.32, 0.015, 0.7); knocks(p, 1);
  }, { share: 'post' }),
  beam: (share: string) => spec(F.frame, (p) => {
    if (!p.side) return;
    const n = Math.round(p.w / 0.25); p.bolts(0.1, p.h * 0.5, p.w - 0.1, p.h * 0.5, n, 0.02);
    if (p.w > 1.5) { liftPoint(p, 0.4, p.h * 0.45, 0.2); p.text('SWL 40 T', p.w - 0.4, p.h * 0.5, 0.1, '#c9cdd1', { align: 'center' }); }
    knocks(p, 0.8);
  }, { share }),
  sideArmour: (s: number) => spec(F.enamel, (p) => {
    const outer = (s > 0 && p.axis === '+x') || (s < 0 && p.axis === '-x');
    if (!outer) return knocks(p, 0.5);
    const fx = (t: number) => (s > 0 ? p.w - t : t); // t: metres from the front edge
    // the service band: a diagonal sweep from low at the back to high at the front
    const c = p.layer('col');
    c.fillStyle = BLUE; c.beginPath(); c.moveTo(fx(p.w + 0.1), 1.95); c.lineTo(fx(-0.1), 1.25); c.lineTo(fx(-0.1), 1.55); c.lineTo(fx(p.w + 0.1), 2.25); c.closePath(); c.fill();
    c.fillStyle = WHITE; c.beginPath(); c.moveTo(fx(p.w + 0.1), 2.3); c.lineTo(fx(-0.1), 1.6); c.lineTo(fx(-0.1), 1.64); c.lineTo(fx(p.w + 0.1), 2.34); c.closePath(); c.fill();
    p.panel(0.08, 0.08, p.w - 0.16, p.h - 0.16, { r: 0.08 });
    p.rivets(0.16, 0.16, p.w - 0.16, 0.16, 12); p.rivets(0.16, p.h - 0.16, p.w - 0.16, p.h - 0.16, 12);
    p.text('01', fx(0.75), 0.75, 0.62, BLUE, { align: 'center', spacing: 0.03 });
    stationMark(p, fx(1.55), 0.62, 0.34); p.text('AEGIS-9', fx(1.55), 0.95, 0.11, INK, { align: 'center', spacing: 0.02 });
    p.text('FOUNDRY LOADER  HX-8', fx(0.75), 1.15, 0.08, INK, { align: 'center' });
    // the access hatch, its hinges and latch, low on the side
    const hX = Math.min(fx(1.05), fx(1.85)), back = fx(1.85), front = fx(1.05); // hinged at its back edge, latched at the front
    p.panel(hX, 1.62, 0.8, 0.6, { r: 0.04 });
    for (const y of [1.72, 2.12]) p.area(back - 0.025, y - 0.05, 0.05, 0.1, { hgt: 0.75, color: '#6d7276', surf: surf(0.4, 1, false) });
    p.area(s > 0 ? front - 0.14 : front + 0.06, 1.86, 0.08, 0.12, { hgt: 0.25, color: '#222' });
    p.text('HYD ACCESS', hX + 0.4, 1.78, 0.06, INK, { align: 'center' });
    p.warn(fx(0.32), 1.95, 0.3, 'crush'); p.text('KEEP CLEAR', fx(0.32), 2.22, 0.07, INK, { align: 'center' });
    p.tag(fx(2.0) - 0.08, 0.32, 0.16, 0.1, 'HX8-0001');
    p.dent(fx(0.5), 1.4, 0.09); p.oil(fx(1.0), 0.1, 0.02, 0.8);
    knocks(p, 1.1);
  }, { hide: [s > 0 ? '-x' : '+x'], detail: 1.3 }),
  roof: (hide: Axis[]) => spec(F.enamel, (p) => {
    if (p.side) { p.band(p.h * 0.35, p.h * 0.65, BLUE); if (p.w > 2.5) p.text('AEGIS-9  ·  DECK 6 FOUNDRY  ·  HX-8', p.w / 2, p.h * 0.5, p.h * 0.22, WHITE, { align: 'center', spacing: 0.02 }); }
    else { p.text('NO STEP', p.w / 2, p.h * 0.55, 0.22, INK, { align: 'center' }); liftPoint(p, 0.3, 0.3, 0.2); liftPoint(p, p.w - 0.3, 0.3, 0.2); }
    knocks(p, 0.7);
  }, { dirt: 0.8, hide }),
  powerPack: () => spec(F.frame, (p) => {
    if (p.axis === '+x' || p.axis === '-x') {
      p.grille(0.15, 0.15, p.w - 0.3, 0.55, 8);
      p.warn(0.32, 1.0, 0.3, 'volt'); p.text('DANGER', 0.55, 0.95, 0.1, '#e8b21e'); p.text('3.3 kV', 0.55, 1.06, 0.08, WHITE);
      p.plate(0.1, 1.3, p.w - 0.2, 0.42, ['CELL STACK  HX-PC4', '3 300 V DC  ·  1.2 MW', 'ISOLATE BEFORE SERVICE'], 'POWER PACK');
      p.oil(p.w * 0.5, 0.75, 0.02, 0.5);
    } else if (p.axis === '+z') {
      // behind the fins: the heat exchanger's core, tempered by years of running hot
      p.band(0.02, 0.16, '#e0a81c'); p.text('HOT SURFACE  ·  DO NOT TOUCH  ·  85 °C', p.w / 2, 0.09, 0.075, INK, { align: 'center', spacing: 0.01 });
      p.grille(0.15, 0.3, p.w - 0.3, p.h - 0.5, 14, true); p.heat(0, 0.2, p.w, p.h - 0.2, 0.4, 0.1);
      p.soot(p.w * 0.3, 0.25, 0.4, 0.2, 0.5); p.soot(p.w * 0.7, 0.25, 0.4, 0.2, 0.5);
    }
    knocks(p, 0.6);
  }, { hide: ['-z', '-y'] }),
  radiator: () => spec(F.steel, (p) => { p.heat(0, 0, p.w, p.h, 0.15, 0.45, false); p.brushed(0, 0, p.w, p.h, true, 50); }, { dirt: 0.8 }),
  counterweight: () => spec(F.enamel, (p) => {
    if (p.axis === '+z') {
      p.text('COUNTERWEIGHT', p.w / 2, 0.24, 0.16, INK, { align: 'center', spacing: 0.02 }); p.text('14 000 kg  ·  DO NOT REMOVE', p.w / 2, 0.42, 0.08, INK, { align: 'center' });
      liftPoint(p, 0.3, 0.3, 0.22); liftPoint(p, p.w - 0.3, 0.3, 0.22); p.dent(p.w * 0.62, 0.7, 0.1);
    }
    if (p.side) p.bolts(0.1, 0.07, p.w - 0.1, 0.07, Math.round(p.w / 0.25));
    knocks(p, 1.8);
  }, { detail: 0.6, hide: ['-z'], wear: 0.7, dirt: 0.75 }),
  stack: () => spec(F.steel, (p) => {
    if (p.axis !== 'wrap') return p.soot(p.w / 2, p.h / 2, p.w, p.h, 1);
    p.heat(0, 0, p.w, p.h, 0.95, 0.25); p.soot(p.w / 2, 0, p.w * 0.8, 0.35, 0.95);
    for (let i = 0; i < 5; i++) p.soot(p.r(0, p.w), p.r(0, 0.3), 0.08, 0.4, 0.5);
    p.weld(0, p.h - 0.1, p.w, p.h - 0.1, 0.014);
  }, { map: 'wrap', share: 'stack' }),
  stackCap: () => spec(F.steel, (p) => { p.heat(0, 0, p.w, p.h, 0.9, 0.9); p.soot(p.w / 2, p.h / 2, p.w, p.h, 1); }, { map: 'wrap', share: 'stackCap' }),
  manifold: () => spec(F.blue, (p) => {
    if (p.axis === '-z') { p.gauge(p.w / 2, p.h * 0.38, 0.13, 0.62); p.text('MANIFOLD', p.w / 2, p.h * 0.75, 0.055, WHITE, { align: 'center' }); }
    else if (p.side) { p.bolt(p.w / 2, p.h / 2, 0.06); for (let i = 0; i < 4; i++) { const a = (i / 4) * Math.PI * 2 + 0.78; p.bolt(p.w / 2 + Math.cos(a) * 0.12, p.h / 2 + Math.sin(a) * 0.12, 0.018); } p.oil(p.w / 2, p.h / 2 + 0.07, 0.025); }
    knocks(p, 0.8);
  }, { share: 'manifold' }),
  chest: () => spec(F.enamel, (p) => {
    if (p.axis !== '-z') return p.side ? (p.band(0.18, 0.34, BLUE), knocks(p)) : undefined;
    // free bands between the meshes bolted to the plate: 0..0.72 (livery), 1.28..1.72 (warnings, data plate)
    p.band(0.04, 0.1, BLUE);
    stationMark(p, 0.52, 0.38, 0.5);
    p.text('AEGIS-9', 0.86, 0.32, 0.3, INK, { spacing: 0.03 });
    p.text('FOUNDRY LOADER  ·  HX-8', 0.88, 0.56, 0.085, INK, { spacing: 0.01 });
    p.text('01', 2.32, 0.38, 0.46, BLUE, { align: 'center', spacing: 0.02 });
    p.seam(0.05, 0.72, p.w - 0.05, 0.72); p.seam(0.05, 1.28, p.w - 0.05, 1.28); p.seam(1.35, 1.28, 1.35, 1.72);
    p.bolts(0.15, 0.66, p.w - 0.15, 0.66, 12, 0.018); p.bolts(0.15, 1.34, p.w - 0.15, 1.34, 12, 0.018);
    p.warn(0.32, 1.52, 0.3, 'crush');
    p.text('DANGER', 0.55, 1.45, 0.11, INK); p.text('STAND CLEAR 15 m WHEN UNIT IS ACTIVE', 0.55, 1.58, 0.05, INK);
    p.plate(1.75, 1.38, 0.62, 0.3, ['MODEL HX-8  S/N 0001', 'MASS 41 000 kg  SWL 12 t', 'AEGIS-9 DECK 6 · CYCLE 0003'], 'HEAVY WORKS');
    p.tag(1.45, 1.44, 0.18, 0.11, 'AX9-60417');
    // the ladle side (the face's right): molten metal has splashed up it
    p.scorch(2.45, 1.15, 0.22); p.scorch(2.2, 1.9, 0.1); p.spatter(40, 1.9, 0.9, 0.8, 1.3, 0.02, 0.8);
    p.dent(0.85, 1.95, 0.12); p.dent(2.0, 0.62, 0.07);
    // claw marks: three parallel gouges to bare metal
    for (let i = 0; i < 3; i++) p.area(0.3 + i * 0.04, 1.9 + i * 0.05, 0.9, 0.007, { color: '#b9bdc1', surf: surf(0.3, 1, false), hgt: 0.46 });
    knocks(p, 1.1);
  }, { hide: ['+z'], detail: 1.7 }),
  chestVent: () => spec(F.frame, (p) => { if (p.axis === '-z') p.grille(0.06, 0.06, p.w - 0.12, p.h - 0.12, Math.max(2, Math.round(p.h / 0.07))); }),
  head: () => spec(F.enamel, (p) => {
    if (p.axis === '-z') { p.band(p.h - 0.12, p.h - 0.04, BLUE); p.text('SENSOR ARRAY', p.w / 2, 0.12, 0.06, INK, { align: 'center' }); }
    else if (p.axis === '+y') { p.warn(p.w / 2, p.h / 2, 0.3, '!'); }
    else if (p.side) { p.text('HX-8', p.w / 2, p.h * 0.5, 0.12, BLUE, { align: 'center' }); p.grille(0.1, p.h * 0.7, p.w - 0.2, 0.1, 3); }
    knocks(p, 0.8);
  }, { hide: ['-y'] }),
  visor: () => spec(F.frame, (p) => { if (p.axis === '-z') p.panel(0.02, 0.02, p.w - 0.04, p.h - 0.04, { r: 0.02 }); }),
  lamp: () => spec(F.frame, (p) => {
    if (p.axis === '-z') { p.soot(p.w / 2, p.h * 0.3, p.w * 0.5, p.h * 0.4, 0.7); p.heat(0, 0, p.w, p.h * 0.5, 0.3, 0); }
    else if (p.side) { p.grille(0.06, 0.08, p.w - 0.12, p.h * 0.5, 5); p.text('LAMP · 4 kW', p.w / 2, p.h * 0.82, 0.05, '#c9cdd1', { align: 'center' }); }
    knocks(p, 0.6);
  }, { share: 'lamp' }),

  // ---- arms
  pauldron: (s: number) => spec(F.enamel, (p) => {
    const outer = (s > 0 && p.axis === '+x') || (s < 0 && p.axis === '-x');
    if (outer) {
      p.text(s < 0 ? 'L' : 'R', p.w / 2, p.h * 0.42, 0.62, BLUE, { align: 'center' });
      p.text(s < 0 ? 'ARM 1 · LADLE' : 'ARM 2 · GRAB', p.w / 2, p.h * 0.78, 0.08, INK, { align: 'center' });
      boltFrame(p, 0.08, 0.08, p.w - 0.16, p.h - 0.3, 0.25, 0.02);
    } else if (p.axis === '-z') { p.hazard(0.1, 0.1, p.w - 0.2, 0.2, 0.07); p.warn(p.w / 2, p.h * 0.55, 0.3, '!'); }
    else if (p.axis === '+y') { p.text('NO STEP', p.w / 2, p.h / 2, 0.18, INK, { align: 'center' }); liftPoint(p, 0.25, 0.25, 0.18); }
    if (s < 0 && p.side) p.scorch(p.w * 0.5, p.h * 0.9, 0.16);
    knocks(p, 1.8);
  }, { hide: ['-y'], wear: 0.65 }),
  upperArm: (s: number) => spec(F.frame, (p) => {
    if (!p.side) return;
    p.weld(0.04, 0.05, 0.04, p.h - 0.05); p.weld(p.w - 0.04, 0.05, p.w - 0.04, p.h - 0.05);
    p.bolts(p.w / 2, 0.12, p.w / 2, 0.4, 2); p.oil(p.w / 2, 0.45, 0.02, 0.8);
    if (p.w > 0.75) p.text('SWL 12 t', p.w / 2, p.h * 0.55, 0.12, '#c9cdd1', { align: 'center', rot: -Math.PI / 2 });
    if (s < 0) p.heat(0, p.h * 0.6, p.w, p.h * 0.4, 0, 0.25);
    knocks(p, 1);
  }),
  upperArmour: (s: number) => spec(F.enamel, (p) => {
    if (p.axis === '-z') {
      p.band(0.06, 0.16, BLUE); p.panel(0.08, 0.26, p.w - 0.16, p.h - 0.5, { r: 0.04 });
      p.text(s < 0 ? 'A1' : 'A2', p.w / 2, p.h * 0.42, 0.3, BLUE, { align: 'center' });
      p.arrow(p.w / 2, p.h * 0.62, 0.3, Math.PI / 2, INK, 0.03); p.text('ROTATION', p.w / 2, p.h * 0.85, 0.06, INK, { align: 'center' });
      p.dent(p.w * 0.3, p.h * 0.7, 0.07);
    }
    if (s < 0) p.scorch(p.w * 0.6, p.h * 0.85, 0.12);
    knocks(p, 1.6);
  }, { hide: ['+z'], wear: 0.6 }),
  forearm: (s: number) => spec(F.frame, (p) => {
    if (!p.side) return;
    p.weld(p.w * 0.5, 0.05, p.w * 0.5, p.h - 0.05);
    if (s < 0) { p.heat(0, p.h * 0.4, p.w, p.h * 0.6, 0, 0.7); p.soot(p.w / 2, p.h, p.w, p.h * 0.5, 0.8); p.spatter(40, 0, p.h * 0.4, p.w, p.h * 0.6, 0.02, 1); }
    knocks(p, 1.2);
  }),
  foreArmour: (s: number) => spec(F.enamel, (p) => {
    if (p.axis === '-z') {
      p.text('KEEP', p.w / 2, p.h * 0.18, 0.12, INK, { align: 'center' }); p.text('CLEAR', p.w / 2, p.h * 0.28, 0.12, INK, { align: 'center' });
      p.arrow(p.w / 2, p.h * 0.36, 0.3, Math.PI / 2, '#c0281e', 0.04);
      p.dent(p.w * 0.6, p.h * 0.78, 0.09);
    }
    if (s < 0) { p.scorch(p.w * 0.4, p.h * 0.8, 0.18); p.heat(0, p.h * 0.6, p.w, p.h * 0.4, 0, 0.6); p.spatter(50, 0, p.h * 0.5, p.w, p.h * 0.5, 0.02, 1); }
    else p.scuff(p.w * 0.5, p.h * 0.85, 0.2, 0.08, 0.4);
    knocks(p, 2);
  }, { wear: 0.7 }),
  cradle: (share?: string) => spec(F.cast, (p) => {
    p.heat(0, 0, p.w, p.h, 0.45, 0.85); p.soot(p.w / 2, p.h, p.w * 0.6, p.h * 0.8, 0.7);
    p.spatter(Math.round(p.w * p.h * 120) + 10, 0, 0, p.w, p.h, 0.02, 0.8); knocks(p, 1.5);
  }, { wear: 0.85, share }),
  finger: (share: string, axis: THREE.Vector3) => spec(F.frame, (p) => { p.spatter(8, 0, 0, p.w, p.h, 0.015); knocks(p, 2); }, { map: 'wrap', axis, wear: 0.9, share }),
  fingerTip: () => spec(F.frame, (p) => knocks(p, 4), { wear: 1, share: 'fingerTip' }),
  plateBolt: () => spec(F.steel, (p) => { if (p.axis !== 'wrap') { p.bolt(p.w / 2, p.h / 2, p.w * 0.35); } }, { map: 'wrap', share: 'plateBolt' }),
};
