// THE FARM MACHINES' SKINS: art for the Eel and the Pollinators (render/robots-hydro.ts places the pieces). Hydroponics'
// own hardware: worn sage and olive enamel, ochre working ends, black rubber, steel scuffed bright where it rubs.
// Station and maker marks only. Faces are drawn in metres, y down from the top.
import * as THREE from 'three';
import { FIN, paintFin, spec, wearSmall } from './robots-skin';
import { INK, WHITE } from './skin/marks';

const Z = new THREE.Vector3(0, 0, 1);
export const SAGE = paintFin('#8d9468', { rough: 0.46, wear: 0.62, dirt: 0.7, rust: 0.34 });
const OLIVE = paintFin('#565e42', { rough: 0.52, wear: 0.6, dirt: 0.72, rust: 0.38 });
export const OCHRE = paintFin('#c67f26', { rough: 0.45, wear: 0.72, dirt: 0.55, rust: 0.3 });
const PALE = '#dfe0c6';

export const EE = {
  /** one armour scale: width along the robot, height round it. `flip`: on its left, where the nose is to the left */
  scale: (i: number, k: number, flip: boolean, drive: boolean) => spec(drive ? SAGE : OLIVE, (p) => {
    const w = p.w, h = p.h, cy = h / 2, X = (t: number) => (flip ? 1 - t : t) * w; // t: 0 at the back, 1 at the nose
    // a pressed edge all round, and the trailing lip scoured bright by the scale behind it
    p.seam(X(0.86), 0, X(0.86), h, 0.006); p.seam(X(0.17), 0, X(0.17), h, 0.005);
    p.scuff(X(0.05), cy, 0.02, h * 0.45, 0.85); p.scuff(X(0.95), cy, 0.014, h * 0.45, 0.7);
    for (const s of [0.12, 0.88]) for (const t of [0.24, 0.79]) { p.bolt(X(t), h * s, 0.0088); p.oil(X(t), h * s, 0.005, 0.5); }
    if (drive) {
      p.panel(w * 0.27, h * 0.25, w * 0.46, h * 0.5, { r: 0.014, wd: 0.005 });
      if (k === 1) p.grille(w * 0.31, h * 0.31, w * 0.38, h * 0.38, 7);
      else {
        p.text(`M-${String(i).padStart(2, '0')}`, w / 2, h * 0.5, 0.082, INK, { align: 'center', spacing: 0.002 });
        p.text(k ? 'TRACTION · 24 V' : 'AEGIS-9 IRRIGATION', w / 2, h * 0.63, 0.0165, INK, { align: 'center' });
      }
      p.area(X(0.13) - 0.009, 0, 0.018, h, { color: '#c67f26' });
    } else {
      // an ochre stripe down each side ties the links into one animal
      if (k === 0) { p.area(0, cy - 0.034, w, 0.068, { color: '#c67f26' }); for (const s of [-1, 1]) p.rivets(w * 0.22, cy + s * 0.058, w * 0.8, cy + s * 0.058, 6, 0.005); }
      else {
        p.area(0, h * 0.05, w, 0.03, { color: '#c67f26' });
        p.plate(w * 0.27, h * 0.24, 0.17, 0.062, k === 1 ? ['EEL IR-4', 'DRAIN DOWN', 'BEFORE SERVICE'] : ['EEL IR-4', `SN 7-${1040 + i * 17}`, '18 BAR MAX']);
        p.warn(X(0.72), h * 0.44, 0.06, i % 4 ? 'volt' : 'crush'); p.text(`${i}`, X(0.37), h * 0.62, 0.075, PALE, { align: 'center' });
      }
    }
    // algae and lime where it lies in the wet: a green-grey tide on the lower plates
    if (k) p.spatter(30, 0, h * 0.5, w, h * 0.5, 0.016, 1);
    p.scratches(34, 0, 0, w, h, 0.1, 0, 0.4); // along the body: pipe walls
    p.scuff(w * p.r(0.35, 0.65), h * p.r(0.7, 0.9), 0.08, 0.022, 0.7);
    wearSmall(p, 0.9, 0.05);
  }, { detail: 1.15 }),
  core: () => spec(FIN.frame, (p) => {
    if (p.axis !== 'wrap') return;
    for (let i = 0; i < 9; i++) p.seam((p.w * i) / 9, 0, (p.w * i) / 9, p.h, 0.006);
    p.heat(0, p.h * 0.3, p.w, p.h * 0.4, 0.3, 0.3); wearSmall(p, 1, 0.04);
  }, { map: 'wrap', axis: Z, share: 'eelCore' }),
  ring: (key: string) => spec(FIN.steel, (p) => { if (p.axis === 'wrap') { p.brushed(0, 0, p.w, p.h, true, 40); for (let i = 0; i < 10; i++) p.bolt((p.w * (i + 0.5)) / 10, p.h / 2, 0.008); } else p.oil(p.w / 2, p.h * 0.8, 0.02, 0.6); }, { map: 'wrap', axis: Z, share: key }),
  collar: (key: string) => spec(OCHRE, (p) => { p.hazard(-0.05, p.h * 0.08, p.w + 0.1, p.h * 0.84, 0.045); wearSmall(p, 2.4, 0.03); }, { share: key, wear: 0.9 }),
  bellows: () => spec(FIN.rubber, (p) => { if (p.axis === 'wrap') for (let i = 0; i < 22; i++) p.scuff(p.r(0, p.w), p.r(0, p.h), 0.04, 0.008, 0.3); }, { map: 'wrap', axis: Z, share: 'eelBellows' }),
  hose: (key: string) => spec(FIN.rubber, (p) => p.braid(0.012), { map: 'wrap', axis: Z, share: key }),
  clamp: () => spec(FIN.zinc, undefined, { share: 'eelClamp' }),
  arm: () => spec(FIN.steel, (p) => { p.scratches(12, 0, 0, p.w, p.h, 0.05); p.oil(p.w * 0.5, p.h * 0.2, 0.012, 0.8); }, { share: 'eelArm' }),
  armCover: () => spec(OCHRE, (p) => { if (p.w > 0.12) p.text('KEEP CLEAR', p.w / 2, p.h * 0.6, 0.016, INK, { align: 'center' }); wearSmall(p, 2, 0.03); }, { share: 'eelArmCover' }),
  tire: () => spec(FIN.rubber, (p) => { if (p.axis === 'wrap') for (let i = 0; i < 18; i++) { p.seam((p.w * i) / 18, 0, (p.w * (i + 0.5)) / 18, p.h, 0.007); } }, { map: 'wrap', share: 'eelTire', dirt: 0.8 }),
  hub: () => spec(OCHRE, (p) => { if (p.axis !== 'wrap') { p.bolts(p.w * 0.3, p.h * 0.5, p.w * 0.7, p.h * 0.5, 2, 0.007); p.oil(p.w / 2, p.h / 2, 0.01, 0.8); } }, { map: 'wrap', share: 'eelHub' }),
  fin: (i: number) => spec(OCHRE, (p) => { if (p.axis === '+x' || p.axis === '-x') { p.area(0, p.h * 0.75, p.w, p.h * 0.25, { color: '#2c2f26' }); p.rivets(0.02, p.h * 0.86, p.w - 0.02, p.h * 0.86, 5, 0.004); void i; } wearSmall(p, 2.4, 0.04); }, { share: `eelFin${i}` }),
  keel: () => spec(FIN.steel, (p) => { p.brushed(0, 0, p.w, p.h, false, 40); p.scuff(p.w / 2, p.h / 2, p.w / 2, p.h / 2, 0.7); }, { share: 'eelKeel' }),
  // ---- the head
  skull: () => spec(OCHRE, (p) => {
    if (p.axis !== 'wrap') return wearSmall(p, 1, 0.04);
    const R = p.w / (Math.PI * 2 + 0.6), top = p.front + Math.PI * R; // the crown is where the strip closes
    for (const c of [top, top - Math.PI * 2 * R]) {
      p.panel(c - 0.1, p.h * 0.25, 0.2, p.h * 0.5, { r: 0.02, wd: 0.005, bolts: true });
      p.text('EEL', c, p.h * 0.5, 0.09, INK, { align: 'center', spacing: 0.01 }); p.text('PIPE INSPECTION  ·  IR-4', c, p.h * 0.62, 0.018, INK, { align: 'center' });
    }
    for (const s of [-1, 1]) {
      const x = p.front - (s * Math.PI * R) / 2;
      p.warn(x, p.h * 0.36, 0.07, 'crush'); p.text('CUTTER HEAD', x, p.h * 0.56, 0.024, INK, { align: 'center' }); p.text('NO HANDS', x, p.h * 0.65, 0.024, INK, { align: 'center' });
    }
    p.hazard(-0.05, p.h * 0.84, p.w + 0.1, p.h * 0.13, 0.04);
    p.seam(-0.1, p.h * 0.8, p.w + 0.1, p.h * 0.8, 0.006); p.seam(-0.1, p.h * 0.17, p.w + 0.1, p.h * 0.17, 0.006);
    p.scratches(60, 0, 0, p.w, p.h, 0.12, Math.PI / 2, 0.7); wearSmall(p, 1.6, 0.05);
  }, { map: 'wrap', axis: Z, detail: 1.5 }),
  /** a jaw petal, outside and in: enamel, then a steel cutting face burned blue */
  petal: (k: number) => spec(OCHRE, (p) => {
    const c = p.w / 2;
    // the nose is at the strip's top
    p.area(c - 0.5, 0, 1, p.h * 0.2, { color: '#8f9396', surf: 'rgb(90,235,0)' });
    p.heat(c - 0.5, 0, 1, p.h * 0.34, 0.75, 0);
    p.seam(c - 0.5, p.h * 0.21, c + 0.5, p.h * 0.21, 0.006);
    p.area(c - 0.012, p.h * 0.25, 0.024, p.h * 0.62, { color: '#2c2f26' });
    p.text(`${k + 1}`, c + 0.07, p.h * 0.72, 0.08, INK, { align: 'center' });
    p.bolts(c - 0.13, p.h * 0.93, c + 0.13, p.h * 0.93, 5, 0.009);
    p.scratches(50, c - 0.3, 0, 0.6, p.h, 0.14, Math.PI / 2, 0.35); p.soot(c, 0, 0.2, 0.09, 0.5); wearSmall(p, 2, 0.06);
  }, { detail: 1.5 }),
  gum: () => spec(FIN.frame, (p) => { const c = p.w / 2; p.heat(c - 0.5, 0, 1, p.h * 0.6, 0.6, 0); p.soot(c, p.h * 0.3, 0.3, p.h * 0.4, 0.6); for (let i = 0; i < 5; i++) p.seam(c - 0.5, p.h * (0.2 + i * 0.15), c + 0.5, p.h * (0.2 + i * 0.15), 0.006); }, { share: 'eelGum' }),
  tooth: () => spec({ ...FIN.steel, color: '#c9ccca', rough: 0.24 }, undefined, { share: 'eelTooth' }),
  maw: () => spec(FIN.frame, (p) => { if (p.axis === '-z') { p.grille(p.w * 0.1, p.h * 0.1, p.w * 0.8, p.h * 0.8, 9); p.soot(p.w / 2, p.h / 2, p.w / 2, p.h / 2, 0.5); } }, {}),
  barrel: () => spec(FIN.chrome, (p) => { if (p.axis === 'wrap') p.heat(0, 0, p.w, p.h, 0.5, 0.1); }, { map: 'wrap', axis: Z }),
  cutter: () => spec(FIN.steel, (p) => { p.heat(0, 0, p.w, p.h, 0.65, 0.4); p.brushed(0, 0, p.w, p.h, true, 30); }, { map: 'wrap', axis: Z }),
  pod: (s: number) => spec(FIN.frame, (p) => { if (p.side && p.w > 0.12) p.text(s > 0 ? 'SONAR' : 'LIDAR', p.w / 2, p.h * 0.6, 0.026, WHITE, { align: 'center' }); wearSmall(p, 1.4, 0.03); }),
  jawMotor: () => spec(FIN.zinc, (p) => wearSmall(p, 1), { share: 'eelJawMotor' }),
  tail: () => spec(SAGE, (p) => { if (p.axis === 'wrap') { p.hazard(-0.05, p.h * 0.1, p.w + 0.1, p.h * 0.16, 0.04); p.text('TETHER', p.front, p.h * 0.45, 0.04, INK, { align: 'center' }); } p.scratches(24, 0, 0, p.w, p.h, 0.1, Math.PI / 2, 0.5); wearSmall(p, 1.4, 0.05); }, { map: 'wrap', axis: Z }),
};

