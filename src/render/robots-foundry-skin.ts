// THE FOUNDRY MACHINES' SKINS: art for every piece of the crawler, the welder and the slag hauler (robots-foundry.ts
// places the pieces). The Titan's civilian livery (white enamel, blue service bands, AEGIS-9 HEAVY WORKS) on small
// machines that live in the heat: slag spatter up their legs, scorch round anything that holds a flame, tempered steel,
// foundry sand in every recess. Station and maker marks only (never the AI's name).
import * as THREE from 'three';
import { surf, type FacePaint } from './skin';
import { stationMark, BLUE, INK, WHITE } from './skin/marks';
import { FIN, paintFin, spec, wearSmall, along, flank, chevrons } from './robots-skin';
import type { LegArt } from './robots-skin';

const ENAMEL = paintFin('#d7dbd6', { rough: 0.38, wear: 0.42, dirt: 0.55, rust: 0.3 });
const LIVERY_BLUE = paintFin(BLUE, { rough: 0.4, wear: 0.5, dirt: 0.55 });
/** cast and fabricated frames in the foundry: graphite over red oxide, heavier dirt */
const FRAME = { ...FIN.frame, color: '#2e3236', dirt: 0.8, rust: 0.5 };
const SAND = '#3b3128';
const outerOf = (p: FacePaint, s: number) => (s > 0 && p.axis === '+x') || (s < 0 && p.axis === '-x');
const fromFront = (p: FacePaint, s: number, t: number) => (s > 0 ? p.w - t : t);
/** foundry life: slag spatter rising from the floor, sand in the bottom edge */
function foundry(p: FacePaint, k = 1) {
  p.spatter(Math.round(p.w * p.h * 22 * k), 0, p.h * 0.4, p.w, p.h * 0.6, 0.01, 1.8);
  for (let i = 0; i < Math.round(p.w * 14 * k); i++) p.area(p.r(0, p.w), p.h - p.r(0, 0.03), p.r(0.01, 0.05), 0.1, { color: SAND, surf: surf(0.95, 0, false) });
}
const pin = (k: string) => spec(FIN.steel, (p) => { if (p.axis === 'wrap') p.brushed(0, 0, p.w, p.h, true, 30); else p.oil(p.w / 2, p.h / 2, Math.min(p.w, p.h) * 0.08, 0.6); }, { map: 'wrap', share: k, dirt: 0.75 });

