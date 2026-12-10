// G. ARC FURNACE HALL (the boss arena) and F. FURNACE CONTROL. An oval hall 64 x 56 m under a dome springing at 16 m to
// a 34 m crown; two ring catwalks (+7 all round bar the charging bay, +14 on the north and east), the electric arc furnace
// at the centre with its electrode masts and transformer vault, four coolant mains round the walls, a slag pit, ladle
// rails in from the charging bay. Everything is frozen until you light the furnace (the '~f' materials thaw with it).
// The east part of the dome is built by the script (it tears away in the strike): the shell leaves that hole.
// F is a wedge outside the north-east wall at +14, looking into the hall through a glass wall.
import * as THREE from 'three';
import { at, cbox, cyl, rod, lathe, torus, sphere } from '../../render/models';
import { LIGHT } from '../../render/lighting';
import * as F from '../../game/furniture';
import { Prop } from '../../game/furniture';
import { insidePoly, type LevelBuilder, type V3 } from '../../game/level';
import { HALL, hallPt, hallInYaw, inHall, FURNACE as FU, CONTROL, CHARGING as CB, MAINS, BREACH, BREAKERS, QUENCH } from './layout';
import { door, snd, slab, rect, starQuad } from './kit';
import { catwalk, stair, main, railing, rails, ladle, transformer, mcc, ibeam, bar, valve, gasCage, drum, pump } from './props';
import { ELECTRODES } from './furnace';

const rad = (d: number) => (d * Math.PI) / 180;
/** the dome: springs at HALL.spring off the ellipse and rises to the crown (outside the ellipse it holds the springing height) */
export const dome = (x: number, z: number) => { const e = ((x - HALL.cx) / HALL.a) ** 2 + ((z - HALL.cz) / HALL.b) ** 2; return HALL.spring + (HALL.crown - HALL.spring) * Math.sqrt(Math.max(0, 1 - e)); };
/** the D corridor, H vestibule and charging apron: straight notches off the ellipse so their doors sit square */
const NOTCH = {
  d: { x0: -94.8, x1: -91.2, z: -104.6 },
  h: { x0: -58, x1: -54, z: QUENCH.door[1] },
  c: { x0: CB.x0, x1: CB.x1, z: CB.z0 },
};
/** angle (deg) where the ellipse crosses x on the north (n) or south half */
const thetaAtX = (x: number, north: boolean) => { const c = THREE.MathUtils.clamp((x - HALL.cx) / HALL.a, -1, 1), t = (Math.acos(c) * 180) / Math.PI; return north ? t : 360 - t; };

/** the hall's outline: the ellipse in 5 degree steps, with the control-room chord and the three notches spliced in */
export function hallPoly(): [number, number][] {
  const out: [number, number][] = [], seg: { a: number; b: number; pts: [number, number][] }[] = [];
  // splices, as [from angle, to angle, the points between]
  const hA = thetaAtX(NOTCH.h.x1, true), hB = thetaAtX(NOTCH.h.x0, true);
  seg.push({ a: CONTROL.deg0, b: CONTROL.deg1, pts: [] });
  seg.push({ a: hA, b: hB, pts: [[NOTCH.h.x1, NOTCH.h.z], [NOTCH.h.x0, NOTCH.h.z]] });
  const dA = thetaAtX(NOTCH.d.x0, false), dB = thetaAtX(NOTCH.d.x1, false);
  seg.push({ a: dA, b: dB, pts: [[NOTCH.d.x0, NOTCH.d.z], [NOTCH.d.x1, NOTCH.d.z]] });
  const cA = thetaAtX(NOTCH.c.x0, false), cB = thetaAtX(NOTCH.c.x1, false);
  seg.push({ a: cA, b: cB, pts: [[NOTCH.c.x0, NOTCH.c.z], [NOTCH.c.x1, NOTCH.c.z]] });
  for (let d = 0; d < 360; d += 5) {
    const s = seg.find((q) => d > q.a && d < q.b);
    if (s) continue;
    out.push(hallPt(d));
    for (const q of seg) if (d < q.a && d + 5 > q.a) { out.push(hallPt(q.a), ...q.pts, hallPt(q.b)); }
  }
  return out;
}
/** the control room's window chord on the hall wall: its two ends, midpoint, outward normal */
export function controlChord() {
  const [x0, z0] = hallPt(CONTROL.deg0), [x1, z1] = hallPt(CONTROL.deg1), mx = (x0 + x1) / 2, mz = (z0 + z1) / 2;
  const L = Math.hypot(mx - HALL.cx, mz - HALL.cz), n: [number, number] = [(mx - HALL.cx) / L, (mz - HALL.cz) / L];
  return { a: [x0, z0] as [number, number], b: [x1, z1] as [number, number], m: [mx, mz] as [number, number], n, len: Math.hypot(x1 - x0, z1 - z0) };
}
/** the ring catwalks' path between two angles at a given inset (decreasing angle is fine) */
const ring = (d0: number, d1: number, inset: number, step = 4): [number, number][] => { const n = Math.max(1, Math.round(Math.abs(d1 - d0) / step)), o: [number, number][] = []; for (let i = 0; i <= n; i++) o.push(hallPt(d0 + ((d1 - d0) * i) / n, inset)); return o; };
/** the slag pit north of the furnace */
export const PIT = { x0: -71, x1: -57, z0: -153, z1: -146, depth: 1.1 };

/** the 1 m dome cells left out over the breach (centres, filled as the shell is built): the script builds the hull
 *  pieces that blow out from them */