const BEE = paintFin('#cf8a22', { rough: 0.34, wear: 0.4, dirt: 0.3, rust: 0.08 }), BLACK = paintFin('#1d1f1b', { rough: 0.3, wear: 0.4, dirt: 0.3, rust: 0.05 });
export const PO = {
  thorax: () => spec(SAGE, (p) => { if (p.axis === 'wrap') { p.seam(-0.1, p.h * 0.45, p.w + 0.1, p.h * 0.45, 0.002); p.text('P-7', p.front + p.w * 0.22, p.h * 0.5, 0.022, INK, { align: 'center' }); p.text('P-7', p.front - p.w * 0.22, p.h * 0.5, 0.022, INK, { align: 'center' }); } }, { map: 'wrap', axis: Z, dirt: 0.3 }),
  /** the hopper: ochre with black bands, like the thing it replaced */
  abdomen: () => spec(BEE, (p) => { if (p.axis === 'wrap') for (const y of [0.08, 0.36, 0.64]) p.area(-0.1, p.h * y, p.w + 0.2, p.h * 0.15, { color: '#1a1b17' }); }, { map: 'wrap', axis: Z }),
  head: () => spec(BLACK, undefined, { map: 'wrap', axis: Z }),
  brush: () => spec({ ...FIN.rubber, color: '#b98a3c', rough: 0.9 }, undefined, { share: 'polBrush' }),
  arm: () => spec(FIN.carbon),
  duct: () => spec(BLACK, undefined, { map: 'wrap', share: 'polDuct' }),
  motor: () => spec(FIN.steel, undefined, { share: 'polMotor' }),
  probe: () => spec(FIN.chrome),
  leg: () => spec(FIN.carbon),
};