// ================================================================== RIVET CRAWLER: RC-6 maintenance unit
/** the carapace's wrap radius (its widest half-width) */
const CR_R = 0.27 * 1.15;
export const CR = {
  carapace: () => spec(ENAMEL, (p) => {
    if (p.axis !== 'wrap') return wearSmall(p, 1);
    const top = p.front, h = p.h; // y 0 = tail, y h = nose
    // the blue service band, the unit's number big on its back, hazard edge at its nose
    p.area(-1, h * 0.2, p.w + 2, h * 0.08, { color: BLUE });
    chevrons(p, -1, h * 0.86, p.w + 2, h * 0.1, '#e0a81c', '#151515', 1);
    for (const side of [-1, 1]) {
      const x = flank(p, side, CR_R);
      along(p, 'RC-6', x - side * 0.03, h * 0.55, 0.07, BLUE, side, { spacing: 0.006 });
      along(p, 'RIVET UNIT · HEAVY WORKS', x + side * 0.03, h * 0.55, 0.022, INK, side);
      p.tag(x - 0.03, h * 0.32, 0.06, 0.035, 'RC6-' + (side > 0 ? '4417' : '4418'));
    }
    stationMark(p, top, h * 0.45, 0.09, BLUE);
    p.text('NO STEP', top, h * 0.66, 0.03, INK, { align: 'center' });
    p.panel(top - 0.12, h * 0.6, 0.24, h * 0.16, { r: 0.015, wd: 0.004 });
    for (let i = 0; i < 6; i++) p.oil(p.r(0, p.w), h * p.r(0.3, 0.7), 0.006, 0.5);
    wearSmall(p, 2.4, 0.04); foundry(p, 0.8);
  }, { map: 'wrap', axis: new THREE.Vector3(0, 0, 1), detail: 1.4, hide: ['+y'] }),
  belly: () => spec(FRAME, (p) => { if (p.axis === 'wrap') { p.bolts(0, p.h * 0.5, p.w, p.h * 0.5, 14, 0.008); for (let i = 0; i < 10; i++) p.oil(p.r(0, p.w), p.h * p.r(0.2, 0.6), 0.008, 0.7); } foundry(p, 1.5); }, { map: 'wrap', axis: new THREE.Vector3(0, 0, 1), dirt: 1 }),
  spine: () => spec(FRAME, (p) => { if (p.axis === '+y') p.grille(0.02, 0.02, p.w - 0.04, p.h - 0.04, 8, true); wearSmall(p, 1, 0.03); }),
  plate: (s: number) => spec(ENAMEL, (p) => {
    if (p.axis === '+y') { p.area(-1, p.h * 0.75, p.w + 2, p.h * 0.1, { color: BLUE }); p.text(s < 0 ? 'L' : 'R', p.w * 0.5, p.h * 0.4, 0.06, BLUE, { align: 'center' }); }
    else if (outerOf(p, s)) p.rivets(0.02, p.h * 0.4, p.w - 0.02, p.h * 0.4, 6, 0.005);
    wearSmall(p, 1.4, 0.03); foundry(p);
  }, { wear: 0.5 }),
  head: () => spec(FRAME, (p) => {
    if (p.axis === '-z' || p.axis === '+x' || p.axis === '-x') { p.area(-1, 0.012, p.w + 2, 0.012, { color: BLUE }); p.text('RC-6', p.w / 2, p.h * 0.65, 0.025, '#c9cdd1', { align: 'center' }); }
    wearSmall(p, 1.5, 0.03); foundry(p);
  }),
  barrel: () => spec(FIN.steel, (p) => { if (p.axis === 'wrap') { p.heat(0, 0, p.w, p.h, 0.8, 0.15); p.brushed(0, 0, p.w, p.h, false, 20); } else p.soot(p.w / 2, p.h / 2, p.w, p.h, 1); }),
  muzzle: () => spec(FIN.steel, (p) => { p.heat(0, 0, p.w, p.h, 0.85, 0.85); p.soot(p.w / 2, p.h / 2, p.w, p.h, 0.6); }),
  breech: () => spec(FRAME, (p) => { if (p.side) { p.warn(p.w / 2, p.h * 0.5, Math.min(p.h, p.w) * 0.6, '!'); } p.heat(0, 0, p.w, p.h, 0.15, 0.15); }),
  hipRing: () => spec(FRAME, (p) => { if (p.side) p.bolts(0.03, p.h / 2, p.w - 0.03, p.h / 2, Math.max(2, Math.round(p.w / 0.06)), 0.007); foundry(p, 1.4); wearSmall(p); }, { hide: ['+y'] }),
  belt: () => spec(FIN.zinc, (p) => { p.scratches(4, 0, 0, p.w, p.h, 0.02); }, { share: 'crBelt' }),
  reel: () => spec(FIN.steel, (p) => { if (p.axis !== 'wrap') { p.bolt(p.w / 2, p.h / 2, p.w * 0.12); p.text('RIVET FEED', p.w / 2, p.h * 0.75, 0.02, INK, { align: 'center' }); } }, { map: 'wrap', share: 'crReel' }),
  magMount: () => spec(FRAME, (p) => { p.heat(0, 0, p.w, p.h, 0.25, 0.1); wearSmall(p, 1, 0.02); }),
  hipBall: () => pin('crHip'),
  thighRod: () => spec(ENAMEL, (p) => { if (p.axis === 'wrap') { p.area(-1, p.h * 0.75, p.w + 2, p.h * 0.1, { color: BLUE }); } wearSmall(p, 1.2, 0.03); foundry(p, 0.7); }, { share: 'crThigh', wear: 0.5 }),
  thighPlate: () => spec(ENAMEL, (p) => { wearSmall(p, 1.2, 0.03); foundry(p); }, { share: 'crThighPlate', wear: 0.5 }),
  kneeBall: () => pin('crKnee'),
  shin: () => spec(FRAME, (p) => { if (p.axis === 'wrap') { p.hazard(-0.02, p.h * 0.85, p.w + 0.04, p.h * 0.05, 0.02); } wearSmall(p, 2, 0.03); foundry(p, 2); }, { share: 'crShin', dirt: 1 }),
  foot: () => spec(FIN.steel, (p) => { p.scratches(10, 0, 0, p.w, p.h, 0.03); p.area(0, p.h * 0.5, p.w, p.h * 0.5, { color: SAND }); }, { map: 'wrap', share: 'crFoot', dirt: 1 }),
};

