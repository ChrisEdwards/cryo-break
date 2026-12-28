// THE STATION ROBOTS' SKINS: art for every piece of the Wake Cycle's machines (render/robots.ts places the pieces).
// AEGIS-9's own hardware, years into service on a cold station: maintenance drones in pale grey and amber, riot frames
// in security grey with the red band, the command frame in graphite, the perimeter tripod in blue-graphite with its
// laser labels. Station and maker marks only (never the AI's name). Faces are drawn in metres, y down from the top.
import * as THREE from 'three';
import { FacePaint, surf, type Finish, type SkinSpec } from './skin';
import { stationMark, INK, WHITE } from './skin/marks';
import type { RGB } from './materials/recipes';

// ------------------------------------------------------------------ finishes
const OXIDE: RGB = [0.4, 0.19, 0.12], GREY_PRIMER: RGB = [0.52, 0.53, 0.51], ZINC: RGB = [0.6, 0.62, 0.6], STEEL: RGB = [0.58, 0.6, 0.62];
/** a painted finish (station enamel over grey primer unless told otherwise) */
export const paintFin = (color: string, o: Partial<Finish> = {}): Finish => ({ color, rough: 0.42, metal: 0.04, paint: true, wear: 0.45, dirt: 0.5, rust: 0.25, grain: 0.004, roughVar: 0.12, primer: GREY_PRIMER, bare: STEEL, ...o });
export const FIN = {
  /** the frames under the armour: gunmetal over red oxide */
  frame: paintFin('#2b2e33', { rough: 0.5, metal: 0.15, wear: 0.5, dirt: 0.65, rust: 0.4, grain: 0.006, roughVar: 0.16, primer: OXIDE }),
  /** machined bare steel: axles, ball joints, collars */
  steel: { color: '#8b9096', rough: 0.32, metal: 1, paint: false, wear: 0, dirt: 0.5, rust: 0.25, grain: 0.002, roughVar: 0.16, primer: STEEL, bare: STEEL } as Finish,
  /** hard-chromed ram rods */
  chrome: { color: '#cdd2d7', rough: 0.1, metal: 1, paint: false, wear: 0, dirt: 0.25, rust: 0.05, grain: 0.001, roughVar: 0.05, primer: STEEL, bare: STEEL } as Finish,
  /** zinc-plated fasteners and brackets */
  zinc: { color: '#a3a8a6', rough: 0.45, metal: 0.9, paint: false, wear: 0, dirt: 0.5, rust: 0.2, grain: 0.002, roughVar: 0.2, primer: ZINC, bare: ZINC } as Finish,
  rubber: { color: '#1c1d1e', rough: 0.86, metal: 0, paint: false, wear: 0, dirt: 0.55, rust: 0, grain: 0.006, roughVar: 0.08, primer: STEEL, bare: STEEL } as Finish,
  /** carbon composite (rotor blades) */
  carbon: { color: '#1b1d20', rough: 0.38, metal: 0.05, paint: false, wear: 0, dirt: 0.35, rust: 0, grain: 0.002, roughVar: 0.1, primer: STEEL, bare: STEEL } as Finish,
};
export const spec = (finish: Finish, decal?: (p: FacePaint) => void, o: Partial<SkinSpec> = {}): SkinSpec => ({ finish, decal, ...o });

// ------------------------------------------------------------------ helpers sized for small machines
/** knocks and scrapes over a face, scaled for a small machine (fine scratches, small rub marks) */
export function wearSmall(p: FacePaint, k = 1, len = 0.05) {
  const a = p.w * p.h;
  p.scratches(Math.round(a * 40 * k), 0, 0, p.w, p.h, len);
  for (let i = 0; i < Math.round(a * 8 * k); i++) p.scuff(p.r(0, p.w), p.r(p.h * 0.3, p.h), p.r(0.03, 0.08), p.r(0.012, 0.03), 0.2);
}
/** text along a wrap face's length (the piece's axis runs down the image): on the robot's right flank (s > 0) it reads nose-ward */
export function along(p: FacePaint, s: string, x: number, y: number, size: number, color: string, side: number, o: { align?: CanvasTextAlign; spacing?: number } = {}) {
  p.text(s, x, y, size, color, { align: o.align ?? 'center', rot: side > 0 ? Math.PI / 2 : -Math.PI / 2, spacing: o.spacing });
}
/** where a wrap face's robot-right (+x, side 1) or robot-left (-x, side -1) flank is */
export const flank = (p: FacePaint, side: number, R: number) => p.front - side * (Math.PI * R) / 2;
/** chevrons (a riot frame's ram faces): stripes pointing up, clipped to the rect */
export function chevrons(p: FacePaint, x: number, y: number, w: number, h: number, a: string, b: string, n = 3) {
  const c = p.layer('col'); c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip(); c.fillStyle = a; c.fillRect(x, y, w, h); c.fillStyle = b;
  const st = h / n;
  for (let i = -1; i < n + 1; i++) { const y0 = y + i * st; c.beginPath(); c.moveTo(x, y0 + st * 0.9); c.lineTo(x + w / 2, y0 + st * 0.35); c.lineTo(x + w, y0 + st * 0.9); c.lineTo(x + w, y0 + st * 1.35); c.lineTo(x + w / 2, y0 + st * 0.8); c.lineTo(x, y0 + st * 1.35); c.closePath(); c.fill(); }
  c.restore();
}
/** the laser hazard label (yellow triangle, a sunburst) with its words */
export function laserLabel(p: FacePaint, x: number, y: number, s: number) {
  p.warn(x, y, s, '!');
  const c = p.layer('col'); c.save(); c.fillStyle = '#e8b21e'; c.beginPath(); c.arc(x, y + s * 0.08, s * 0.2, 0, 7); c.fill();
  c.strokeStyle = '#151515'; c.fillStyle = '#151515'; c.lineWidth = s * 0.035; c.beginPath(); c.arc(x, y + s * 0.08, s * 0.06, 0, 7); c.fill();
  for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2, r0 = s * 0.09, r1 = s * (i % 2 ? 0.17 : 0.22); c.beginPath(); c.moveTo(x + Math.cos(a) * r0, y + s * 0.08 + Math.sin(a) * r0); c.lineTo(x + Math.cos(a) * r1, y + s * 0.08 + Math.sin(a) * r1); c.stroke(); }
  c.beginPath(); c.moveTo(x + s * 0.06, y + s * 0.08); c.lineTo(x + s * 0.3, y + s * 0.08); c.stroke(); c.restore();
}
const pin = (k: string) => spec(FIN.steel, (p) => { if (p.axis === 'wrap') p.brushed(0, 0, p.w, p.h, true, 30); else p.oil(p.w / 2, p.h / 2, Math.min(p.w, p.h) * 0.08, 0.5); }, { map: 'wrap', share: k });
const rodS = (k: string) => spec(FIN.chrome, (p) => { if (p.axis === 'wrap') { p.brushed(0, 0, p.w, p.h, true, 30); for (let i = 0; i < 3; i++) p.oil(p.r(0, p.w), p.r(0, p.h * 0.3), 0.006, 0.5); } }, { map: 'wrap', share: k });