export const BREACH_CELLS: [number, number][] = [];
export function buildHall(b: LevelBuilder) {
  BREACH_CELLS.length = 0;
  const D = b.data, poly = hallPoly(), ch = controlChord();
  /** dome cells past the control-room chord would poke into F */
  const beyondChord = (x: number, z: number) => { const dx = x - ch.m[0], dz = z - ch.m[1], along = Math.abs(dx * -ch.n[1] + dz * ch.n[0]); return dx * ch.n[0] + dz * ch.n[1] > 0.25 && along < ch.len / 2 + 1; };
  // ---------------- F. FURNACE CONTROL (pushed first: its box sits inside the hall's)
  D.zones.push({ id: 'F', sees: ['G'], name: 'FURNACE CONTROL', min: [-50, 13, -164], max: [-32, 20, -148], reverb: 'ward', fog: 0x10161e, fogDensity: 0.02, checkpoint: [ch.m[0] + ch.n[0] * 2, CONTROL.y, ch.m[1] + ch.n[1] * 2], yaw: Math.atan2(ch.n[0], ch.n[1]), exposure: 1.3, sky: 0xb4c8e0, ground: 0x1c2028, amb: 0.6 });
  buildControl(b);
  // ---------------- G. ARC FURNACE HALL
  D.zones.push({ id: 'G', sees: ['F', 'D@dDG', 'H@dGH'], name: 'ARC FURNACE HALL', min: [-96.6, -2, -161], max: [-31.4, 35, -89], reverb: 'vault', fog: 0x0e1520, fogDensity: 0.014, checkpoint: [-90.5, 0, -121], yaw: -0.6, exposure: 1.3, sky: 0x9ab8d8, ground: 0x161a22, amb: 0.5 });
  const ceil = (x: number, z: number) => {
    if (inHall(x, z, -1.4)) return dome(x, z);
    if (x > NOTCH.c.x0 - 1 && x < NOTCH.c.x1 + 1 && z > -118) return 12;
    return 5.2;
  };
  b.shell(poly, 0, {
    wall: 'brick', floor: 'concreteScorch', ceil: 'hullDark~f', ceilAt: ceil, res: 1, concave: true, noFloor: true, wainscot: 'castIron2', stains: 0, wallTop: 21, conduit: false,
    ceilSkip: (x, z) => { if (insidePoly(BREACH.poly, x, z)) { BREACH_CELLS.push([x, z]); return true; } return beyondChord(x, z); },
    open: [
      { at: [(NOTCH.d.x0 + NOTCH.d.x1) / 2, NOTCH.d.z], w: 3, h: 3.5 },
      { at: [(NOTCH.h.x0 + NOTCH.h.x1) / 2, NOTCH.h.z], w: 3.4, h: 3.8 },
      { at: [CB.x, CB.z0], w: 10.4, h: CB.h },
      { at: ch.m, w: ch.len - 1.2, h: 4, y0: CONTROL.y },
    ],
  });
  // floor: scorched concrete with the slag pit cut out, a checker-plate apron round the furnace, painted lanes
  const pitR = rect(PIT.x0 - 3.2, PIT.z0, PIT.x1, PIT.z1);
  slab(b, poly, 0, 'concreteScorch', { holes: [pitR] });
  const apron: [number, number][] = []; for (let d = 0; d < 360; d += 10) apron.push([FU.x + 10 * Math.cos(rad(d)), FU.z - 10 * Math.sin(rad(d))]);
  const inner: [number, number][] = []; for (let d = 0; d < 360; d += 10) inner.push([FU.x + 6.4 * Math.cos(rad(d)), FU.z - 6.4 * Math.sin(rad(d))]);
  { const sh = new THREE.Shape(); apron.forEach(([x, z], i) => (i ? sh.lineTo(x, -z) : sh.moveTo(x, -z))); const hole = new THREE.Path(); inner.forEach(([x, z], i) => (i ? hole.lineTo(x, -z) : hole.moveTo(x, -z))); sh.holes.push(hole); const g = new THREE.ShapeGeometry(sh, 4); g.rotateX(-Math.PI / 2); g.translate(0, 0.012, 0); b.geo('checker~f', g); }
  for (let d = 0; d < 360; d += 10) { const t = rad(d); b.geo('paintYellow', at(cbox(0.12, 0.01, 1.8, 0.002), FU.x + 10.05 * Math.cos(t), 0.02, FU.z - 10.05 * Math.sin(t), 0, t + Math.PI / 2)); }
  for (const z of [-118.8, -145.4]) b.box([-88, 0, z - 0.06], [-40, 0.015, z + 0.06], 'paintYellow', false);
  for (let k = 0; k < 26; k++) { const t = rad(k * 37 + 11), r = 11 + (k % 5) * 3.2; const x = FU.x + r * Math.cos(t), z = FU.z - r * 0.85 * Math.sin(t); if (inHall(x, z, 2)) b.decal(k % 3 ? 'decalScuff' : 'decalOil', [x, 0, z], 'y', 2 + (k % 4), 1.6 + (k % 3), k); }

  // ---------------- the dome: radial ribs and a compression ring at the crown, pilasters round the walls
  for (let k = 0; k < 16; k++) {
    const t = rad(k * 22.5); let prev: V3 | null = null;
    for (let s = 0.08; s <= 0.995; s += 0.035) {
      const x = HALL.cx + HALL.a * s * Math.cos(t), z = HALL.cz - HALL.b * s * Math.sin(t), p: V3 = [x, dome(x, z) - 0.35, z];
      if (prev && !insidePoly(BREACH.poly, (x + prev[0]) / 2, (z + prev[2]) / 2) && !insidePoly(BREACH.poly, x, z)) b.geo('hullDark~f', bar(prev, p, 0.5, 0.7, 0.03));
      prev = p;
    }
  }
  { const r0 = 0.08; let prev: V3 | null = null; for (let d = 0; d <= 360; d += 15) { const x = HALL.cx + HALL.a * r0 * Math.cos(rad(d)), z = HALL.cz - HALL.b * r0 * Math.sin(rad(d)), p: V3 = [x, dome(x, z) - 0.5, z]; if (prev) b.geo('castIron3~f', bar(prev, p, 0.8, 1.0, 0.04)); prev = p; } }
  b.geo('castIron3~f', at(cyl(2.2, 0.4, 24), HALL.cx, HALL.crown - 0.6, HALL.cz));
  for (let d = 2.5; d < 360; d += 15) {
    const [x, z] = hallPt(d, 0.3), yaw = hallInYaw(d);
    if (!inHall(x, z, -0.2)) continue;
    const skip = (d > CONTROL.deg0 - 2 && d < CONTROL.deg1 + 2) || (d > thetaAtX(NOTCH.c.x0, false) - 3 && d < thetaAtX(NOTCH.c.x1, false) + 3) || (d > thetaAtX(NOTCH.d.x0, false) - 3 && d < thetaAtX(NOTCH.d.x1, false) + 3) || (d > thetaAtX(NOTCH.h.x1, true) - 3 && d < thetaAtX(NOTCH.h.x0, true) + 3);
    if (skip) continue;
    b.geo('hullDark~f', at(cbox(0.8, HALL.spring, 0.5, 0.03), x, HALL.spring / 2, z, 0, yaw));
    b.geo('castIron3~f', at(cbox(1.1, 0.5, 0.8, 0.03), x, 0.25, z, 0, yaw)); b.geo('castIron3~f', at(cbox(1.2, 0.6, 1.3, 0.03), x, HALL.spring - 0.3, z, 0, yaw));
  }
  // the springing: a heavy ring beam round the top of the wall
  for (let i = 0; i < poly.length; i++) { const p = poly[i]!, q = poly[(i + 1) % poly.length]!; if (inHall((p[0] + q[0]) / 2, (p[1] + q[1]) / 2, -0.2) && Math.hypot(q[0] - p[0], q[1] - p[1]) < 8) b.geo('castIron3~f', ibeam([p[0], HALL.spring - 0.2, p[1]], [q[0], HALL.spring - 0.2, q[1]], 0.9, 0.5)); }
  // stars beyond the east dome: unseen until the roof goes (a box of sky round the breach, well outside it)
  starQuad(b, [-80, 70, -175], [20, 70, -175], [20, 70, -85], [-80, 70, -85]);
  starQuad(b, [20, 10, -175], [20, 70, -175], [20, 70, -85], [20, 10, -85]);
  starQuad(b, [-80, 10, -175], [20, 10, -175], [20, 70, -175], [-80, 70, -175]);
  starQuad(b, [-80, 10, -85], [20, 10, -85], [20, 70, -85], [-80, 70, -85]);

  buildFurnace(b);

  // ---------------- the transformer vault (north-west): two transformers behind a mesh screen, busbars up to the masts
  {
    const x0 = -92, x1 = -85, z0 = -145, z1 = -130;
    b.box([x0, 0, z0 - 0.4], [x1, 4.6, z0], 'concrete'); b.box([x0, 0, z1], [x1, 4.6, z1 + 0.4], 'concrete');
    b.box([x0 - 0.4, 4.6, z0 - 0.4], [x1 + 0.2, 5.0, z1 + 0.4], 'castIron3~f');
    b.box([x1 - 0.1, 0, z0], [x1, 0.4, z1], 'castIron2');
    for (let z = z0 + 0.6; z < z1; z += 1.2) b.geo('steel~f', rod([x1 - 0.05, 0.4, z], [x1 - 0.05, 4.6, z], 0.03, 6));
    for (let y = 1; y < 4.6; y += 1.1) b.geo('steel~f', rod([x1 - 0.05, y, z0], [x1 - 0.05, y, z1], 0.025, 6));
    b.physics.addStaticBox(new THREE.Vector3(x1 - 0.05, 2.3, (z0 + z1) / 2), new THREE.Vector3(0.06, 2.3, (z1 - z0) / 2));
    transformer({ f: '~f' }).place(b, -88.6, 0, -141, Math.PI / 2); transformer({ f: '~f' }).place(b, -88.6, 0, -134, Math.PI / 2);
    F.sign(b, x1 + 0.05, 2.6, -137.5, Math.PI / 2, 'highVolt', 1.2);
    // busbars: up out of the vault roof and across to the mast tops
    for (const [k, [, ez]] of ELECTRODES.entries()) {
      const z = FU.z + ez, y = 18.6 + k * 0.35;
      b.geo('copper~f', bar([-88.6, 5, -137.5 + (k - 1) * 1.4], [-88.6, y, -137.5 + (k - 1) * 1.4], 0.22, 0.12));
      b.geo('copper~f', bar([-88.6, y, -137.5 + (k - 1) * 1.4], [FU.mastX - 0.6, y, z], 0.22, 0.12));
      for (let x = -86; x < FU.mastX - 1; x += 3) b.geo('tileWhite', at(cyl(0.12, 0.35, 10), x, y - 0.3, -137.5 + (k - 1) * 1.4 + ((z - (-137.5 + (k - 1) * 1.4)) * (x + 88.6)) / (FU.mastX - 0.6 + 88.6)));
    }
    snd(b, 'transformer', [-88.6, 3, -137.5]);
  }

  // ---------------- ladle rails in from the charging bay, the transfer car parked under the furnace spout
  rails(b, [CB.x, CB.z1 - 1], [CB.x, -124.5], 0, 2.4);
  rails(b, [-86, -124.5], [CB.x + 1.2, -124.5], 0, 2.4);
  {
    const car = new Prop();
    car.add('castIron~f', at(cbox(4.2, 0.7, 3.2, 0.05), 0, 0.75, 0));
    for (const x of [-1.6, 1.6]) for (const s of [-1, 1]) car.add('steel~f', at(cyl(0.38, 0.2, 16), x, 0.4, s * 1.2, Math.PI / 2));
    car.add('hazard', at(cbox(4.25, 0.16, 0.02, 0.005), 0, 0.85, 1.61), at(cbox(4.25, 0.16, 0.02, 0.005), 0, 0.85, -1.61));
    car.solid([0, 0.55, 0], [2.1, 0.55, 1.6]);
    car.place(b, -64, 0, -124.5, 0);
    ladle({ fill: 'cold', bail: true }).tint('~f').place(b, -64, 1.1, -124.5, Math.PI / 2);
  }
  // ---------------- the slag pit: a sunken bay of cold slag, railed on three sides, a ramp out on the fourth
  {
    const { x0, x1, z0, z1, depth } = PIT;
    b.box([x0, -depth - 0.4, z0], [x1, -depth, z1], 'slag2~f');
    for (let k = 0; k < 9; k++) b.geo('slag2~f', at(cbox(1.2 + (k % 3) * 0.6, 0.3 + (k % 2) * 0.2, 1 + (k % 4) * 0.4, 0.15), x0 + 1.5 + k * 1.4, -depth + 0.1, z0 + 1.2 + (k % 3) * 2.2, 0, k * 0.7, 0.1));
    b.box([x0 - 3.5, -depth - 0.4, z0 - 0.3], [x1 + 0.3, 0, z0], 'castIron2'); b.box([x1, -depth - 0.4, z0], [x1 + 0.3, 0, z1], 'castIron2'); b.box([x0 - 3.5, -depth - 0.4, z1], [x1 + 0.3, 0, z1 + 0.3], 'castIron2');
    b.box([x0 - 3.2, -depth - 0.4, z0], [x0, -depth, z1], 'checker2');
    b.ramp([x0 - 3.2, 0, (z0 + z1) / 2], [x0, -depth, (z0 + z1) / 2], z1 - z0, 'checker2', 0.3, false);
    railing(b, [x0 - 3.2, 0, z0 - 0.15], [x1, 0, z0 - 0.15]); railing(b, [x1 + 0.15, 0, z0], [x1 + 0.15, 0, z1]); railing(b, [x1, 0, z1 + 0.15], [x0 - 3.2, 0, z1 + 0.15]);
  }

  // ---------------- the coolant mains at +3.5 round the walls, with their rupture flanges (the script arms them)
  for (const m of MAINS) {
    const pts: V3[] = ring(m.deg0, m.deg1, 0.9, 6).map(([x, z]) => [x, 3.5, z]);
    main(b, pts, 0.42, { mat: 'cladding~f', flangeMat: 'castIron3~f', brackets: true });
    for (const r of m.ruptures) {
      const [x, z] = hallPt(r, 0.9), yaw = hallInYaw(r);
      const v = new Prop();
      v.add('paintYellow2~f', at(cbox(1.4, 1.2, 1.2, 0.06), 0, 0, 0));
      v.add('hazard', at(cbox(1.42, 0.2, 1.22, 0.01), 0, 0.45, 0), at(cbox(1.42, 0.2, 1.22, 0.01), 0, -0.45, 0));
      v.add('castIron3~f', at(cyl(0.62, 0.16, 24), 0.75, 0, 0, 0, 0, Math.PI / 2), at(cyl(0.62, 0.16, 24), -0.75, 0, 0, 0, 0, Math.PI / 2));
      v.add('steel~f', rod([0, 0.6, 0], [0, 1.2, 0], 0.05, 8), at(torus(0.3, 0.04, 6, 18), 0, 1.25, 0, Math.PI / 2));
      v.place(b, x, 3.5, z, yaw);
      b.geo('steel~f', rod([x, 0, z], [x, 2.9, z], 0.08, 8));
    }
  }

  // ---------------- the ring catwalks: +7 all the way round bar the charging bay, +14 round the north and east
  // Railed both sides ('l' = the wall side, 'r' = the hall side): the hall side opens only where a stair or the
  // Grav-Lift deck comes in, the wall side only at the control-room door and the breakers' service landings
  const near = (d: number, list: number[], half: number) => list.some((c) => Math.abs(((d - c + 540) % 360) - 180) < half);
  const ringRails = (d0: number, d1: number, open: { hall: number[]; wall: number[] }, n: number) => Array.from({ length: n }, (_, i) => {
    const dm = d0 + ((d1 - d0) * (i + 0.5)) / n;
    return (near(dm, open.wall, 2.5) ? '' : 'l') + (near(dm, open.hall, 2.5) ? '' : 'r');
  });
  const STAIRS = [262, 128], DECK = [154, 158], CTRL_DOOR = [57, 61];
  const R1: [number, number][] = ring(328, 652, 1.7); // 328 -> 652 (= 292), counter-clockwise past north and west
  catwalk(b, R1, HALL.ring1, 1.6, { rails: ringRails(328, 652, { hall: [...STAIRS, ...DECK], wall: [170, 174] }, R1.length - 1), deck: 'grate~f', mat: 'hullDark~f' });
  const R2: [number, number][] = ring(-32, 172, 1.7);
  catwalk(b, R2, HALL.ring2, 1.6, { rails: ringRails(-32, 172, { hall: [], wall: [...CTRL_DOOR, 70] }, R2.length - 1), deck: 'grate~f', mat: 'hullDark~f' });
  // the breakers' service landings: grating from the walkway to the wall, so the gap the wall rail leaves is floored
  for (const [d, y] of [[172, HALL.ring1], [70, HALL.ring2]] as const) slab(b, [hallPt(d - 4, 0), hallPt(d + 4, 0), hallPt(d + 4, 1), hallPt(d - 4, 1)], y, 'grate~f', { thick: 0.12 });
  // wall brackets under both rings, and end rails
  for (const [y, d0, d1] of [[HALL.ring1, 330, 650], [HALL.ring2, -30, 170]] as const) for (let d = d0; d <= d1; d += 9) {
    if (d > CONTROL.deg0 - 2 && d < CONTROL.deg1 + 2) continue;
    const [wx, wz] = hallPt(d, 0.2), [ox, oz] = hallPt(d, 2.5);
    b.geo('hullDark~f', bar([wx, y - 2.2, wz], [ox, y - 0.2, oz], 0.14, 0.14)); b.geo('hullDark~f', bar([wx, y - 0.2, wz], [ox, y - 0.2, oz], 0.16, 0.2));
  }
  for (const [y, d] of [[HALL.ring1, 328], [HALL.ring1, 292], [HALL.ring2, -32], [HALL.ring2, 172]] as const) { const [ax, az] = hallPt(d, 0.9), [cx, cz] = hallPt(d, 2.5); railing(b, [ax, y, az], [cx, y, cz]); }
  // stairs up to +7 (south and north-west), radial from the floor
  // (the north-west one stands at 128: at 118 its foot was in the slag pit's guard rail)
  for (const d of STAIRS) {
    const [tx, tz] = hallPt(d, 2.55), [bx, bz] = hallPt(d, 13.2);
    stair(b, [bx, 0, bz], [tx, HALL.ring1, tz], 1.6, { rails: 'lr', mat: 'paintYellow2~f' });
    const n = 4; for (let i = 1; i < n; i++) { const t = i / n; b.column(bx + (tx - bx) * t, bz + (tz - bz) * t, 0, HALL.ring1 * t - 0.4, 0.2, 'hullDark~f'); }
  }
  // the Grav-Lift from a bump-out on +7 (north-west, over the vault) up to +14
  {
    const d = 156, [px, pz] = hallPt(d, 4.6), [lx, lz] = hallPt(d, 1.7);
    const [ax, az] = hallPt(d - 4, 2.5), [bx2, bz2] = hallPt(d + 4, 2.5), [cx, cz] = hallPt(d + 4, 6), [dx, dz] = hallPt(d - 4, 6);
    slab(b, [[ax, az], [bx2, bz2], [cx, cz], [dx, dz]], HALL.ring1, 'grate~f', { thick: 0.12 });
    railing(b, [bx2, HALL.ring1, bz2], [cx, HALL.ring1, cz]); railing(b, [cx, HALL.ring1, cz], [dx, HALL.ring1, dz]); railing(b, [dx, HALL.ring1, dz], [ax, HALL.ring1, az]);
    b.geo('hullDark~f', bar([ax, HALL.ring1 - 0.2, az], [dx, HALL.ring1 - 0.2, dz], 0.2, 0.3)); b.geo('hullDark~f', bar([bx2, HALL.ring1 - 0.2, bz2], [cx, HALL.ring1 - 0.2, cz], 0.2, 0.3));
    b.gravLift([px, HALL.ring1, pz], [lx, HALL.ring2 + 0.1, lz]);
  }

  // ---------------- dressing on the floor: pumps and valves by the mains, gas cages, drums, an MCC run, signage
  for (const d of [137, 200, 248, 352]) { const [x, z] = hallPt(d, 2.2); pump().tint('~f').place(b, x, 0, z, hallInYaw(d)); }
  for (const d of [140, 222, 278, 8]) { const [x, z] = hallPt(d, 0.7); valve(0.4, '~f').place(b, x, 1.5, z, hallInYaw(d)); }
  { const [x, z] = hallPt(110, 2.6); gasCage(5).place(b, x, 0, z, hallInYaw(110)); }
  { const [x, z] = hallPt(232, 3.5); drum('castIron2', true).place(b, x, 0, z, 0.3); drum('paintYellow2', false).place(b, x + 1.4, 0, z - 0.6, 0); }
  { const [x, z] = hallPt(26, 1.2); mcc(4, false).tint('~f').place(b, x, 0, z, hallInYaw(26)); }
  { const [x, z] = hallPt(214, 0.6); F.sign(b, x, 3, z, hallInYaw(214), 'furnaceHall', 2); }
  { const [x, z] = hallPt(100, 0.55); F.sign(b, x, 2.6, z, hallInYaw(100), 'molten', 1.4); }
  { const [x, z] = hallPt(250, 0.55); F.sign(b, x, 2.6, z, hallInYaw(250), 'ladleRoute', 1.4); }
  electrodePulpit(b, FU.mastX - 3.4, FU.z + 2);

  // ---------------- the charging bay behind its doors (dark: the Titan waits in there)
  b.shell([[CB.x0, CB.z0 + 0.6], [CB.x1, CB.z0 + 0.6], [CB.x1, CB.z1], [CB.x0, CB.z1]], 0, { wall: 'concrete', floor: 'concreteScorch2', ceil: 'hullDark', ceilAt: () => 13, ribs: 3, panels: ['castIron2'], open: [{ at: [CB.x, CB.z0 + 0.6], w: 10.4, h: CB.h }], stains: 6 });
  b.box([CB.x0, 0, CB.z0 - 0.2], [CB.x1, 0.05, CB.z0 + 0.6], 'castIron3');
  for (const s of [-1, 1]) b.box([CB.x + s * 5.6 - 0.5, 0, CB.z0 - 0.3], [CB.x + s * 5.6 + 0.5, CB.h + 0.6, CB.z0 + 0.7], 'paintYellow2~f');
  b.box([CB.x - 6.1, CB.h, CB.z0 - 0.3], [CB.x + 6.1, CB.h + 1.2, CB.z0 + 0.7], 'paintYellow2~f');
  b.box([CB.x - 6.1, CB.h + 0.2, CB.z0 - 0.32], [CB.x + 6.1, CB.h + 0.5, CB.z0 - 0.3], 'hazard', false);
  b.bulb(CB.x, 11.5, CB.z1 + 0.5, Math.PI, { color: 0xff3020, intensity: 3, dist: 9, flicker: 'dying' });

  // ---------------- doors: from the repair line (amber, on its side), out to the quench channel (after the Titan)
  door(b, 'dGH', [(NOTCH.h.x0 + NOTCH.h.x1) / 2, 0, NOTCH.h.z - 0.3], 'x', { lockedUntil: 'titan_dead', w: 3.4, h: 3.8 });
  // the corridor from the repair line: lit, signed
  F.sign(b, -91.25, 2.8, -110, -Math.PI / 2, 'furnaceHall', 1.4); F.sign(b, -94.75, 2.8, -113, Math.PI / 2, 'highVolt', 1.0);
  b.wallpack(-91.22, 4.2, -107, -Math.PI / 2, { color: 0xff3a20, intensity: 6, dist: 8, flicker: 'breathe' });
  b.box([-94.8, 0, -118], [-91.2, 0.01, -104.6], 'checker2', false);

  // ---------------- the breakers' cabinets are live (script); a plinth and a hazard box mark each spot on the floor
  for (const k of BREAKERS) b.box([k.pos[0] - 0.9, k.pos[1], k.pos[2] - 0.9], [k.pos[0] + 0.9, k.pos[1] + 0.012, k.pos[2] + 0.9], 'hazard', false);

  // ---------------- lighting (cold): a few mercury high-bays still burning under the dome, emergency packs, the
  // furnace's own amber beacons; the ignition re-lights it all (script)
  for (const [d, r, fl] of [[30, 0.45, 'hum'], [110, 0.5, 'dying'], [190, 0.45, 'hum'], [250, 0.5, 'faulty'], [320, 0.45, 'hum']] as const) {
    const x = HALL.cx + HALL.a * r * Math.cos(rad(d)), z = HALL.cz - HALL.b * r * Math.sin(rad(d));
    b.highbay(x, dome(x, z) - 0.5, z, 6, { color: LIGHT.mercury, intensity: 300, angle: 0.55, beam: 0.12, flicker: fl });
  }
  for (let d = 15; d < 360; d += 30) { const [x, z] = hallPt(d, 0.35); if (inHall(x, z, -0.1)) b.wallpack(x, 5.5, z, hallInYaw(d), { color: 0x9fc4ff, intensity: 7, dist: 11, flicker: d % 90 === 45 ? 'faulty' : 'hum' }); }
  for (const d of [45, 165, 285]) { const x = FU.x + 6.3 * Math.cos(rad(d)), z = FU.z - 6.3 * Math.sin(rad(d)); b.beacon(x, 6.4, z, { color: 0xffa030, intensity: 5, dist: 8 }); }
  for (const [y, d0, d1] of [[HALL.ring1, 340, 640], [HALL.ring2, -20, 160]] as const) for (let d = d0; d < d1; d += 40) { const [x, z] = hallPt(d, 0.3); b.bulb(x, y + 2.4, z, hallInYaw(d), { color: LIGHT.fluoro, intensity: 5, dist: 7, flicker: d % 80 === 0 ? 'dying' : 'hum' }); }
  snd(b, 'fan', [HALL.cx, 28, HALL.cz]); snd(b, 'ice', [-64, 1, -140], [-80, 1, -125], [-48, 1, -128]); snd(b, 'drip', [-75, 6, -118], [-52, 6, -150]); snd(b, 'steam', [-64, 8, -132]);
  snd(b, 'transformer', [FU.mastX, 16, FU.z]);
  D.triggers.push({ id: 'hall', min: [-92, -1, -126], max: [-36, 20, -106], once: true });
  void lathe; void cyl;
}

