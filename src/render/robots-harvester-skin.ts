// THE HARVESTER'S SKIN: art for each piece of render/robots-harvester.ts, in the farm machines' livery
// (robots-hydro-skin.ts): sage enamel, ochre where it can hurt you, black rubber, steel rubbed bright where it holds on.
// Years of handling, sap and cold. Station and maker marks only. Faces are drawn in metres, y down from the top.
import * as THREE from 'three';
import { FIN, paintFin, spec, wearSmall } from './robots-skin';
import type { FacePaint } from './skin';
import { INK } from './skin/marks';

const SAGE = paintFin('#8b9568', { rough: 0.5, wear: 0.98, dirt: 0.85, rust: 0.62 });
const SAGE_DARK = paintFin('#76815a', { rough: 0.53, wear: 1, dirt: 0.88, rust: 0.64 });
const OCHRE = paintFin('#c97419', { rough: 0.48, wear: 1, dirt: 0.7, rust: 0.55 });
const TRAY = paintFin('#d9d8cd', { rough: 0.62, wear: 0.24, dirt: 0.95, rust: 0 });
const CAST = paintFin('#4a4d49', { rough: 0.55, metal: 0.3, wear: 0.85, dirt: 0.8, rust: 0.6, grain: 0.009 });
const PALE = '#dcdcc4';
const X = new THREE.Vector3(1, 0, 0);

/** sap and leaf juice dried where crops brushed past: thin olive-brown runs under a splash */
function sap(p: FacePaint, n: number) {
  const c = p.layer('col');
  for (let i = 0; i < n; i++) {
    const x = p.r(0, p.w), y = p.r(0, p.h * 0.6), L = p.r(0.04, 0.16);
    const g = c.createLinearGradient(0, y, 0, y + L); g.addColorStop(0, 'rgba(52,56,22,0.5)'); g.addColorStop(1, 'rgba(52,56,22,0)');
    c.fillStyle = g; c.fillRect(x, y, p.r(0.004, 0.011), L);
  }
}
const steelPin = (key: string, axis?: THREE.Vector3) => spec(FIN.steel, (p) => { if (p.axis === 'wrap') p.brushed(0, 0, p.w, p.h, true, 20); }, { map: 'wrap', axis, share: key });
const drumFace = (p: FacePaint, r: number, n: number, bolt: number) => { const c = p.w / 2; for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2; p.bolt(c + Math.cos(a) * r, c + Math.sin(a) * r, bolt); } };