// ================================================================== WASP: AEGIS-9 maintenance drone, WD-3
const WASP_GREY = '#a9afb4', AMBER = '#d8901c';
const W = { body: paintFin(WASP_GREY, { wear: 0.55, dirt: 0.45, rust: 0.2 }), amber: paintFin(AMBER, { wear: 0.6 }) };
/** the fuselage's widest half-width (its wrap radius) */
const WASP_R = 0.245 * 1.3;
export const WA = {
  fuselage: () => spec(W.body, (p) => {
    if (p.axis !== 'wrap') return wearSmall(p, 0.5);
    const R = WASP_R, top = p.front, h = p.h; // y 0 = tail, y h = nose
    // the amber service band round the tail, a thin one by the nose
    p.area(-1, h * 0.26, p.w + 2, h * 0.07, { color: AMBER }); p.area(-1, h * 0.8, p.w + 2, h * 0.015, { color: INK });
    // panel lines: transverse seams and the dorsal hatch
    for (const y of [h * 0.2, h * 0.36, h * 0.66]) p.seam(-1, y, p.w + 1, y, 0.004);
    p.panel(top - 0.12, h * 0.4, 0.24, h * 0.22, { r: 0.02, wd: 0.004 }); p.bolts(top - 0.1, h * 0.42, top + 0.1, h * 0.42, 3, 0.007); p.bolts(top - 0.1, h * 0.6, top + 0.1, h * 0.6, 3, 0.007);
    p.text('NO STEP', top, h * 0.51, 0.035, INK, { align: 'center' }); // squeezed across the dorsal: wide letters
    for (const side of [-1, 1]) {
      const x = flank(p, side, R);
      along(p, 'WD-3', x - side * 0.02, h * 0.5, 0.09, INK, side, { spacing: 0.006 });
      along(p, 'AEGIS-9 · MAINTENANCE', x + side * 0.065, h * 0.5, 0.026, INK, side);
      stationMark(p, x, h * 0.83 - 0.0, 0.05, INK);
      p.tag(x - 0.03, h * 0.08, 0.06, 0.035, 'WD3-' + (side > 0 ? '118' : '119'));
      p.warn(x, h * 0.71, 0.05, '!'); p.text('ROTORS', x, h * 0.75, 0.018, INK, { align: 'center' });
      p.oil(x - side * 0.05, h * 0.37, 0.006, 0.6);
    }
    // the belly (the strip's ends): grime and the gun pod's soot
    for (const x of [p.front - Math.PI * R, p.front + Math.PI * R]) { p.soot(x, h * 0.8, 0.12, 0.08, 0.35); p.oil(x, h * 0.45, 0.008, 0.7); }
    wearSmall(p, 1.6, 0.04);
  }, { map: 'wrap', axis: new THREE.Vector3(0, 0, 1), detail: 1.4, hide: ['+y'] }),
  spine: () => spec(FIN.frame, (p) => {
    if (p.axis === '+y') p.grille(0.03, 0.02, p.w - 0.06, p.h - 0.04, 6, true);
    else if (p.side) { p.bolts(0.03, p.h * 0.5, p.w - 0.03, p.h * 0.5, 4, 0.006); }
    wearSmall(p, 0.8, 0.03);
  }),
  intake: () => spec(FIN.steel, (p) => { p.heat(0, 0, p.w, p.h, 0.25, 0.05); p.soot(p.w / 2, p.h / 2, p.w, p.h, 0.3); }, { dirt: 0.8 }),
  brow: () => spec(FIN.frame, (p) => wearSmall(p, 1.2, 0.03)),
  pod: () => spec(FIN.frame, (p) => {
    if (p.axis === '-y') { p.soot(p.w / 2, p.h / 2, p.w * 0.6, p.h * 0.6, 0.9); return p.heat(0, 0, p.w, p.h, 0.5, 0.5); } // the emitter face
    if (p.axis !== 'wrap') return;
    // nose (the emitter) at the image's bottom
    p.heat(0, p.h * 0.55, p.w, p.h * 0.45, 0, 0.55); p.soot(p.front, p.h, p.w * 0.6, p.h * 0.4, 0.6);
    p.seam(-1, p.h * 0.5, p.w + 1, p.h * 0.5, 0.004);
    for (const side of [-1, 1]) { const x = flank(p, side, 0.12); along(p, 'BOLT EMITTER · 2.1 kV', x, p.h * 0.32, 0.018, '#c9cdd1', side); p.warn(x, p.h * 0.62, 0.04, 'volt'); }
    wearSmall(p, 1, 0.03);
  }, { map: 'wrap', axis: new THREE.Vector3(0, 0, 1), hide: ['+y'] }),
  muzzle: () => spec(FIN.steel, (p) => { p.heat(0, 0, p.w, p.h, 0.75, 0.75); p.soot(p.w / 2, p.h / 2, p.w, p.h, 0.4); }, { map: 'wrap', axis: new THREE.Vector3(0, 0, 1) }),
  tailFin: (s: number) => spec(W.body, (p) => {
    if (!p.side) return;
    // amber trailing edge (the aft end: at the image's left on the right fin's outer face, right on the left fin's)
    const outer = (s > 0 && p.axis === '+x') || (s < 0 && p.axis === '-x');
    if (outer || p.axis === '+x' || p.axis === '-x') { const aft = p.axis === '+x' ? 0 : p.w - 0.07; p.area(aft, -1, 0.07, p.h + 2, { color: AMBER }); }
    if (outer) p.text('3', p.w * 0.5, p.h * 0.6, 0.05, INK, { align: 'center' });
    wearSmall(p, 1.5, 0.03);
  }, { share: 'tailFin' + s }),
  arm: () => spec(FIN.frame, (p) => {
    if (p.axis !== 'wrap') return;
    p.area(-1, p.h * 0.05, p.w + 2, p.h * 0.06, { color: AMBER }); p.area(-1, p.h * 0.62, p.w + 2, 0.012, { color: '#111', surf: surf(0.6, 0, false), hgt: 0.6 }); // a cable tie
    wearSmall(p, 2, 0.03);
  }, { share: 'waspArm' }),
  strut: () => spec(FIN.steel, (p) => { if (p.axis === 'wrap') p.brushed(0, 0, p.w, p.h, false, 20); }, { share: 'waspStrut' }),
  duct: (i: number) => spec(W.body, (p) => {
    if (p.axis !== 'wrap') { p.panel(0.02, p.h * 0.2, p.w - 0.04, p.h * 0.6, { r: 0.01, wd: 0.003 }); return wearSmall(p, 2, 0.03); }
    // the guard ring: hazard stripes round the lip, the rotor's number, which way it turns, the warning
    p.hazard(-0.05, 0, p.w + 0.1, p.h * 0.32, 0.025);
    for (let k = 0; k < 4; k++) {
      const x = p.front + (k - 1.5) * (p.w / 4.4);
      p.text(`R${i + 1}`, x, p.h * 0.66, 0.05, INK, { align: 'center' });
      p.arrow(x + 0.07, p.h * 0.66, 0.1, i % 2 ? 0 : Math.PI, INK, 0.008);
      p.text('KEEP HANDS CLEAR', x + 0.3, p.h * 0.66, 0.02, INK, { align: 'center' });
    }
    p.seam(-1, p.h * 0.85, p.w + 1, p.h * 0.85, 0.003);
    wearSmall(p, 1.2, 0.04); // knocked on doorframes round the station
  }, { map: 'wrap', detail: 1.2 }),
  hub: () => spec(FIN.steel, (p) => { if (p.axis === '+y') { p.bolt(p.w / 2, p.h / 2, Math.min(p.w, p.h) * 0.12); p.oil(p.w / 2, p.h / 2, 0.01, 0.4); } else p.brushed(0, 0, p.w, p.h, true, 20); }, { map: 'wrap', share: 'waspHub' }),
  ductStrut: (a: 'x' | 'z') => spec(FIN.frame, (p) => wearSmall(p, 1, 0.02), { share: 'waspDuctStrut' + a }),
  blade: () => spec(FIN.carbon, (p) => {
    // painted tips (so a spinning rotor shows a ring): the outer end is +x
    const tip = 0.03;
    if (p.axis === '+x') p.area(-1, -1, p.w + 2, p.h + 2, { color: '#e3b22a', surf: surf(0.45, 0, true) });
    else if (p.axis !== '-x') { const x = p.axis === '+y' || p.axis === '+z' ? p.w - tip : 0; p.area(x, -1, tip, p.h + 2, { color: '#e3b22a', surf: surf(0.45, 0, true) }); }
    p.scratches(3, 0, 0, p.w, p.h, 0.03);
  }, { share: 'waspBlade', detail: 0.6 }),
};