/** the furnace: rocker cradle, refractory hearth, water-cooled panels, the roof with its delta and electrode ports, the
 *  fume elbow, tapping spout and slag door; the electrode masts beside it (the electrodes themselves are live) */
function buildFurnace(b: LevelBuilder) {
  const { x, z, r, top } = FU;
  // the tilting cradle: two curved rockers on rail beams
  for (const s of [-1, 1]) {
    const pts: [number, number][] = []; for (let i = 0; i <= 12; i++) { const a = -0.9 + (1.8 * i) / 12; pts.push([Math.sin(a) * 7.2, 7.2 - Math.cos(a) * 7.2 + 0.3]); }
    const sh = new THREE.Shape(); sh.moveTo(pts[0]![0], 1.4); pts.forEach(([px, py]) => sh.lineTo(px, py)); sh.lineTo(pts[pts.length - 1]![0], 1.4); sh.closePath();
    const g = new THREE.ExtrudeGeometry(sh, { depth: 0.5, bevelEnabled: false }); g.translate(0, 0, -0.25); g.rotateY(Math.PI / 2); g.translate(x + s * 3.6, 0, z);
    b.geo('castIron~f', g);
    b.geo('castIron2', ibeam([x + s * 3.6, 0.15, z - 7], [x + s * 3.6, 0.15, z + 7], 0.3, 0.5));
  }
  // the shell: hearth (refractory under a steel skin), the water-cooled panel ring, the top ring
  b.solid('heatSteel2~f', lathe([[0, 0.9], [r - 0.6, 0.9], [r - 0.2, 1.4], [r, 2.4], [r, 3.7], [0, 3.7]], 40).translate(x, 0, z), 'hull');
  b.geo('castIron3~f', at(torus(r + 0.05, 0.18, 8, 48), x, 3.75, z, Math.PI / 2));
  b.solid('hullDark~f', lathe([[0, 3.7], [r, 3.7], [r, 6.1], [0, 6.1]], 40).translate(x, 0, z), 'hull');
  for (let i = 0; i < 64; i++) { const t = (i / 64) * Math.PI * 2; b.geo('pipe~f', at(cyl(0.085, 2.3, 6), x + (r + 0.07) * Math.cos(t), 4.9, z + (r + 0.07) * Math.sin(t))); }
  for (const y of [4.1, 5.7]) b.geo('steel~f', at(torus(r + 0.16, 0.07, 6, 48), x, y, z, Math.PI / 2));
  b.geo('castIron3~f', at(torus(r + 0.1, 0.24, 8, 48), x, 6.15, z, Math.PI / 2));
  // the roof: a shallow cone with a refractory delta in the middle and three port collars
  b.solid('heatSteel3~f', lathe([[0, 6.1], [r + 0.15, 6.1], [r - 0.4, 6.6], [2.6, 7.1], [2.6, 7.3], [0, 7.3]], 40).translate(x, 0, z), 'hull');
  b.geo('brick3~f', lathe([[2.55, 7.1], [2.4, 7.5], [0, top]], 24).translate(x, 0, z));
  for (const [ex, ez] of ELECTRODES) { b.geo('castIron3~f', at(cyl(0.62, 0.5, 20), x + ex, 7.45, z + ez)); b.geo('copper2~f', at(torus(0.52, 0.06, 6, 20), x + ex, 7.72, z + ez, Math.PI / 2)); }
  for (let i = 0; i < 16; i++) { const t = (i / 16) * Math.PI * 2; b.geo('pipe~f', rod([x + 2.8 * Math.cos(t), 7.05, z + 2.8 * Math.sin(t)], [x + (r - 0.3) * Math.cos(t), 6.4, z + (r - 0.3) * Math.sin(t)], 0.07, 6)); }
  // the fume stack: from the roof's fourth hole, a dog-leg, then straight up into the dome crown
  { const p0: V3 = [x + 2.2, 7.2, z - 3.2], p1: V3 = [x + 3.5, 12, z - 5], p2: V3 = [x + 3.5, dome(x + 3.5, z - 5) + 0.5, z - 5];
    b.pipe(p0, p1, 0.9, 'heatSteel2~f'); b.pipe(p1, p2, 0.9, 'heatSteel2~f'); b.geo('castIron3~f', at(sphere(0.98, 20, 14), p1[0], p1[1], p1[2]));
    for (let y = 14; y < p2[1] - 1; y += 3.2) b.geo('castIron3~f', at(cyl(1.04, 0.22, 20), p1[0], y, p1[2]));
    for (let y = 16; y < p2[1] - 2; y += 6.4) for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) b.geo('hullDark~f', bar([p1[0] + dx * 0.95, y, p1[2] + dz * 0.95], [p1[0] + dx * 2.6, y + 1.8, p1[2] + dz * 2.6], 0.12, 0.12)); }
  // the tapping spout (south, over the ladle car) and the slag door (north, over the pit)
  b.geo('heatSteel2~f', at(cbox(1.4, 0.8, 2.8, 0.08), x, 2.6, z + r + 1.2, -0.12));
  b.geo('brick3~f', at(cbox(0.9, 0.3, 2.9, 0.05), x, 2.95, z + r + 1.2, -0.12));
  b.geo('castIron3~f', at(cbox(2.4, 2.0, 0.5, 0.06), x, 2.7, z - r - 0.1));
  b.geo('hullDark~f', at(cbox(1.6, 1.2, 0.2, 0.03), x, 2.6, z - r - 0.4));
  b.box([x - 1.2, 0, z - r - 3.2], [x + 1.2, 1.8, z - r - 0.4], 'castIron2~f', true, 0.05);
  // the electrode masts: three columns on the west side, braced together, a service platform round their foot
  for (const [, ez] of ELECTRODES) b.column(FU.mastX, z + ez, 0, 19, 0.9, 'paintYellow2~f');
  for (let y = 4; y < 19; y += 5) for (const [a, c] of [[0, 1], [1, 2]] as const) b.geo('hullDark~f', bar([FU.mastX, y, z + ELECTRODES[a]![1]], [FU.mastX, y + 2, z + ELECTRODES[c]![1]], 0.14, 0.14));
  b.box([FU.mastX - 1.4, 0, z - 3.2], [FU.mastX + 1.4, 0.3, z + 3.2], 'checker2~f', true, 0.03);
  b.geo('castIron3~f', at(cbox(3.2, 0.5, 7, 0.05), FU.mastX, 19.25, z));
  // a hydraulic cylinder at each mast foot
  for (const [, ez] of ELECTRODES) { b.geo('steel~f', at(cyl(0.22, 4, 12), FU.mastX + 0.7, 2.3, z + ez)); b.geo('steel~f', at(cyl(0.12, 3, 10), FU.mastX + 0.7, 5.5, z + ez)); }
}
/** a flange ring on a straight pipe from a to b, at (x, y, z) */
function along(x: number, y: number, z: number, a: V3, c: V3) {
  const d = new THREE.Vector3(c[0] - a[0], c[1] - a[1], c[2] - a[2]).normalize(), g = cyl(1.02, 0.18, 20);
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d)); g.translate(x, y, z); return g;
}