export const HV = {
  frame: () => spec(CAST, (p) => { p.soot(p.w / 2, p.h * 0.3, p.w * 0.4, p.h * 0.3, 0.3); wearSmall(p, 0.6); }, { detail: 0.6 }),
  /** the front cowl. Its doors and the hub hide the middle: what shows is the brow and the rim */
  face: () => spec(SAGE, (p) => {
    if (p.axis === '-z') {
      p.text('KEEP CLEAR OF ARMS', p.w / 2, p.h * 0.075, 0.03, INK, { align: 'center', spacing: 0.003 });
      p.rivets(p.w * 0.38, p.h * 0.145, p.w * 0.62, p.h * 0.145, 7, 0.006);
    } else if (p.axis === '+y') { p.seam(0, p.h * 0.5, p.w, p.h * 0.5, 0.005); p.rivets(p.w * 0.06, p.h * 0.75, p.w * 0.94, p.h * 0.75, 14, 0.007); p.grille(p.w * 0.4, p.h * 0.18, p.w * 0.2, p.h * 0.24, 4); }
    sap(p, 9); p.scratches(24, 0, 0, p.w, p.h, 0.09); wearSmall(p, 1);
  }, { hide: ['+z'] }),
  door: (s: 1 | -1) => spec(SAGE, (p) => {
    if (p.axis !== '-z') return wearSmall(p, 0.6);
    // seen from the front: the machine's right door is on the left. Numbers stand toward the hub
    const w = p.w, h = p.h, X0 = (t: number) => (s > 0 ? 1 - t : t) * w;
    p.panel(w * 0.05, h * 0.07, w * 0.9, h * 0.86, { r: 0.03, wd: 0.005 });
    p.text(s > 0 ? 'H-7' : '03', X0(0.27), h * 0.33, 0.105, PALE, { align: 'center', spacing: 0.004 });
    p.grille(X0(0.74) - 0.05, h * 0.2, 0.1, 0.085, 5);
    if (s > 0) p.plate(X0(0.36) - 0.075, h * 0.62, 0.15, 0.062, ['CROP HANDLER H-7', 'SWL 60 kg', 'HEAVY WORKS']); else { p.warn(X0(0.24), h * 0.68, 0.07, 'crush'); p.text('CUTTERS SWING', X0(0.53), h * 0.655, 0.023, INK, { align: 'center' }); p.text('OUT BOTH SIDES', X0(0.53), h * 0.72, 0.023, INK, { align: 'center' }); }
    for (const [x, y] of [[0.08, 0.13], [0.92, 0.13], [0.08, 0.87], [0.92, 0.87]] as const) { p.bolt(w * x, h * y, 0.008); p.oil(w * x, h * y, 0.006, 0.5); }
    sap(p, 7); p.dent(w * p.r(0.3, 0.7), h * 0.8, 0.03); p.scratches(26, 0, 0, w, h, 0.1); wearSmall(p, 1.6);
  }, { detail: 1.35, hide: ['+z'] }),
  tail: () => spec(SAGE_DARK, (p) => {
    if (p.axis === '+z') {
      for (const s of [0.2, 0.8]) p.grille(p.w * s - 0.13, p.h * 0.36, 0.26, 0.13, 6);
      p.panel(p.w * 0.36, p.h * 0.2, p.w * 0.28, p.h * 0.62, { r: 0.02, wd: 0.005, bolts: true });
      p.text('H-7', p.w / 2, p.h * 0.42, 0.11, PALE, { align: 'center', spacing: 0.004 }); p.warn(p.w / 2 - 0.09, p.h * 0.68, 0.055, 'volt'); p.text('48 V  ISOLATE FIRST', p.w / 2 + 0.03, p.h * 0.69, 0.018, INK, { align: 'center' });
    } else if (p.axis === '+y') p.rivets(p.w * 0.06, p.h * 0.3, p.w * 0.94, p.h * 0.3, 14, 0.007);
    sap(p, 8); p.scratches(24, 0, 0, p.w, p.h, 0.09); wearSmall(p, 1);
  }, { hide: ['-z'] }),
  hatch: (s: 1 | -1) => spec(SAGE_DARK, (p) => {
    if (p.axis === (s > 0 ? '+x' : '-x')) { p.panel(p.w * 0.06, p.h * 0.08, p.w * 0.88, p.h * 0.84, { r: 0.02, wd: 0.005, bolts: true }); p.text(s > 0 ? 'BATTERY' : 'HYDRAULIC', p.w / 2, p.h * 0.24, 0.034, INK, { align: 'center' }); if (s < 0) p.gauge(p.w * 0.72, p.h * 0.74, 0.032, 0.05); else p.warn(p.w * 0.72, p.h * 0.74, 0.06, 'volt'); sap(p, 3); }
    wearSmall(p, 1.6);
  }),
  latch: () => spec(FIN.zinc, (p) => { p.scuff(p.w / 2, p.h / 2, p.w / 2, p.h / 3, 0.5); }, { share: 'hvLatch' }),
  zinc: (key: string) => spec(FIN.zinc, undefined, { share: key }),
  rail: (key: string, axis?: THREE.Vector3) => spec(FIN.steel, (p) => { p.scuff(p.w / 2, p.h / 2, p.w / 2, p.h * 0.3, 0.4); }, { map: 'wrap', axis, share: key }),
  bar: (key: string) => spec(FIN.steel, (p) => { p.scuff(p.w * 0.5, p.h / 2, p.w * 0.3, p.h, 0.4); }, { share: key }),
  skid: () => spec(CAST, (p) => {
    if (p.axis === '-z' || p.axis === '+z') p.grille(p.w * 0.24, p.h * 0.3, p.w * 0.52, p.h * 0.42, 22, true);
    if (p.axis === '-y') { p.panel(p.w * 0.2, p.h * 0.12, p.w * 0.6, p.h * 0.76, { r: 0.02, bolts: true }); p.text('DRAIN', p.w / 2, p.h * 0.5, 0.05, PALE, { align: 'center' }); }
    p.scratches(40, 0, 0, p.w, p.h, 0.14, Math.PI / 2, 0.5); wearSmall(p, 1.4);
  }),
  runner: () => spec(FIN.steel, (p) => { p.brushed(0, 0, p.w, p.h, false, 30); p.scratches(18, 0, 0, p.w, p.h, 0.12, Math.PI / 2, 0.2); }, { share: 'hvRunner' }),
  rib: () => spec(CAST, undefined, { share: 'hvRib' }),
  pump: () => spec(CAST, (p) => { if (p.axis === 'wrap') { for (const y of [0.2, 0.5, 0.8]) p.seam(0, p.h * y, p.w, p.h * y, 0.006); p.oil(p.front, p.h * 0.5, 0.03, 0.7); } }, { map: 'wrap', axis: X }),
  hubRing: () => spec(OCHRE, (p) => {
    if (p.axis !== '+y') { if (p.axis === 'wrap') wearSmall(p, 2); return; }
    const c = p.w / 2; p.scratches(60, 0, 0, p.w, p.h, 0.06); p.oil(c, c + 0.245, 0.008, 0.8); p.oil(c - 0.17, c + 0.17, 0.007, 0.6); wearSmall(p, 3, 0.04);
  }, { map: 'wrap', axis: new THREE.Vector3(0, 0, -1), detail: 1.4 }),
  bowl: () => spec(CAST, (p) => { p.soot(p.w / 2, p.h / 2, p.w / 2, p.h / 2, 0.55); p.heat(0, 0, p.w, p.h, 0.25, 0.25); }, { map: 'wrap', axis: new THREE.Vector3(0, 0, -1) }),
  vane: () => spec(CAST, (p) => wearSmall(p, 3, 0.03), { share: 'hvVane' }),
  barrel: () => spec(CAST, (p) => { if (p.axis === 'wrap') p.rivets(0, p.h * 0.35, p.w, p.h * 0.35, 16, 0.005); }, { map: 'wrap', axis: new THREE.Vector3(0, 0, -1) }),
  bezel: () => spec(FIN.steel, (p) => p.brushed(0, 0, p.w, p.h, true, 20), { map: 'wrap', axis: new THREE.Vector3(0, 0, -1), detail: 1.4 }),
  guard: (s: 1 | -1, f: 1 | -1) => spec(OCHRE, (p) => {
    if (p.side && (p.axis === '+x' || p.axis === '-x') && p.w > 0.2 && (p.axis === '+x') === (s > 0)) p.grille(p.w * 0.2, p.h * 0.3, p.w * 0.6, p.h * 0.34, 5);
    if (p.axis === (f < 0 ? '-z' : '+z')) { p.warn(p.w * 0.5, p.h * 0.56, 0.06, 'crush'); p.rivets(p.w * 0.14, p.h * 0.9, p.w * 0.86, p.h * 0.9, 4, 0.006); }
    p.scratches(26, 0, 0, p.w, p.h, 0.07); p.scuff(p.w * 0.6, p.h * 0.3, 0.05, 0.02, 0.5); wearSmall(p, 2.6);
  }),
  housing: () => spec(CAST, (p) => { if (p.axis === 'wrap') { p.bolts(0, p.h * 0.5, p.w, p.h * 0.5, 14, 0.011); p.oil(p.front, p.h * 0.7, 0.03, 0.8); } else drumFace(p, p.w * 0.4, 8, 0.012); wearSmall(p, 1.4); }, { map: 'wrap', axis: X, share: 'hvHousing' }),
  cap: () => spec(FIN.steel, (p) => { if (p.axis !== 'wrap') drumFace(p, p.w * 0.36, 6, 0.01); }, { map: 'wrap', axis: X, share: 'hvCap' }),
  cap2: () => spec(FIN.steel, (p) => { if (p.axis !== 'wrap') { p.bolt(p.w / 2, p.h / 2, 0.02); p.oil(p.w / 2, p.h * 0.8, 0.01, 0.8); } }, { map: 'wrap', axis: X, share: 'hvCap2' }),
  saddle: () => spec(CAST, (p) => wearSmall(p, 1), { share: 'hvSaddle' }),
  trayFloor: () => spec(TRAY, (p) => { if (p.axis === '+y') { for (let i = 0; i < 4; i++) for (let j = 0; j < 5; j++) p.area(p.w * (0.14 + i * 0.24) - 0.012, p.h * (0.1 + j * 0.2) - 0.012, 0.024, 0.024, { color: '#2a2b22', hgt: 0.2 }); p.spatter(40, 0, 0, p.w, p.h, 0.014, 1); } }, { share: 'hvTrayFloor' }),
  traySide: () => spec(TRAY, (p) => { p.scuff(p.w * 0.4, p.h * 0.6, 0.08, 0.02, 0.4); sap(p, 4); if (p.w > 0.2) p.text('NURSERY 2', p.w / 2, p.h * 0.45, 0.028, '#5a6048', { align: 'center' }); }, { share: 'hvTraySide' }),
  trayEnd: () => spec(TRAY, (p) => { sap(p, 4); p.scratches(10, 0, 0, p.w, p.h, 0.05); }, { share: 'hvTrayEnd' }),
  trayLip: (key: string) => spec(TRAY, undefined, { share: key }),

  // ---- the arms
  ball: () => spec(FIN.steel, (p) => { p.brushed(0, 0, p.w, p.h, true, 40); p.oil(p.front, p.h * 0.5, 0.04, 0.8); }, { map: 'wrap', share: 'hvBall' }),
  ball2: () => spec(FIN.steel, (p) => { p.oil(p.front, p.h * 0.5, 0.03, 0.8); }, { map: 'wrap', share: 'hvBall2' }),
  cheek: () => spec(CAST, (p) => { if (p.w > 0.1 && p.h > 0.2) { p.bolts(p.w * 0.22, p.h * 0.14, p.w * 0.78, p.h * 0.14, 3, 0.011); p.oil(p.w / 2, p.h * 0.7, 0.009, 0.7); } wearSmall(p, 2); }, { share: 'hvCheek' }),
  link: () => spec(OCHRE, (p) => { if (p.h > 0.2) { p.bolt(p.w * 0.5, p.h * 0.14, 0.014); p.bolt(p.w * 0.5, p.h * 0.86, 0.014); } wearSmall(p, 3, 0.04); }, { share: 'hvLink' }),
  beam: (o: 1 | -1, n: number) => spec(SAGE, (p) => {
    if (p.h < 0.4 || p.w < 0.1) return wearSmall(p, 1);
    p.rivets(p.w * 0.12, p.h * 0.12, p.w * 0.16, p.h * 0.86, 12, 0.0055); p.rivets(p.w * 0.88, p.h * 0.12, p.w * 0.84, p.h * 0.86, 12, 0.0055);
    if (o > 0) { p.text(`${n + 1}`, p.w / 2, p.h * 0.93, 0.08, PALE, { align: 'center' }); p.area(0, p.h * 0.085, p.w, 0.03, { color: '#c4741c' }); } else p.arrow(p.w / 2, p.h * 0.97, 0.06, -Math.PI / 2, INK, 0.012);
    p.oil(p.w / 2, p.h * 0.03, 0.03, 0.9); sap(p, 4); p.scratches(30, 0, 0, p.w, p.h, 0.1, Math.PI / 2, 0.6); wearSmall(p, 2);
  }, { share: `hvBeam${o}${n}` }),
  flange: () => spec(SAGE_DARK, (p) => { if (p.h > 0.4 && p.w > 0.08) { p.scuff(p.w / 2, p.h * 0.5, p.w * 0.4, p.h * 0.3, 0.4); p.rivets(p.w * 0.12, 0.03, p.w * 0.12, p.h - 0.03, 9, 0.005); p.rivets(p.w * 0.88, 0.03, p.w * 0.88, p.h - 0.03, 9, 0.005); } wearSmall(p, 2); }, { share: 'hvFlange' }),
  web: () => spec(CAST, undefined, { share: 'hvWeb', detail: 0.6 }),
  ram: () => spec(CAST, (p) => { if (p.axis === 'wrap') { for (const y of [0.06, 0.94]) p.area(0, p.h * y - 0.012, p.w, 0.024, { color: '#8f9396', surf: 'rgb(90,230,0)', hgt: 0.62 }); p.text('210 BAR', p.front, p.h * 0.5, 0.022, PALE, { align: 'center', rot: Math.PI / 2 }); p.oil(p.front, p.h * 0.08, 0.02, 1); } }, { map: 'wrap', share: 'hvRam' }),
  rodS: (key: string) => spec(FIN.chrome, (p) => { if (p.axis !== 'wrap') return; p.brushed(0, 0, p.w, p.h, true, 40); for (let i = 0; i < 5; i++) p.oil(p.r(0, p.w), p.r(p.h * 0.1, p.h * 0.9), 0.008, 0.5); p.scratches(14, 0, 0, p.w, p.h, 0.16, Math.PI / 2, 0.1); }, { map: 'wrap', share: key }),
  pin: () => steelPin('hvPin', X), pin2: (key: string) => steelPin(key),
  hose: (key: string, s: number) => spec(FIN.rubber, (p) => p.braid(0.012), { share: `${key}${s}` }),
  drum: () => spec(CAST, (p) => { if (p.axis === 'wrap') p.oil(p.front, p.h / 2, 0.05, 0.8); }, { map: 'wrap', axis: X, share: 'hvDrum' }),
  drumRib: () => spec(CAST, (p) => wearSmall(p, 2, 0.03), { map: 'wrap', axis: X, share: 'hvDrumRib' }),
  fork: () => spec(CAST, (p) => { if (p.w > 0.1 && p.h > 0.2) { p.weld(p.w * 0.2, p.h * 0.06, p.w * 0.8, p.h * 0.06, 0.01); p.oil(p.w / 2, p.h * 0.6, 0.01, 0.7); } wearSmall(p, 2); }, { share: 'hvFork' }),
  elbowCap: () => spec({ ...FIN.steel, color: '#7d8284', rough: 0.56 }, (p) => { if (p.axis !== 'wrap') { p.brushed(0, 0, p.w, p.h, true, 40); p.scuff(p.w / 2, p.h / 2, 0.05, 0.05, 0.3); } }, { map: 'wrap', axis: X, share: 'hvElbowCap' }),
  foreBox: (o: 1 | -1, n: number) => spec(SAGE_DARK, (p) => {
    if (p.h > 0.3 && p.w > 0.1) { if (o > 0) p.text(`H-7 ${'ABCD'[n]}`, p.w / 2, p.h * 0.08, 0.04, PALE, { align: 'center' }); p.rivets(p.w * 0.14, 0.03, p.w * 0.12, p.h - 0.03, 7, 0.005); p.rivets(p.w * 0.86, 0.03, p.w * 0.88, p.h - 0.03, 7, 0.005); sap(p, 3); }
    p.scratches(18, 0, 0, p.w, p.h, 0.08, Math.PI / 2, 0.6); wearSmall(p, 2);
  }, { share: `hvFore${o}${n}` }),
  foreFlange: () => spec(SAGE_DARK, (p) => { if (p.h > 0.3 && p.w > 0.1) p.scuff(p.w / 2, p.h * 0.6, 0.05, 0.1, 0.5); wearSmall(p, 2.4); }, { share: 'hvForeFlange' }),
  sleeve: () => spec(CAST, (p) => {
    if (p.axis !== 'wrap') return;
    p.bolts(0, p.h * 0.88, p.w, p.h * 0.88, 14, 0.008); p.bolts(0, p.h * 0.12, p.w, p.h * 0.12, 12, 0.0065);
    p.area(0, p.h * 0.36, p.w, 0.026, { color: '#c4741c' }); p.text('EXTEND 0.9 m', p.front, p.h * 0.52, 0.026, PALE, { align: 'center' }); p.oil(p.front, p.h * 0.05, 0.04, 0.9); wearSmall(p, 2);
  }, { map: 'wrap', share: 'hvSleeve' }),
  seal: () => spec(FIN.rubber, undefined, { map: 'wrap', share: 'hvSeal' }),
  cuff: () => spec(CAST, (p) => { if (p.axis === 'wrap') p.bolts(0, p.h * 0.45, p.w, p.h * 0.45, 10, 0.007); }, { map: 'wrap', share: 'hvCuff' }),
  wristBlock: () => spec(OCHRE, (p) => { if (p.side) p.bolts(p.w * 0.14, p.h * 0.5, p.w * 0.86, p.h * 0.5, 4, 0.008); p.scratches(16, 0, 0, p.w, p.h, 0.05); wearSmall(p, 3, 0.03); }, { share: 'hvWristBlock' }),
  palm: () => spec(CAST, (p) => { p.scratches(16, 0, 0, p.w, p.h, 0.05); wearSmall(p, 3, 0.03); }, { share: 'hvPalm' }),
  pad: (key: string) => spec(FIN.rubber, (p) => { for (let i = 0; i < 6; i++) p.seam(0, p.h * (i + 0.5) / 6, p.w, p.h * (i + 0.5) / 6, 0.003); }, { share: key }),
  finger: (o: number) => spec({ ...FIN.steel, color: '#767b7f', rough: 0.4 }, (p) => { p.brushed(0, 0, p.w, p.h, false, 24); p.scuff(p.w / 2, p.h * 0.2, p.w / 2, 0.03, 0.4); p.oil(p.w * 0.5, p.h * 0.92, 0.012, 0.9); }, { share: `hvFinger${o}`, detail: 1.3 }),
  blade: (s: number) => spec({ ...FIN.steel, color: '#b9bebf', rough: 0.28 }, (p) => {
    if (p.axis !== '-z' && p.axis !== '+z') return;
    // ground along the hollow edge, dull and sappy on the back
    p.brushed(0, 0, p.w, p.h, true, 60); p.scratches(40, 0, 0, p.w, p.h, 0.05, 0, 0.6); p.area(0, p.h * 0.86, p.w, p.h * 0.14, { color: '#c4741c', surf: 'rgb(120,20,255)' }); sap(p, 5); p.scuff(p.w * 0.5, p.h * 0.7, 0.04, 0.05, 0.5);
  }, { share: `hvBlade${s}`, detail: 1.5 }),
  bladeRoot: () => spec(OCHRE, (p) => { if (p.h > 0.1) { p.bolts(p.w / 2, p.h * 0.14, p.w / 2, p.h * 0.86, 2, 0.009); } p.scratches(10, 0, 0, p.w, p.h, 0.04); wearSmall(p, 3, 0.03); }, { share: 'hvBladeRoot' }),
};