// ================================================================== BULWARK-TYPE BIPEDS: legs and torso art by livery
export interface LegArt {
  hipAxle(): SkinSpec; thigh(s: number): SkinSpec; ram(k: string): SkinSpec; rod(k: string): SkinSpec; thighGuard(s: number): SkinSpec;
  kneeBall(): SkinSpec; ankleAxle(): SkinSpec; kneecap(s: number): SkinSpec; greave(s: number): SkinSpec; foot(): SkinSpec; toe(): SkinSpec; sole(): SkinSpec;
}
export interface BulwarkArt extends LegArt {
  pelvis(): SkinSpec; waist(): SkinSpec; chest(): SkinSpec; keel(): SkinSpec; collar(): SkinSpec; head(): SkinSpec; ab(i: number): SkinSpec; brow(): SkinSpec;
  cage(): SkinSpec; exhaust(): SkinSpec; exhaustTip(): SkinSpec; pauldron(s: number): SkinSpec; rim(): SkinSpec; shoulder(): SkinSpec; elbow(): SkinSpec;
  upperArm(): SkinSpec; gauntlet(s: number): SkinSpec; fist(): SkinSpec; knuckle(): SkinSpec; thumb(): SkinSpec;
}
export interface PrimeArt extends BulwarkArt {
  crest(): SkinSpec; spike(i: number): SkinSpec;
  /** the command frame's heavy plate: the slab mantles over its shoulders, the hip tassets, the reactor pack and tanks */
  mantle(s: number): SkinSpec; tasset(s: number): SkinSpec; reactor(): SkinSpec; tank(): SkinSpec; ventFin(): SkinSpec;
  /** what the breastplate hides */
  spine(): SkinSpec; backPlate(): SkinSpec; vertebra(): SkinSpec; yoke(): SkinSpec; bearing(): SkinSpec; rib(): SkinSpec; line(): SkinSpec;
  vesselCap(): SkinSpec; tieRod(): SkinSpec; hoop(): SkinSpec;
}

/** a security livery: who the frame is and how hard its life has been */
interface SecLivery {
  armor: Finish; frame: Finish; accent: string; ink: string; light: string;
  model: string; role: string; serial: string; legend: string;
  /** battle damage 0..1: dents, scorches, gouges, field repairs */
  harm: number; prime: boolean;
}
const outerOf = (p: FacePaint, s: number) => (s > 0 && p.axis === '+x') || (s < 0 && p.axis === '-x');
/** t metres from the front edge, on a side face of the robot's s side (front at the face's right on the right side) */
const fromFront = (p: FacePaint, s: number, t: number) => (s > 0 ? p.w - t : t);