// ================================================================== TORCH: TW-2 welding frame
/** the foundry legs: enamel plates, blue bands, spatter up from the casting floor */
const legs: LegArt = {
  hipAxle: () => pin('toHipAxle'),
  thigh: (s) => spec(FRAME, (p) => { if (p.side) { p.weld(p.w * 0.5, 0.03, p.w * 0.5, p.h - 0.03, 0.008); p.oil(p.w * 0.3, 0.05, 0.008); if (outerOf(p, s)) p.text(s < 0 ? 'L' : 'R', p.w / 2, p.h * 0.55, 0.08, '#8d949b', { align: 'center' }); } wearSmall(p, 1.2); foundry(p, 0.6); }),
  ram: (k) => spec(LIVERY_BLUE, (p) => { if (p.axis === 'wrap') { p.text('HYD', p.front, p.h * 0.5, 0.03, WHITE, { align: 'center', rot: Math.PI / 2 }); p.oil(p.front, p.h * 0.95, 0.008); } }, { map: 'wrap', share: 'toRam' + k }),
  rod: (k) => spec(FIN.chrome, (p) => { if (p.axis === 'wrap') { p.brushed(0, 0, p.w, p.h, true, 30); p.spatter(3, 0, 0, p.w, p.h, 0.006); } }, { map: 'wrap', share: 'toRod' + k }),
  thighGuard: (s) => spec(ENAMEL, (p) => {
    if (outerOf(p, s)) {
      p.area(-1, p.h * 0.08, p.w + 2, 0.05, { color: BLUE });
      p.text(s < 0 ? 'L' : 'R', fromFront(p, s, 0.17), p.h * 0.4, 0.15, BLUE, { align: 'center' });
      p.text('TW-2', fromFront(p, s, 0.17), p.h * 0.6, 0.045, INK, { align: 'center' });
      p.panel(0.03, p.h * 0.68, p.w - 0.06, p.h * 0.24, { r: 0.015, wd: 0.005, bolts: true });
    }
    wearSmall(p, 1.8); foundry(p);
  }, { hide: [s > 0 ? '-x' : '+x'] }),
  kneeBall: () => pin('toKneeBall'),
  ankleAxle: () => pin('toAnkleAxle'),
  kneecap: () => spec(ENAMEL, (p) => { if (p.axis === '-z') p.area(-1, p.h * 0.15, p.w + 2, p.h * 0.12, { color: BLUE }); wearSmall(p, 3, 0.03); foundry(p, 1.5); }, { wear: 0.75 }),
  greave: (s) => spec(ENAMEL, (p) => {
    if (p.axis === '-z') {
      p.area(-1, 0, p.w + 2, p.h * 0.12, { color: BLUE });
      p.text('02', p.w / 2, p.h * 0.4, 0.12, BLUE, { align: 'center', spacing: 0.006 });
      p.text(s < 0 ? 'SHIN · LH' : 'SHIN · RH', p.w / 2, p.h * 0.62, 0.03, INK, { align: 'center' });
      p.scorch(p.w * (s < 0 ? 0.3 : 0.7), p.h * 0.8, 0.05);
    }
    wearSmall(p, 2.4); foundry(p, 2);
  }, { wear: 0.7 }),
  foot: () => spec(FRAME, (p) => { if (p.side) p.weld(0, p.h * 0.6, p.w, p.h * 0.6, 0.008); wearSmall(p, 2.5, 0.03); foundry(p, 3); }, { share: 'toFoot', wear: 0.8, dirt: 1 }),
  toe: () => spec(ENAMEL, (p) => { if (p.axis === '-z' || p.axis === '+y') chevrons(p, 0, 0, p.w, p.h, '#e0a81c', '#151515', 2); wearSmall(p, 4, 0.02); foundry(p, 2); }, { share: 'toToe', wear: 0.95, dirt: 0.9 }),
  sole: () => spec(FIN.rubber, (p) => { if (p.axis === '-y') for (let y = 0.02; y < p.h - 0.02; y += 0.05) p.area(0.02, y, p.w - 0.04, 0.025, { hgt: 0.75 }); }, { share: 'toSole' }),
};
export const TO = {
  ...legs,
  pelvis: () => spec(FRAME, (p) => { if (p.axis === '-z') p.text('AEGIS-9 HEAVY WORKS · TW-2', p.w / 2, p.h * 0.5, 0.032, '#8d949b', { align: 'center', style: 'emboss' }); if (p.side) p.bolts(0.05, 0.03, p.w - 0.05, 0.03, 6, 0.009); wearSmall(p); foundry(p); }, { hide: ['+y'] }),
  waist: () => spec(FIN.steel, (p) => { if (p.axis === 'wrap') { p.brushed(0, 0, p.w, p.h, true, 40); for (let i = 0; i < 6; i++) p.oil(p.r(0, p.w), p.r(0, p.h * 0.3), 0.01, 0.6); } }, { map: 'wrap', dirt: 0.85 }),
  chest: () => spec(ENAMEL, (p) => {
    if (p.axis === '-z') {
      // the front slab (robot's right at the image's left): the bib grille covers the middle (±0.25 m, 0.22-0.66
      // of the face) and the ab bars the lower centre, so the livery lives in the band and the side strips; the torch
      // side (robot's right, the image's left) is scorched by its own flame
      const cx = p.w / 2;
      p.area(-1, p.h * 0.06, p.w + 2, p.h * 0.14, { color: BLUE });
      p.text('TW-2  ·  WELDING FRAME', cx, p.h * 0.13, 0.045, WHITE, { align: 'center', spacing: 0.008 });
      stationMark(p, p.w - 0.085, p.h * 0.36, 0.1, BLUE); p.text('AEGIS-9', p.w - 0.085, p.h * 0.47, 0.024, INK, { align: 'center' });
      p.warn(0.085, p.h * 0.36, 0.09, 'hot'); p.text('HOT WORK', 0.085, p.h * 0.47, 0.022, INK, { align: 'center' });
      p.text('02', p.w - 0.085, p.h * 0.66, 0.09, BLUE, { align: 'center' });
      p.scorch(0.1, p.h * 0.62, 0.1); p.soot(0.08, p.h * 0.3, 0.1, 0.25, 0.5); p.spatter(14, 0, p.h * 0.3, p.w * 0.3, p.h * 0.7, 0.01);
    } else if (p.axis === '+z') {
      p.text('FLAMMABLE GAS', p.w / 2, p.h * 0.12, 0.05, INK, { align: 'center' }); p.warn(p.w / 2, p.h * 0.28, 0.09, '!');
      p.text('NO OIL OR GREASE ON OXYGEN FITTINGS', p.w / 2, p.h * 0.4, 0.022, INK, { align: 'center' });
    } else if (p.side) {
      p.area(-1, p.h * 0.06, p.w + 2, p.h * 0.14, { color: BLUE }); p.rivets(0.04, p.h * 0.88, p.w - 0.04, p.h * 0.88, 6, 0.007);
      if (p.axis === '+x') { p.heat(0, 0, p.w, p.h, 0.2, 0); p.scorch(p.w * 0.7, p.h * 0.6, 0.08); }
      else p.plate(0.08, p.h * 0.32, Math.min(0.32, p.w - 0.16), 0.14, ['MODEL TW-2  S/N 0207', 'OXY-FUEL · 3 200 °C', 'AEGIS-9 DECK 6'], 'HEAVY WORKS');
    }
    wearSmall(p, 1.8); foundry(p);
  }, { detail: 1.6 }),
  bib: () => spec(FRAME, (p) => { if (p.axis === '-z') p.grille(0.03, 0.03, p.w - 0.06, p.h - 0.06, 5); wearSmall(p); }),
  abBar: () => spec(FRAME, (p) => wearSmall(p, 2, 0.03), { share: 'toAb' }),
  hood: () => spec(ENAMEL, (p) => {
    // a welder's hood: blackened round the lens, scorch on its brow, its number on the crown
    if (p.axis === '-z') { p.soot(p.w / 2, p.h * 0.5, p.w * 0.55, p.h * 0.45, 0.75); p.heat(0, 0, p.w, p.h, 0.3, 0.1); }
    else if (p.axis === '+y') { p.area(-1, p.h * 0.42, p.w + 2, p.h * 0.16, { color: BLUE }); p.text('02', p.w / 2, p.h * 0.75, 0.08, BLUE, { align: 'center' }); }
    else if (p.side) { p.text('TW-2', p.w / 2, p.h * 0.4, 0.05, BLUE, { align: 'center' }); p.grille(0.06, p.h * 0.6, p.w - 0.12, p.h * 0.2, 3); }
    wearSmall(p, 2); p.spatter(25, 0, 0, p.w, p.h, 0.01, 0.8);
  }, { wear: 0.65, hide: ['-y'] }),
  lens: () => spec({ ...FRAME, color: '#0e1412', rough: 0.08, metal: 0.3, paint: false }, (p) => { if (p.axis === '-z') { p.panel(0.01, 0.01, p.w - 0.02, p.h - 0.02, { r: 0.01, wd: 0.004 }); p.spatter(10, 0, 0, p.w, p.h, 0.008, 0.8); } }),
  neck: () => spec(FRAME, (p) => wearSmall(p)),
  ball: (k: string) => pin('to' + k),
  limb: (k: string) => spec(FRAME, (p) => { if (p.axis === 'wrap') { p.weld(p.front, 0.03, p.front, p.h - 0.03, 0.008); wearSmall(p, 1.5); } }, { map: 'wrap', share: 'toLimb' + k }),
  clampArm: () => spec(ENAMEL, (p) => { if (p.axis === '-z') { p.area(-1, p.h * 0.1, p.w + 2, 0.04, { color: BLUE }); p.text('CLAMP', p.w / 2, p.h * 0.5, 0.04, INK, { align: 'center' }); } wearSmall(p, 3); foundry(p); }, { wear: 0.75 }),
  jaw: () => spec(FIN.steel, (p) => { p.scratches(14, 0, 0, p.w, p.h, 0.04); p.heat(0, p.h * 0.5, p.w, p.h * 0.5, 0, 0.4); }, { share: 'toJaw', dirt: 0.8 }),
  tank: (s: number) => {
    // s < 0: oxygen (black body, white shoulder); s > 0: acetylene (maroon). The names stencilled down the side
    const oxy = s < 0;
    return spec(paintFin(oxy ? '#1d2022' : '#5b1e1c', { wear: 0.5, dirt: 0.6, rust: 0.4 }), (p) => {
      if (p.axis !== 'wrap') { if (p.axis === '+y') { p.area(-1, -1, p.w + 2, p.h + 2, { color: oxy ? '#e6e6e0' : '#5b1e1c' }); p.bolt(p.w / 2, p.h / 2, 0.02); } return; }
      if (oxy) p.area(-1, 0, p.w + 2, p.h * 0.14, { color: '#e6e6e0' });
      for (const k of [0, 0.5]) { const x = p.front + Math.PI * 0.12 + k * p.w * 0.9; p.text(oxy ? 'OXYGEN' : 'ACETYLENE', x % p.w, p.h * 0.52, 0.07, oxy ? '#e6e6e0' : '#e8c64a', { align: 'center', rot: Math.PI / 2, spacing: 0.006 }); }
      p.tag(p.front - 0.04, p.h * 0.22, 0.08, 0.05, oxy ? 'O2-200BAR' : 'C2H2-15BAR');
      p.area(-1, p.h * 0.28, p.w + 2, 0.008, { hgt: 0.6 }); p.area(-1, p.h * 0.85, p.w + 2, 0.008, { hgt: 0.6 });
      wearSmall(p, 2); p.heat(0, 0, p.w, p.h, 0.05, 0.15);
    }, { map: 'wrap' });
  },
  strap: () => spec(FIN.zinc, (p) => { if (p.side) p.bolts(0.03, p.h / 2, p.w - 0.03, p.h / 2, 2, 0.008); }, { share: 'toStrap' }),
  regulator: () => spec({ ...FIN.steel, color: '#b08a3a', rough: 0.3 }, (p) => { if (p.axis === 'wrap') p.gauge(p.front, p.h * 0.5, Math.min(p.h * 0.4, 0.03), 0.4); }, { map: 'wrap' }),
  torchUpper: () => spec(ENAMEL, (p) => { if (p.side) { p.area(-1, p.h * 0.1, p.w + 2, 0.04, { color: BLUE }); p.heat(0, p.h * 0.5, p.w, p.h * 0.5, 0, 0.3); } wearSmall(p, 2); foundry(p); }),
  torchBody: () => spec(ENAMEL, (p) => {
    // the torch head: heat climbs it from the lance, a burnt-off label, spatter everywhere
    p.heat(0, 0, p.w, p.h, 0.25, 0.25);
    if (p.axis === '+x' || p.axis === '-x') { const fx = p.axis === '+x' ? p.w : 0; p.heat(Math.min(fx, p.w - 0.12), 0, 0.12, p.h, 0.7, 0.7); p.text('3 200 °C', p.w / 2, p.h * 0.5, 0.035, INK, { align: 'center' }); }
    if (p.axis === '-z') p.soot(p.w / 2, p.h / 2, p.w, p.h, 0.9);
    p.spatter(30, 0, 0, p.w, p.h, 0.012, 0.8); wearSmall(p, 2);
  }, { wear: 0.8 }),
  lance: () => spec(FIN.steel, (p) => { if (p.axis === 'wrap') { p.heat(0, 0, p.w, p.h, 0.95, 0.3); p.soot(p.w / 2, 0, p.w, p.h * 0.3, 0.6); } }),
  valve: () => spec({ ...FIN.steel, color: '#b08a3a', rough: 0.3 }, (p) => { if (p.axis === 'wrap') p.area(-1, p.h * 0.4, p.w + 2, p.h * 0.2, { color: '#c0281e', surf: surf(0.5, 0, true) }); }, { map: 'wrap' }),
  hose: (gas: 'oxy' | 'fuel', len: number, r: number) => spec({ ...FIN.rubber, color: gas === 'oxy' ? '#25303d' : '#6a1e1a' }, (p) => {
    // twin welding hose: blue-black for oxygen, red for fuel, ribbed, ferrules at both ends, a spatter burn or two
    for (let x = 0; x < p.w; x += 0.012) p.area(x, 0, 0.004, p.h, { hgt: 0.6 });
    for (const x of [0, p.w - 0.05]) p.area(x, 0, 0.05, p.h, { color: '#b08a3a', surf: surf(0.35, 1, false), hgt: 0.62 });
    p.text(gas === 'oxy' ? 'OXYGEN · 20 BAR' : 'FUEL GAS · 1.5 BAR', p.w * 0.4, p.h * 0.5, 0.02, gas === 'oxy' ? '#8fa6c0' : '#e8c64a', { align: 'center' });
    p.spatter(6, 0, 0, p.w, p.h, 0.008, 1);
  }, { map: 'native', native: [len, 2 * Math.PI * r], share: 'toHose' + gas }),
};