/** F: the wedge, its glass wall onto the hall, the ignition console, consoles and mimics, the duct with S4 */
function buildControl(b: LevelBuilder) {
  const D = b.data, ch = controlChord(), [nx, nz] = ch.n, Y = CONTROL.y, dep = CONTROL.depth;
  const out = (p: [number, number], k: number): [number, number] => [p[0] + nx * k, p[1] + nz * k];
  // the room starts 0.6 m out past the chord (clear of the hall's wall); its own floor runs from the chord
  const poly: [number, number][] = [out(ch.a, 0.6), out(ch.b, 0.6), out(ch.b, dep), out(ch.a, dep)];
  b.shell(poly, Y, { wall: 'concrete', floor: 'checker2', ceil: 'hullDark', ceilAt: () => Y + 5, wallY0: Y, noFloor: true, ribs: 2.6, panels: ['padded', 'castIron2'], wainscot: 'brick3', stains: 0, open: [{ at: out(ch.m, 0.6), w: ch.len - 1.2, h: 4 }] });
  slab(b, [ch.a, ch.b, out(ch.b, dep), out(ch.a, dep)], Y, 'checker2', { thick: 0.5 });
  // the glass wall: panes in the window, bar a doorway at the north-west end (onto the +14 ring)
  const dir: [number, number] = [(ch.b[0] - ch.a[0]) / ch.len, (ch.b[1] - ch.a[1]) / ch.len], yawC = Math.atan2(-dir[1], dir[0]);
  const at2 = (s: number, k = 0): [number, number] => [ch.m[0] + dir[0] * s + nx * k, ch.m[1] + dir[1] * s + nz * k];
  const wall0 = -(ch.len - 1.2) / 2, door0 = (ch.len - 1.2) / 2 - 2.4;
  const panes = 4, pw = (door0 - wall0) / panes;
  const slabBox = (s0: number, s1: number, y0: number, y1: number, mat: string, t: number, collide = true) => {
    const [cx, cz] = at2((s0 + s1) / 2, 0.25);
    b.geo(mat, at(cbox(s1 - s0, y1 - y0, t, 0.01), cx, (y0 + y1) / 2, cz, 0, yawC));
    if (collide) b.physics.addStaticBox(new THREE.Vector3(cx, (y0 + y1) / 2, cz), new THREE.Vector3((s1 - s0) / 2, (y1 - y0) / 2, Math.max(0.05, t / 2)), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), yawC));
  };
  slabBox(wall0, door0, Y, Y + 0.9, 'hullDark', 0.3);
  slabBox(wall0, door0, Y + 0.9, Y + 4, 'glass', 0.04);
  for (let i = 0; i <= panes; i++) slabBox(wall0 + pw * i - 0.06, wall0 + pw * i + 0.06, Y + 0.9, Y + 4, 'hullDark', 0.2, false);
  slabBox(wall0, door0 + 2.4, Y + 3.9, Y + 4, 'hullDark', 0.3, false);
  // a landing from the +14 ring to the doorway
  { const [p0x, p0z] = at2(door0 - 0.2, -1.4), [p1x, p1z] = at2(door0 + 2.6, -1.4), [p2x, p2z] = at2(door0 + 2.6, 0.7), [p3x, p3z] = at2(door0 - 0.2, 0.7); slab(b, [[p0x, p0z], [p1x, p1z], [p2x, p2z], [p3x, p3z]], Y, 'grate~f', { thick: 0.12 }); }
  // consoles in an arc facing the window, the ignition console at the centre (operators face the glass)
  const c = CONTROL.console, face = Math.atan2(nx, nz);
  // the operator desks clear the 2.2 m ignition console in the middle (at 1.6 they ran 30 cm into it)
  for (const s of [-3.9, -2.15, 2.15, 3.9]) F.terminal(b, c[0] + dir[0] * s - nx * 0.3, Y, c[2] + dir[1] * s - nz * 0.3, face, [s < 0 ? 'mimic' : 'thermal', 'hullDT'], { chair: s === 2.15 ? 'tipped' : 'pushed', deck: 'DECK 6' });
  {
    const p = new Prop();
    p.add('hullDark', at(cbox(2.2, 1.0, 1.2, 0.05), 0, 0.5, 0)); p.add('castIron3', at(cbox(2.3, 0.08, 1.3, 0.02), 0, 1.04, -0.05, -0.25));
    p.add('emi_ff5a20_2', at(cbox(0.5, 0.06, 0.5, 0.02), 0, 1.12, 0.0, -0.25)); // the big ignition button under its guard
    p.add('steel', at(cbox(0.6, 0.3, 0.02, 0.005), 0, 1.3, -0.27, -0.6));
    for (const x of [-0.7, -0.5, 0.5, 0.7]) p.add('emi_5fe3f0_1.4', at(cbox(0.08, 0.02, 0.08, 0.01), x, 1.1, 0.1, -0.25));
    p.solid([0, 0.5, 0], [1.1, 0.5, 0.6]);
    p.place(b, c[0], Y, c[2], face);
  }
  const back = Math.atan2(-nx, -nz);
  F.wallScreen(b, c[0] + nx * (dep - 3.27) - dir[0] * 2, Y + 2.6, c[2] + nz * (dep - 3.27) - dir[1] * 2, back, 'hullDT', 1.6, 'DECK 6');
  F.wallScreen(b, c[0] + nx * (dep - 3.27) + dir[0] * 2, Y + 2.6, c[2] + nz * (dep - 3.27) + dir[1] * 2, back, 'mimic', 1.6);
  // the frozen coffee mug on the shift desk
  { const m = new Prop(); m.add('tileWhite', lathe([[0, 0], [0.045, 0], [0.045, 0.1], [0.04, 0.1], [0.04, 0.01], [0, 0.01]], 14)); m.add('ice', at(cyl(0.039, 0.02, 12), 0, 0.085, 0)); m.add('tileWhite', at(torus(0.03, 0.008, 6, 12), 0.05, 0.05, 0, 0, Math.PI / 2)); m.place(b, c[0] + dir[0] * 1.3 - nx * 0.2, Y + 1.08, c[2] + dir[1] * 1.3 - nz * 0.2, 0.4); }
  D.triggers.push({ id: 'ignite', min: [c[0] - 1.4, Y - 0.5, c[2] - 1.4], max: [c[0] + 1.4, Y + 2.5, c[2] + 1.4], once: true });
  // S4: the ventilation plenum high in the back corner: climb the cabinet, break the grille, crawl in
  {
    const [px, pz] = out([ch.a[0] + dir[0] * 2.4, ch.a[1] + dir[1] * 2.4], dep - 1.5);
    const yaw = 0, gx = px, gz = pz + 1.05;
    const pl = new Prop();
    pl.add('castIron2', at(cbox(2.2, 0.12, 2.2, 0.02), 0, 0, 0), at(cbox(2.2, 0.12, 2.2, 0.02), 0, 2.1, 0), at(cbox(0.12, 2.2, 2.2, 0.02), -1.1, 1.05, 0), at(cbox(0.12, 2.2, 2.2, 0.02), 1.1, 1.05, 0), at(cbox(2.2, 2.2, 0.12, 0.02), 0, 1.05, -1.1));
    pl.solid([0, -0.05, 0], [1.1, 0.1, 1.1]); pl.solid([-1.1, 1.05, 0], [0.06, 1.1, 1.1]); pl.solid([1.1, 1.05, 0], [0.06, 1.1, 1.1]); pl.solid([0, 1.05, -1.1], [1.1, 1.1, 0.06]); pl.solid([0, 2.1, 0], [1.1, 0.06, 1.1]);
    pl.place(b, px, Y + 2.5, pz, yaw);
    D.fracts.push({ id: 'ductGrille', min: [gx - 1.0, Y + 2.62, gz - 0.05], max: [gx + 1.0, Y + 4.55, gz + 0.05], kind: 'panel', hp: 20, secret: 'S4' });
    b.box([px - 0.5, Y, pz + 1.6], [px + 0.5, Y + 2.0, pz + 2.6], 'hullDark', true, 0.03); // the cabinet you climb
    D.pickups.push({ kind: 'shells', pos: [px - 0.4, Y + 3.0, pz - 0.2], amount: 4, flag: 'S4' }, { kind: 'overcharge', pos: [px + 0.45, Y + 3.0, pz - 0.2] });
    D.triggers.push({ id: 'secret_S4', min: [px - 0.9, Y + 2.5, pz - 0.9], max: [px + 0.9, Y + 4.5, pz + 0.9], once: true });
  }
  // lights: two cold troffers, the consoles' glow, the furnace orange through the glass after ignition
  b.lamp([c[0], Y + 4.6, c[2]], LIGHT.fluoro, 6, 9, { flicker: 'hum' });
  b.lamp([c[0] + nx * 3, Y + 4.6, c[2] + nz * 3], LIGHT.fluoro, 5, 8, { flicker: 'faulty' });
  snd(b, 'terminal', [c[0], Y + 1.2, c[2]]); snd(b, 'buzz', [c[0], Y + 4.6, c[2]]);
  void rect;
}