function battle(p: FacePaint, L: SecLivery, k = 1) {
  const n = Math.round(p.w * p.h * 10 * L.harm * k);
  for (let i = 0; i < n; i++) p.dent(p.r(0.05, p.w - 0.05), p.r(0.05, p.h - 0.05), p.r(0.02, 0.06));
  for (let i = 0; i < Math.round(n * 0.6); i++) p.scorch(p.r(0, p.w), p.r(0, p.h), p.r(0.03, 0.08));
  // a burst of bolt-gun gouges: parallel, to bare metal
  if (L.harm > 0.5 && p.w * p.h > 0.06 && p.r() < 0.7) { const x = p.r(0.05, p.w * 0.6), y = p.r(0.05, p.h * 0.7), a = p.r(-0.4, 0.4); for (let i = 0; i < 3; i++) p.area(x, y + i * 0.016, Math.min(0.22, p.w * 0.5), 0.004, { color: '#b7bbbf', surf: surf(0.3, 1, false), hgt: 0.42 }); void a; }
}

export function securityBiped(L: SecLivery): PrimeArt {
  const A = L.armor, F = L.frame;
  const legend = (p: FacePaint, x: number, y: number, size: number) => { p.text(L.model, x, y, size, L.ink, { align: 'center', spacing: size * 0.06 }); };
  return {
    hipAxle: () => pin(L.model + 'hipAxle'),
    thigh: (s) => spec(F, (p) => {
      if (!p.side) return;
      p.weld(p.w * 0.5, 0.03, p.w * 0.5, p.h - 0.03, 0.008); p.bolts(0.04, 0.04, p.w - 0.04, 0.04, 3, 0.01); p.oil(p.w * 0.3, 0.06, 0.008, 0.7);
      if (outerOf(p, s)) p.text(s < 0 ? 'L' : 'R', p.w / 2, p.h * 0.55, 0.08, '#8d949b', { align: 'center' });
      wearSmall(p, 1.2); battle(p, L, 0.5);
    }),
    ram: (k) => spec(F, (p) => { if (p.axis !== 'wrap') return; p.area(-1, p.h * 0.1, p.w + 2, 0.018, { color: L.accent }); p.text('HYD', p.front, p.h * 0.5, 0.03, '#c9cdd1', { align: 'center', rot: Math.PI / 2 }); p.oil(p.front, p.h * 0.95, 0.008); }, { map: 'wrap', share: L.model + 'ram' + k }),
    rod: (k) => rodS(L.model + 'rod' + k),
    thighGuard: (s) => spec(A, (p) => {
      if (outerOf(p, s)) {
        // the leg plate: livery stripe, the side letter, the model, a hazard edge at the knee
        p.area(fromFront(p, s, 0.08) - 0.03, -1, 0.06, p.h + 2, { color: L.accent });
        p.text(s < 0 ? 'L' : 'R', fromFront(p, s, 0.19), p.h * 0.35, 0.16, L.ink, { align: 'center' });
        p.text(L.model, fromFront(p, s, 0.19), p.h * 0.55, 0.045, L.ink, { align: 'center' });
        p.panel(0.03, p.h * 0.66, p.w - 0.06, p.h * 0.25, { r: 0.015, wd: 0.005, bolts: true });
        p.tag(fromFront(p, s, 0.26) - 0.03, p.h * 0.72, 0.06, 0.04, L.serial + (s < 0 ? '-L' : '-R'));
      }
      wearSmall(p, 1.6); battle(p, L);
    }, { hide: [s > 0 ? '-x' : '+x'] }),
    kneeBall: () => pin(L.model + 'kneeBall'),
    ankleAxle: () => pin(L.model + 'ankleAxle'),
    kneecap: (s) => spec(A, (p) => {
      if (p.axis === '-z') { p.area(-1, p.h * 0.15, p.w + 2, p.h * 0.12, { color: L.accent }); p.dent(p.w * (s < 0 ? 0.35 : 0.65), p.h * 0.6, 0.03); }
      wearSmall(p, 3, 0.03); battle(p, L, 1.5);
    }, { wear: 0.75 }),
    greave: (s) => spec(A, (p) => {
      if (p.axis === '-z') {
        chevrons(p, 0, 0, p.w, p.h * 0.22, '#e0a81c', '#151515', 2);
        p.text(L.serial, p.w / 2, p.h * 0.45, 0.06, L.ink, { align: 'center', spacing: 0.004 });
        p.text(s < 0 ? 'LH' : 'RH', p.w / 2, p.h * 0.62, 0.04, L.ink, { align: 'center' });
        p.dent(p.w * 0.3, p.h * 0.8, 0.025); p.dent(p.w * 0.7, p.h * 0.5, 0.02);
      } else if (outerOf(p, s)) { p.area(-1, p.h * 0.2, p.w + 2, 0.03, { color: L.accent }); p.bolts(0.03, p.h * 0.75, p.w - 0.03, p.h * 0.75, 3, 0.01); }
      wearSmall(p, 2.4); battle(p, L);
    }, { wear: 0.7 }),
    foot: () => spec(F, (p) => { if (p.side) { p.weld(0, p.h * 0.6, p.w, p.h * 0.6, 0.008); for (let i = 0; i < 12; i++) p.area(p.r(0, p.w), p.h - p.r(0, 0.04), p.r(0.01, 0.05), 0.1, { color: '#4a4842', surf: surf(0.95, 0, false) }); } wearSmall(p, 2.5, 0.03); }, { share: L.model + 'foot', wear: 0.8, dirt: 0.9 }),
    toe: () => spec(A, (p) => { if (p.axis === '-z' || p.axis === '+y') chevrons(p, 0, 0, p.w, p.h, '#e0a81c', '#151515', 2); wearSmall(p, 4, 0.02); }, { share: L.model + 'toe', wear: 0.95, dirt: 0.8 }),
    sole: () => spec(FIN.rubber, (p) => { if (p.axis === '-y') for (let y = 0.02; y < p.h - 0.02; y += 0.05) p.area(0.02, y, p.w - 0.04, 0.025, { hgt: 0.75 }); }, { share: L.model + 'sole' }),

    pelvis: () => spec(F, (p) => {
      if (!p.side) return;
      p.bolts(0.06, 0.04, p.w - 0.06, 0.04, Math.max(2, Math.round(p.w / 0.1)), 0.01);
      if (p.axis === '-z') p.text(`${L.model} · ${L.role}`, p.w / 2, p.h * 0.55, 0.04, '#8d949b', { align: 'center', style: 'emboss' });
      wearSmall(p); battle(p, L, 0.4);
    }, { hide: ['+y'] }),
    waist: () => spec(FIN.steel, (p) => { if (p.axis === 'wrap') { p.brushed(0, 0, p.w, p.h, true, 40); for (let i = 0; i < 8; i++) p.oil(p.r(0, p.w), p.r(0, p.h * 0.3), 0.01, 0.6); } }, { map: 'wrap', dirt: 0.8 }),
    chest: () => spec(A, (p) => {
      if (p.axis === '-z') {
        // the front plate (robot's right at the image's left): the band, the role, the model, the station mark
        // the keel runs down the middle (±0.1 m) and the ab plates cover the lower centre: the art lives either side
        const cx = p.w / 2, L0 = cx - 0.27, R0 = cx + 0.27;
        p.area(-1, p.h * 0.12, p.w + 2, p.h * 0.13, { color: L.accent });
        p.text(L.role, L0, p.h * 0.185, 0.055, L.light, { align: 'center', spacing: 0.008 });
        p.text(L.serial, R0, p.h * 0.185, 0.045, L.light, { align: 'center', spacing: 0.006 });
        p.seam(cx, p.h * 0.3, cx, p.h * 0.98, 0.006);
        if (L.prime) {
          // the command frame's glowing vents sit either side at mid-chest (0.42-0.56 of the face): its marks go above
          stationMark(p, L0, p.h * 0.335, 0.075, L.ink); p.text('AEGIS-9', L0 + 0.1, p.h * 0.335, 0.03, L.ink, { spacing: 0.004 });
          legend(p, R0, p.h * 0.335, 0.075);
        } else {
          stationMark(p, L0 + 0.03, p.h * 0.44, 0.12, L.ink);
          p.text('AEGIS-9', L0 + 0.03, p.h * 0.57, 0.035, L.ink, { align: 'center', spacing: 0.004 });
          legend(p, R0 - 0.03, p.h * 0.44, 0.11);
          p.text(L.legend, R0 - 0.03, p.h * 0.56, 0.024, L.ink, { align: 'center' });
        }
        p.warn(cx - 0.36, p.h * 0.74, 0.07, 'crush'); p.text('CHARGE ZONE', cx - 0.36, p.h * 0.84, 0.022, L.ink, { align: 'center' });
        p.plate(cx + 0.24, p.h * 0.66, 0.22, 0.11, [`${L.model}  S/N ${L.serial}`, 'MASS 610 kg', 'AEGIS-9 SEC DIV'], 'DEFENCE');
        p.panel(0.04, p.h * 0.3, p.w - 0.08, p.h * 0.66, { r: 0.04, wd: 0.006 });
      } else if (p.axis === '+z') {
        // the back: the power-cell bay
        p.warn(p.w / 2, p.h * 0.18, 0.09, 'volt'); p.text('DANGER · 800 V DC', p.w / 2, p.h * 0.3, 0.035, L.ink, { align: 'center' });
        p.text('ISOLATE CELL BEFORE SERVICE', p.w / 2, p.h * 0.36, 0.022, L.ink, { align: 'center' });
        p.panel(p.w * 0.25, p.h * 0.42, p.w * 0.5, p.h * 0.5, { r: 0.03, wd: 0.006, bolts: true });
        p.soot(p.w / 2, p.h * 0.65, 0.2, 0.15, 0.3);
      } else if (p.side) { p.area(-1, p.h * 0.12, p.w + 2, p.h * 0.13, { color: L.accent }); p.text(L.serial, p.w / 2, p.h * 0.5, 0.06, L.ink, { align: 'center' }); p.rivets(0.05, p.h * 0.85, p.w - 0.05, p.h * 0.85, 6, 0.007); }
      else if (p.axis === '+y') { p.text('NO STEP', p.w / 2, p.h / 2, 0.05, L.ink, { align: 'center' }); }
      wearSmall(p, 1.6); battle(p, L, 1.2);
    }, { detail: 1.6 }),
    keel: () => spec(F, (p) => { if (p.side) p.rivets(0.02, 0.02, 0.02, p.h - 0.02, 6, 0.006); wearSmall(p, 2); battle(p, L); }, { wear: 0.7 }),
    collar: () => spec(F, (p) => { if (p.side) p.bolts(0.05, p.h * 0.5, p.w - 0.05, p.h * 0.5, 5, 0.008); wearSmall(p); }),
    head: () => spec(F, (p) => {
      if (p.axis === '+x' || p.axis === '-x') { p.grille(0.06, p.h * 0.35, p.w * 0.45, p.h * 0.3, 4); p.text(L.model, p.w * 0.72, p.h * 0.5, 0.04, '#8d949b', { align: 'center' }); }
      else if (p.axis === '+y') { p.area(-1, p.h * 0.4, p.w + 2, 0.03, { color: L.accent }); }
      wearSmall(p, 1.2); battle(p, L, 0.6);
    }),
    ab: (i) => spec(F, (p) => { if (p.axis === '-z') p.bolts(0.03, p.h / 2, p.w - 0.03, p.h / 2, 2, 0.008); wearSmall(p, 2, 0.03); }, { share: L.model + 'ab' + i }),
    brow: () => spec(A, (p) => { if (p.axis === '-z' || p.axis === '+y') chevrons(p, 0, 0, p.w, p.h, L.accent, '#151515', 1); wearSmall(p, 3, 0.03); }),
    cage: () => spec(FIN.steel, (p) => { p.heat(0, 0, p.w, p.h, 0.3, 0.3); }, { map: 'wrap', axis: new THREE.Vector3(0, 0, 1), share: L.model + 'cage' }),
    exhaust: () => spec(FIN.steel, (p) => { if (p.axis === 'wrap') { p.heat(0, 0, p.w, p.h, 0.9, 0.2); p.soot(p.w / 2, 0, p.w, p.h * 0.4, 0.8); } }, { map: 'wrap', share: L.model + 'exhaust' }),
    exhaustTip: () => spec(F, (p) => { p.soot(p.w / 2, p.h / 2, p.w, p.h, 1); p.heat(0, 0, p.w, p.h, 0.6, 0.3); }, { map: 'wrap', share: L.model + 'exhaustTip' }),
    pauldron: (s) => spec(A, (p) => {
      if (p.axis !== 'wrap') {
        // the crown: the unit's mark, readable from above (the balcony, the catwalks)
        if (p.axis === '+y') { stationMark(p, p.w / 2, p.h / 2, Math.min(p.w, p.h) * 0.4, L.ink); }
        return wearSmall(p, 2);
      }
      const R = 0.29 * 1.1, ox = flank(p, s, R);
      p.area(-1, p.h * 0.62, p.w + 2, p.h * 0.14, { color: L.accent });
      p.text(L.model, ox, p.h * 0.36, 0.11, L.ink, { align: 'center', spacing: 0.01 });
      p.text(s < 0 ? 'PORT' : 'STBD', ox, p.h * 0.69, 0.035, L.light, { align: 'center' });
      p.text(L.serial, p.front, p.h * 0.36, 0.04, L.ink, { align: 'center' });
      p.bolts(0, p.h * 0.88, p.w, p.h * 0.88, 18, 0.01);
      wearSmall(p, 2.2); battle(p, L, 1.4);
    }, { map: 'wrap', detail: 1.3 }),
    rim: () => spec(F, (p) => wearSmall(p, 3, 0.03), { share: L.model + 'rim', wear: 0.8 }),
    shoulder: () => pin(L.model + 'shoulder'),
    elbow: () => pin(L.model + 'elbow'),
    upperArm: () => spec(F, (p) => { if (p.side) { p.weld(0.02, 0.03, 0.02, p.h - 0.03, 0.007); p.oil(p.w / 2, 0.04, 0.01, 0.7); } wearSmall(p, 1.4); }, { share: L.model + 'upperArm' }),
    gauntlet: (s) => spec(A, (p) => {
      // the ram: chevrons on its face, the paint knocked off its knuckle edge
      if (p.axis === '-z') { chevrons(p, 0, 0, p.w, p.h * 0.45, '#e0a81c', '#151515', 3); p.text('IMPACT FACE', p.w / 2, p.h * 0.62, 0.03, L.ink, { align: 'center' }); p.dent(p.w * 0.4, p.h * 0.3, 0.04); p.dent(p.w * 0.65, p.h * 0.18, 0.03); }
      else if (outerOf(p, s)) { p.area(-1, p.h * 0.1, p.w + 2, 0.04, { color: L.accent }); p.text(s < 0 ? 'L' : 'R', p.w / 2, p.h * 0.5, 0.12, L.ink, { align: 'center' }); }
      wearSmall(p, 3.5, 0.04); battle(p, L, 1.5);
    }, { wear: 0.85 }),
    fist: () => spec(F, (p) => { wearSmall(p, 4, 0.03); p.spatter(4, 0, 0, p.w, p.h, 0.01); }, { share: L.model + 'fist', wear: 0.9 }),
    knuckle: () => spec(FIN.steel, (p) => { p.scratches(16, 0, 0, p.w, p.h, 0.04); }, { share: L.model + 'knuckle', dirt: 0.8 }),
    thumb: () => spec(FIN.steel, (p) => { p.scratches(10, 0, 0, p.w, p.h, 0.04); }, { share: L.model + 'thumb', dirt: 0.8 }),
    crest: () => spec(A, (p) => {
      if (p.side) { p.hazard(-0.02, -0.02, p.w + 0.04, p.h * 0.35, 0.025); p.text('CMD', p.w * 0.5, p.h * 0.65, 0.05, L.light, { align: 'center' }); }
      wearSmall(p, 2); battle(p, L);
    }),
    spike: (i) => spec(FIN.steel, (p) => { p.heat(0, 0, p.w, p.h, 0.6, 0); p.scratches(8, 0, 0, p.w, p.h, 0.05); }, { map: 'wrap', share: L.model + 'spike' + i }),
    mantle: (s) => spec(A, (p) => {
      if (p.axis === '+y') {
        // read from the catwalks: the command band, the station mark, the side
        p.area(-1, p.h * 0.18, p.w + 2, p.h * 0.12, { color: L.accent });
        stationMark(p, p.w / 2, p.h * 0.58, Math.min(p.w, p.h) * 0.26, L.ink);
        p.text(s < 0 ? 'PORT' : 'STBD', p.w / 2, p.h * 0.86, 0.045, L.light, { align: 'center' });
        p.rivets(0.04, 0.04, p.w - 0.04, 0.04, 9, 0.008);
      } else if (outerOf(p, s)) {
        chevrons(p, 0, p.h * 0.55, p.w, p.h * 0.45, '#e0a81c', '#151515', 3);
        p.text('CMD', p.w / 2, p.h * 0.3, 0.07, L.ink, { align: 'center', spacing: 0.01 });
      } else if (p.axis === '-z') { p.area(-1, p.h * 0.4, p.w + 2, p.h * 0.2, { color: L.accent }); }
      wearSmall(p, 2.6); battle(p, L, 1.6);
    }, { detail: 1.2 }),
    tasset: (s) => spec(A, (p) => {
      if (p.axis === '-z' || outerOf(p, s)) {
        p.area(-1, p.h * 0.78, p.w + 2, p.h * 0.1, { color: L.accent });
        p.bolts(0.03, p.h * 0.12, p.w - 0.03, p.h * 0.12, 3, 0.009);
        p.text(L.serial, p.w / 2, p.h * 0.45, 0.035, L.ink, { align: 'center' });
      }
      wearSmall(p, 2.4); battle(p, L, 1.3);
    }, { wear: 0.8 }),
    reactor: () => spec(F, (p) => {
      if (p.axis === '+z') {
        p.warn(p.w / 2, p.h * 0.3, 0.08, 'volt'); p.text('REACTOR · DO NOT VENT', p.w / 2, p.h * 0.55, 0.026, L.ink, { align: 'center' });
        p.panel(0.03, p.h * 0.66, p.w - 0.06, p.h * 0.28, { r: 0.02, wd: 0.005, bolts: true });
        p.soot(p.w / 2, p.h, p.w, p.h * 0.5, 0.6);
      } else if (p.side) { p.grille(0.04, p.h * 0.25, p.w - 0.08, p.h * 0.5, 6); p.heat(0, 0, p.w, p.h, 0.35, 0.2); }
      else if (p.axis === '+y') { p.heat(0, 0, p.w, p.h, 0.7, 0.3); p.soot(p.w / 2, p.h / 2, p.w, p.h, 0.7); }
      wearSmall(p, 1.6); battle(p, L, 0.8);
    }),
    tank: () => spec(FIN.steel, (p) => {
      if (p.axis !== 'wrap') return;
      p.area(-1, p.h * 0.2, p.w + 2, p.h * 0.08, { color: '#2e8fb0' }); p.area(-1, p.h * 0.72, p.w + 2, p.h * 0.08, { color: '#2e8fb0' });
      p.text('COOLANT', p.front, p.h * 0.5, 0.035, '#e8eef2', { align: 'center', rot: Math.PI / 2 });
      p.brushed(0, 0, p.w, p.h, true, 24); for (let i = 0; i < 4; i++) p.oil(p.r(0, p.w), p.r(0, p.h * 0.2), 0.008, 0.6);
    }, { map: 'wrap', share: L.model + 'tank' }),
    ventFin: () => spec(FIN.steel, (p) => { p.heat(0, 0, p.w, p.h, 0.8, 0.25); p.soot(p.w / 2, p.h, p.w, p.h * 0.6, 0.5); }, { share: L.model + 'ventFin' }),
    // under the breastplate: bare working metal, scorched by the vessel it stands round
    spine: () => spec(F, (p) => { if (p.side) { p.bolts(p.w * 0.5, 0.05, p.w * 0.5, p.h - 0.05, 5, 0.01); p.heat(0, p.h * 0.2, p.w, p.h * 0.5, 0.6, 0.3); } wearSmall(p, 1.4); }),
    backPlate: () => spec(F, (p) => {
      if (p.axis !== '-z') return;
      p.heat(p.w * 0.15, p.h * 0.1, p.w * 0.7, p.h * 0.7, 0.8, 0.3); p.soot(p.w / 2, p.h * 0.45, p.w * 0.7, p.h * 0.7, 0.7);
      p.bolts(0.04, 0.04, p.w - 0.04, 0.04, 6, 0.01); p.bolts(0.04, p.h - 0.04, p.w - 0.04, p.h - 0.04, 6, 0.01);
      p.text('CORE BAY', p.w * 0.16, p.h * 0.86, 0.03, L.ink, { align: 'center' }); wearSmall(p, 1.2);
    }),
    vertebra: () => spec(FIN.steel, (p) => { p.scratches(6, 0, 0, p.w, p.h, 0.04); p.oil(p.w / 2, p.h * 0.6, 0.012, 0.6); }, { share: L.model + 'vertebra', dirt: 0.8 }),
    yoke: () => spec(FIN.steel, (p) => { if (p.axis === 'wrap') { p.brushed(0, 0, p.w, p.h, true, 40); p.heat(0, p.h * 0.3, p.w, p.h * 0.4, 0.7, 0.3); } }, { map: 'wrap' }),
    bearing: () => spec(F, (p) => { if (p.side) { p.bolts(0.03, p.h * 0.2, p.w - 0.03, p.h * 0.2, 2, 0.01); p.oil(p.w / 2, p.h * 0.7, 0.014, 0.8); } wearSmall(p, 1.6); }, { share: L.model + 'bearing' }),
    rib: () => spec(F, (p) => { p.heat(p.w * 0.5, 0, p.w * 0.5, p.h, 0.8, 0.3); p.scratches(8, 0, 0, p.w, p.h, 0.05); }, { map: 'native', native: [0.56, 0.15], wear: 0.8 }),
    line: () => spec(FIN.steel, (p) => { if (p.axis === 'wrap') { p.area(-1, p.h * 0.4, p.w + 2, 0.02, { color: '#2e8fb0' }); p.heat(0, 0, p.w, p.h * 0.3, 0.6, 0.2); } }),
    vesselCap: () => spec(FIN.steel, (p) => { p.heat(0, 0, p.w, p.h, 0.95, 0.35); if (p.axis === 'wrap') p.bolts(0, p.h * 0.5, p.w, p.h * 0.5, 12, 0.008); }, { map: 'wrap', share: L.model + 'vesselCap' }),
    tieRod: () => spec(FIN.steel, (p) => p.heat(0, 0, p.w, p.h, 0.9, 0.3), { share: L.model + 'tieRod' }),
    hoop: () => spec(FIN.steel, (p) => p.heat(0, 0, p.w, p.h, 1, 0.35), { map: 'wrap', axis: new THREE.Vector3(0, 0, 1) }),
  };
}