// ================================================================== SLAG HAULER: SH-3 crucible carrier
export const HA = {
  track: () => spec(FIN.rubber, (p) => {
    // rubber track with steel cleats: the cleats in the relief, packed with sand and slag
    if (p.side && p.axis !== '+x' && p.axis !== '-x') return;
    for (let x = 0; x < p.w; x += 0.09) p.area(x, 0, 0.045, p.h, { hgt: 0.7 });
    foundry(p, 2);
  }, { share: 'haTrack', dirt: 1 }),
  pad: () => spec(FIN.steel, (p) => { p.scratches(6, 0, 0, p.w, p.h, 0.05); p.area(0, p.h * 0.5, p.w, p.h * 0.5, { color: SAND }); }, { share: 'haPad', dirt: 1, detail: 0.6 }),
  skirt: (s: number) => spec(ENAMEL, (p) => {
    if (!outerOf(p, s)) return wearSmall(p, 1);
    // the long side: the blue band, the unit's number, the hazard keep-clear, the maker; slag up from the tracks
    p.area(-1, p.h * 0.18, p.w + 2, p.h * 0.14, { color: BLUE });
    p.text('SH-3', fromFront(p, s, 0.55), p.h * 0.62, 0.16, BLUE, { align: 'center', spacing: 0.02 });
    stationMark(p, fromFront(p, s, 1.05), p.h * 0.6, 0.15, BLUE);
    p.text('AEGIS-9 HEAVY WORKS · SLAG HAULER', fromFront(p, s, 1.85), p.h * 0.55, 0.045, INK, { align: 'center' });
    p.text('MOLTEN METAL · KEEP CLEAR 10 m', fromFront(p, s, 1.85), p.h * 0.72, 0.035, INK, { align: 'center' });
    p.warn(fromFront(p, s, 2.45), p.h * 0.62, 0.12, 'hot');
    p.bolts(0.05, p.h * 0.9, p.w - 0.05, p.h * 0.9, 16, 0.01);
    wearSmall(p, 2.2); foundry(p, 2.2);
  }, { hide: [s > 0 ? '-x' : '+x'], detail: 1.3 }),
  fender: (s: number) => spec(ENAMEL, (p) => {
    if (p.axis === '+y') { p.hazard(0, 0, p.w, 0.16); p.text('NO STEP', p.w / 2, p.h * 0.5, 0.06, INK, { align: 'center', rot: Math.PI / 2 }); p.text(s < 0 ? 'L' : 'R', p.w / 2, p.h * 0.85, 0.12, BLUE, { align: 'center' }); }
    wearSmall(p, 1.8); p.spatter(Math.round(p.w * p.h * 80), 0, 0, p.w, p.h, 0.014, 0.8);
  }, { hide: ['-y'] }),
  wheel: (r: number) => spec(FRAME, (p) => {
    if (p.axis === 'wrap') { foundry(p, 3); p.scratches(20, 0, 0, p.w, p.h, 0.05); return; }
    p.bolts(p.w / 2 - r * 0.6, p.h / 2, p.w / 2 + r * 0.6, p.h / 2, 2, 0.012); p.bolts(p.w / 2, p.h / 2 - r * 0.6, p.w / 2, p.h / 2 + r * 0.6, 2, 0.012);
    p.spatter(12, 0, 0, p.w, p.h, 0.012, 0.6);
  }, { map: 'wrap', share: 'haWheel' + r }),
  wheelHub: (r: number) => spec({ ...FRAME, color: '#bf8f1e' }, (p) => { if (p.axis !== 'wrap') { p.bolt(p.w / 2, p.h / 2, r * 0.12); p.oil(p.w / 2, p.h / 2, 0.012, 0.7); } }, { map: 'wrap', share: 'haHub' + r }),
  spoke: (r: number) => spec(FRAME, (p) => wearSmall(p, 1, 0.02), { share: 'haSpoke' + r, detail: 0.6 }),
  lowerHull: () => spec(FRAME, (p) => { if (p.side) { p.bolts(0.08, 0.05, p.w - 0.08, 0.05, Math.round(p.w / 0.18), 0.012); for (let i = 0; i < 8; i++) p.oil(p.r(0, p.w), 0.08, 0.012, 0.7); } foundry(p, 2); }, { hide: ['+y', '-y'], dirt: 1 }),
  hull: () => spec(ENAMEL, (p) => {
    if (p.axis === '-z') {
      // the glacis (robot's right at the image's left): hazard bars where the crucible spills, the unit, the warning
      p.hazard(0, p.h - 0.14, p.w, 0.14, 0.09);
      p.text('SH-3', p.w / 2, p.h * 0.32, 0.14, BLUE, { align: 'center', spacing: 0.02 });
      p.text('CAUTION · MOLTEN LOAD', p.w / 2, p.h * 0.55, 0.05, INK, { align: 'center' });
      for (let i = 0; i < 6; i++) p.scorch(p.r(0.1, p.w - 0.1), p.r(0, p.h * 0.6), p.r(0.04, 0.1));
      p.spatter(120, 0, 0, p.w, p.h, 0.02, 0.6);
    } else if (p.axis === '+y') {
      // the deck: walkway lines, lifting eyes, a plate, a lot of spilled slag (front at the image's top)
      p.area(p.w * 0.5 - 0.05, -1, 0.1, p.h + 2, { color: BLUE });
      p.text('NO STEP', p.w * 0.25, p.h * 0.4, 0.09, INK, { align: 'center' }); p.text('NO STEP', p.w * 0.75, p.h * 0.4, 0.09, INK, { align: 'center' });
      p.plate(p.w * 0.6, p.h * 0.62, 0.42, 0.18, ['MODEL SH-3  S/N 0031', 'PAYLOAD 1.4 t MOLTEN', 'AEGIS-9 DECK 6 FOUNDRY'], 'HEAVY WORKS');
      p.panel(0.12, p.h * 0.6, 0.5, 0.36, { r: 0.03, bolts: true }); p.text('BATTERY ACCESS', 0.37, p.h * 0.6 + 0.18, 0.035, INK, { align: 'center' });
      p.spatter(160, 0, 0, p.w, p.h * 0.45, 0.022, 0.5); for (let i = 0; i < 4; i++) p.scorch(p.r(0.1, p.w - 0.1), p.r(0, p.h * 0.35), p.r(0.05, 0.12));
    } else if (p.axis === '+z') {
      p.text('SH-3', p.w * 0.3, p.h * 0.45, 0.1, BLUE, { align: 'center' }); p.warn(p.w * 0.7, p.h * 0.45, 0.12, 'hot');
    } else if (p.side) { p.area(-1, p.h * 0.1, p.w + 2, 0.05, { color: BLUE }); p.rivets(0.05, p.h * 0.85, p.w - 0.05, p.h * 0.85, 14, 0.008); }
    wearSmall(p, 1.8); foundry(p, 1.2);
  }, { detail: 1.2 }),
  rubStrip: () => spec(FIN.rubber, (p) => { p.scratches(10, 0, 0, p.w, p.h, 0.06); }, { share: 'haRub' }),
  rail: (k: string) => spec(paintFin('#e0a81c', { wear: 0.7 }), (p) => { if (p.axis === 'wrap') wearSmall(p, 4, 0.03); }, { share: 'haRail' + k }),
  pack: () => spec(FRAME, (p) => {
    if (p.axis === '+x' || p.axis === '-x') { p.grille(0.06, 0.06, p.w - 0.12, p.h * 0.5, 6); p.warn(0.12, p.h * 0.8, 0.09, 'volt'); p.text('480 V', 0.3, p.h * 0.8, 0.05, '#e8b21e'); }
    else if (p.axis === '+z') { p.band(0.02, 0.07, '#e0a81c'); p.text('HOT SURFACE', p.w / 2, 0.045, 0.035, INK, { align: 'center' }); p.heat(0, 0.1, p.w, p.h - 0.1, 0.3, 0.05); }
    else if (p.axis === '+y') p.soot(p.w / 2, p.h * 0.7, p.w * 0.5, p.h * 0.4, 0.4);
    wearSmall(p);
  }),
  radiator: () => spec(FIN.steel, (p) => { p.heat(0, 0, p.w, p.h, 0.2, 0.4); p.soot(p.w / 2, p.h / 2, p.w, p.h, 0.3); }, { dirt: 0.85 }),
  stack: () => spec(FIN.steel, (p) => { if (p.axis === 'wrap') { p.heat(0, 0, p.w, p.h, 0.95, 0.3); p.soot(p.w / 2, 0, p.w, p.h * 0.35, 0.9); } }, { map: 'wrap', share: 'haStack' }),
  stackCap: () => spec(FIN.steel, (p) => { p.heat(0, 0, p.w, p.h, 0.9, 0.9); p.soot(p.w / 2, p.h / 2, p.w, p.h, 1); }, { map: 'wrap', share: 'haStackCap' }),
  yoke: (s: number) => spec(FRAME, (p) => {
    if (p.side) { p.weld(0.03, p.h * 0.1, 0.03, p.h * 0.9, 0.01); p.text('SWL 1.4 t', p.w / 2, p.h * 0.75, 0.05, '#c9cdd1', { align: 'center' }); p.heat(0, 0, p.w, p.h, 0.45, 0.05); if (outerOf(p, s)) p.scorch(p.w * 0.6, p.h * 0.3, 0.08); }
    wearSmall(p, 1.4); p.spatter(30, 0, 0, p.w, p.h, 0.016, 0.6);
  }, { share: 'haYoke' + s }),
  bearing: () => spec(FIN.steel, (p) => { if (p.axis === 'wrap') p.heat(0, 0, p.w, p.h, 0.4, 0.4); else { p.bolts(p.w * 0.25, p.h / 2, p.w * 0.75, p.h / 2, 2, 0.014); p.text('GREASE DAILY', p.w / 2, p.h * 0.78, 0.022, INK, { align: 'center' }); } }, { map: 'wrap', share: 'haBearing' }),
  ram: () => spec(LIVERY_BLUE, (p) => { if (p.axis === 'wrap') { p.text('TIP RAM · 210 BAR', p.front, p.h * 0.5, 0.04, WHITE, { align: 'center', rot: Math.PI / 2 }); p.oil(p.front, p.h * 0.95, 0.012); } p.spatter(10, 0, 0, p.w, p.h, 0.012, 0.6); }, { share: 'haRam' }),
  ramRod: () => spec(FIN.chrome, (p) => { if (p.axis === 'wrap') { p.brushed(0, 0, p.w, p.h, true, 30); p.spatter(4, 0, 0, p.w, p.h, 0.008); } }, { share: 'haRamRod' }),
  mast: () => spec(FRAME, (p) => { if (p.axis === 'wrap') p.hazard(-0.02, p.h * 0.85, p.w + 0.04, p.h * 0.1, 0.03); }),
  head: () => spec(ENAMEL, (p) => { if (p.axis === '-z') p.area(-1, p.h * 0.2, p.w + 2, 0.02, { color: BLUE }); else if (p.side) p.text('SH-3', p.w / 2, p.h * 0.55, 0.05, BLUE, { align: 'center' }); wearSmall(p, 1.5); }),
  crucible: () => spec({ ...FIN.steel, color: '#6a645d', rough: 0.62, metal: 0.85, grain: 0.03, rust: 0.55, dirt: 0.7 }, (p) => {
    // the refractory-lined shell: the steel jacket tempered by every melt, a ring of slag at the rim, a pour streak
    if (p.axis === 'wrap') {
      p.heat(0, 0, p.w, p.h, 0.85, 0.35);
      p.spatter(80, 0, 0, p.w, p.h * 0.35, 0.025, 0.4);
      p.area(p.front - 0.1, 0, 0.2, p.h * 0.6, { color: '#4a3a2c', surf: surf(0.5, 0.6, false), hgt: 0.62 }); // the pour streak under the lip
      for (let i = 0; i < 3; i++) p.weld(-1, p.h * (0.45 + i * 0.15), p.w + 1, p.h * (0.45 + i * 0.15), 0.012);
    } else p.soot(p.w / 2, p.h / 2, p.w, p.h, 0.8);
  }, { map: 'wrap', detail: 1.2 }),
  pourLip: () => spec(FIN.steel, (p) => { p.heat(0, 0, p.w, p.h, 0.9, 0.7); p.spatter(14, 0, 0, p.w, p.h, 0.015, 0.5); }),
  trunnion: () => spec(FIN.steel, (p) => { if (p.axis === 'wrap') p.heat(0, 0, p.w, p.h, 0.5, 0.5); else p.oil(p.w / 2, p.h / 2, 0.02, 0.8); }, { map: 'wrap', share: 'haTrunnion' }),
};