/**
 * The electrode regulation pulpit: where an operator stood to trim the three electrodes during a melt. A plinth with a
 * hazard edge, a cabinet with a sloped control desk (a raise/lower lever per electrode, lit push-buttons, three arc
 * ammeters, a key switch and a mushroom stop), a twin-post stand carrying the big mimic screen of the electrode rig
 * and its clamps under a sun hood, a fixed stool, and a cable tray across to the mast platform. It faces west: you
 * see it as you come into the hall, the masts behind it. Frosted with the rest of the hall until the furnace lights.
 */
function electrodePulpit(b: LevelBuilder, x: number, z: number) {
  const p = new Prop(), yaw = Math.PI / 2; // local -z (the operator's side) faces west
  p.add('castIron2', at(cbox(2.3, 0.12, 1.7, 0.02), 0, 0.06, 0.15));
  p.add('hazard', at(cbox(2.32, 0.04, 0.12, 0.005), 0, 0.1, -0.66));
  p.add('hullDark', at(cbox(1.9, 0.82, 0.7, 0.03), 0, 0.53, 0.2)); // the cabinet
  for (const sx of [-0.62, 0, 0.62]) p.add('steel', at(cbox(0.56, 0.6, 0.02, 0.006), sx, 0.5, -0.155), at(cbox(0.03, 0.12, 0.03, 0.006), sx + 0.22, 0.55, -0.17));
  p.add('castIron3', at(cbox(1.96, 0.06, 0.82, 0.015), 0, 0.98, 0.12, -0.32)); // the sloped desk
  // per electrode: an ammeter above, its raise/lower lever below, a row of three lit buttons
  for (const [i, sx] of [-0.6, 0, 0.6].entries()) {
    p.add('robotDark', at(cyl(0.11, 0.04, 20), sx, 1.06, 0.3, Math.PI / 2 - 0.32), at(cyl(0.12, 0.02, 20), sx, 1.06, 0.31, Math.PI / 2 - 0.32));
    p.add('emi_e8f0ff_0.9', at(cyl(0.095, 0.005, 20), sx, 1.075, 0.275, Math.PI / 2 - 0.32)); // the dial face
    p.add('robotDark', at(cbox(0.006, 0.08, 0.004, 0.001), sx + 0.02, 1.09, 0.262, -0.32, 0, -0.6 + i * 0.5)); // the needle
    p.add('steel', at(cbox(0.06, 0.02, 0.2, 0.005), sx, 0.99, -0.02, -0.32)); p.add('steel', rod([sx, 1.0, -0.04], [sx, 1.17, -0.08], 0.014, 6));
    p.add('emi_ff3020_1.6', at(sphere(0.035, 10, 8), sx, 1.18, -0.085));
    for (let k = 0; k < 3; k++) p.add((['emi_30ff70_2', 'emi_ffb020_2', 'emi_5fe3f0_1.6'] as const)[k]!, at(cyl(0.022, 0.02, 10), sx - 0.12 + k * 0.12, 0.965, -0.17, -0.32));
  }
  p.add('emi_ff2b1a_2', at(cyl(0.06, 0.05, 16), 0.88, 0.97, -0.16, -0.32)); p.add('paintYellow2', at(cyl(0.08, 0.02, 16), 0.88, 0.945, -0.16, -0.32)); // the stop
  p.add('steel', at(cyl(0.025, 0.03, 10), -0.88, 0.96, -0.16, -0.32), at(cbox(0.012, 0.02, 0.05, 0.002), -0.88, 0.985, -0.16, -0.32)); // the key
  // the mimic stand: twin posts, a cross-head, the hood
  for (const sx of [-0.62, 0.62]) p.add('paintYellow2', at(cbox(0.1, 1.3, 0.1, 0.015), sx, 1.55, 0.52));
  p.add('hullDark', at(cbox(1.5, 0.1, 0.14, 0.015), 0, 2.25, 0.5), at(cbox(1.56, 0.04, 0.42, 0.01), 0, 2.42, 0.34, 0.25));
  p.add('robotDark', at(cbox(1.42, 0.98, 0.1, 0.02), 0, 1.72, 0.48)); // the screen housing
  // conduit down the back into the floor, a cable tray to the mast platform
  p.add('pipe', rod([0.75, 0.9, 0.58], [0.75, 0.12, 0.58], 0.05, 8), rod([-0.75, 2.2, 0.6], [-0.75, 0.12, 0.6], 0.04, 8));
  p.add('steel', at(cbox(0.4, 0.08, 1.4, 0.01), 0.75, 0.04, 1.3)); p.add('rubber', at(cbox(0.3, 0.06, 1.4, 0.02), 0.75, 0.09, 1.3));
  p.solid([0, 0.5, 0.2], [0.98, 0.5, 0.42]); p.solid([0, 1.72, 0.48], [0.76, 0.6, 0.08]);
  p.tint('~f').place(b, x, 0, z, yaw);
  // the screen on the stand (front face 0.05 out of the housing toward the operator), the stool, a lamp
  const lx = (lz: number) => x + lz; // local z maps to world +x at this yaw
  F.wallScreen(b, lx(0.42), 1.72, z, yaw, 'mimic', 1.3); // faces west, with the operator
  F.chair(b, x - 1.05, 0.12, z + 0.3, -yaw); // backrest to the west: the operator faces the desk
  b.lamp([x - 0.6, 2.2, z], 0x9fe8ff, 3, 4, { flicker: 'hum', seed: 5 });
  F.sign(b, x, 0.6, z + 0.96, Math.PI, 'highVolt', 0.6);
}