/** B-7 riot frame: security grey, the red band, years of corridor work */
export const BULWARK = securityBiped({
  armor: paintFin('#7f8995', { wear: 0.4, dirt: 0.5, rust: 0.25 }), frame: FIN.frame, accent: '#a83227', ink: INK, light: WHITE,
  model: 'B-7', role: 'SECURITY', serial: '7-0316', legend: 'RIOT CONTROL FRAME', harm: 0.25, prime: false,
});
/** B-7P command frame: graphite, the red band and the gold of command, a career of purges in its plates */
export const PRIME = securityBiped({
  armor: paintFin('#4a515a', { wear: 0.6, dirt: 0.6, rust: 0.35, rough: 0.38 }), frame: paintFin('#24272b', { rough: 0.48, metal: 0.2, wear: 0.55, dirt: 0.7, rust: 0.45, primer: OXIDE }),
  accent: '#b0302a', ink: '#d9c48a', light: '#f0e6c8',
  model: 'B-7P', role: 'COMMAND', serial: 'P-0001', legend: 'SECURITY COMMAND FRAME', harm: 0.85, prime: true,
});

// ================================================================== STRIDER: ST-4 perimeter tripod
const S_BODY = paintFin('#4d5866', { wear: 0.45, dirt: 0.5, rust: 0.25, rough: 0.4 });
export const ST = {
  shell: () => spec(S_BODY, (p) => {
    if (p.axis === '+y') {
      // the dome from above: the roundel, the unit, a service hatch, lifting eyes (front at the image's top)
      const cx = p.w / 2, cy = p.h / 2;
      stationMark(p, cx, cy + 0.12, 0.3, '#c9d0d6');
      p.text('ST-4', cx, cy - 0.2, 0.12, WHITE, { align: 'center', spacing: 0.02 });
      p.panel(cx - 0.18, cy + 0.32, 0.36, 0.18, { r: 0.02, wd: 0.005, bolts: true }); p.text('SENSOR SERVICE', cx, cy + 0.41, 0.025, WHITE, { align: 'center' });
      for (const a of [0, 2.09, 4.19]) { const x = cx + Math.sin(a) * 0.42, y = cy - Math.cos(a) * 0.42; p.bolt(x, y, 0.02); }
      return wearSmall(p, 1.2);
    }
    if (p.axis !== 'wrap') return;
    // the skirt band (only the steep lower half of this strip is on the shell: the rest maps onto the dome's top):
    // a white stripe, the laser labels either side of the barrel, the unit's legend round the back
    p.area(-1, p.h * 0.53, p.w + 2, 0.022, { color: WHITE });
    for (const side of [-1, 1]) { const x = p.front + side * 0.42; laserLabel(p, x, p.h * 0.74, 0.09); p.text('LASER', x + side * 0.1, p.h * 0.7, 0.03, WHITE, { align: side > 0 ? 'left' : 'right' }); p.text('APERTURE', x + side * 0.1, p.h * 0.79, 0.022, WHITE, { align: side > 0 ? 'left' : 'right' }); }
    const back = p.front + Math.PI * 0.62 * 1.1;
    p.text('AEGIS-9  ·  PERIMETER DEFENCE  ·  ST-4', back, p.h * 0.68, 0.045, WHITE, { align: 'center', spacing: 0.008 });
    p.text('AVOID EYE OR SKIN EXPOSURE TO DIRECT OR SCATTERED RADIATION', back, p.h * 0.82, 0.02, WHITE, { align: 'center' });
    for (const side of [-1, 1]) { const x = p.front + side * Math.PI * 0.62 * 0.55; p.text('ST-4', x, p.h * 0.74, 0.07, WHITE, { align: 'center', spacing: 0.01 }); }
    p.bolts(0, p.h * 0.92, p.w, p.h * 0.92, 40, 0.01);
    wearSmall(p, 1.5); for (let i = 0; i < 10; i++) p.oil(p.r(0, p.w), p.h * 0.95, 0.008, 0.5);
  }, { map: 'wrap', detail: 1.3 }),
  belly: () => spec(FIN.frame, (p) => { if (p.axis === 'wrap') { p.bolts(0, p.h * 0.1, p.w, p.h * 0.1, 30, 0.01); for (let i = 0; i < 12; i++) p.oil(p.r(0, p.w), p.r(0, p.h * 0.5), 0.01, 0.7); } wearSmall(p); }, { map: 'wrap', dirt: 0.85 }),
  rim: () => spec(FIN.steel, (p) => p.scratches(30, 0, 0, p.w, p.h, 0.08), { dirt: 0.7 }),
  socket: () => pin('stSocket'),
  turret: () => spec(FIN.frame, (p) => {
    if (p.axis === '+x' || p.axis === '-x') { p.grille(0.05, p.h * 0.55, p.w * 0.5, p.h * 0.25, 5); p.text('OPTICS · ST-4', p.w / 2, p.h * 0.3, 0.03, '#c9cdd1', { align: 'center' }); }
    else if (p.axis === '+y') { p.area(-1, p.h * 0.2, p.w + 2, 0.03, { color: '#e0a81c' }); }
    wearSmall(p, 1.2);
  }),
  lensRing: () => spec(FIN.steel, (p) => p.heat(0, 0, p.w, p.h, 0.4, 0.4)),
  barrel: () => spec(FIN.steel, (p) => {
    if (p.axis !== 'wrap') return p.soot(p.w / 2, p.h / 2, p.w, p.h, 1);
    // the muzzle end is the image's top: tempered straw, bronze, blue with use
    p.heat(0, 0, p.w, p.h, 0.95, 0.1); p.brushed(0, 0, p.w, p.h, false, 40);
    p.text('3.2 MW', p.front, p.h * 0.75, 0.03, INK, { align: 'center', rot: Math.PI / 2 });
  }, { detail: 1.2 }),
  coolRing: () => spec(FIN.frame, (p) => { p.heat(0, 0, p.w, p.h, 0.5, 0.5); p.soot(p.w / 2, p.h / 2, p.w, p.h, 0.3); }, { map: 'wrap', share: 'stCoolRing' }),
  muzzle: () => spec(FIN.frame, (p) => { if (p.axis === '-z') { p.soot(p.w / 2, p.h / 2, p.w * 0.6, p.h * 0.6, 1); p.heat(0, 0, p.w, p.h, 0.8, 0.8); } else p.heat(0, 0, p.w, p.h, 0.5, 0.2); }),
  sink: () => spec(FIN.frame, (p) => { p.heat(0, 0, p.w, p.h, 0.35, 0.1); p.soot(p.w / 2, 0, p.w, p.h * 0.5, 0.4); }),
  mast: () => spec(FIN.steel, (p) => { if (p.axis === 'wrap') p.area(-1, p.h * 0.1, p.w + 2, 0.02, { color: '#c0281e' }); }),
  knee: () => pin('stKnee'),
  collar: (k: string) => pin('stCollar' + k),
  upper: (i: number) => spec(FIN.frame, (p) => {
    if (p.axis !== 'wrap') return;
    p.area(-1, p.h * 0.18, p.w + 2, 0.05, { color: WHITE });
    p.text(`${i + 1}`, p.front, p.h * 0.3, 0.1, WHITE, { align: 'center' });
    p.weld(p.front + 0.16, 0.05, p.front + 0.16, p.h - 0.05, 0.008); p.oil(p.front, p.h * 0.12, 0.012, 0.8);
    wearSmall(p, 1.4);
  }, { map: 'wrap' }),
  lower: (i: number) => spec(S_BODY, (p) => {
    if (p.axis !== 'wrap') return;
    // the shank: white leg number, hazard band above the foot, station grime splashed up from the deck
    p.text(`ST-4 · LEG ${i + 1}`, p.front, p.h * 0.32, 0.035, WHITE, { align: 'center', rot: Math.PI / 2 });
    p.hazard(-0.02, p.h * 0.78, p.w + 0.04, p.h * 0.05, 0.03);
    for (let k = 0; k < 30; k++) p.area(p.r(0, p.w), p.h * p.r(0.85, 1), p.r(0.005, 0.02), p.r(0.005, 0.03), { color: '#3c3a36', surf: surf(0.9, 0, false) });
    wearSmall(p, 2);
  }, { map: 'wrap', dirt: 0.8 }),
  stake: () => spec(FIN.steel, (p) => { p.scratches(30, 0, 0, p.w, p.h, 0.04, Math.PI / 2, 0.3); p.area(0, p.h * 0.5, p.w, p.h * 0.5, { color: '#6d6a63' }); }, { map: 'wrap', share: 'stStake', dirt: 1 }),
};
