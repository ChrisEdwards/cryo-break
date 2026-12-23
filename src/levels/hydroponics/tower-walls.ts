// The Tower Hall's walls: the deck's insulated pressure bulkheads round a farm that was run by hand.
//
// From the floor up, every wall carries the same working layers: a kick plinth, a sage access-panel dado with the
// stations people worked at, a service band of nutrient and return lines and cable tray, a deck ledger, then
// standing-seam insulated cladding hung on girts between hull frames. Every vault rib comes down to the floor as a
// full-height frame, the gables have bulkhead stiffeners, and each corner a column. High on each gable an air-handling
// unit, stopped and frozen, feeds the vault's two main ducts. The stations and the air handlers wear one unique skin.
import * as THREE from 'three';
import type { LevelBuilder, V3 } from '../../game/level';
import { cbox, cyl, Kit, lathe } from '../../render/models';
import { FIN, paintFin, spec } from '../../render/robots-skin';
import { CLAD_PANEL, CLAD_PANELS } from '../../render/materials/recipes-farm';
import { ModelSkin, P } from '../../render/skin/model';
import type { FacePaint, SkinSpec } from '../../render/skin/paint';
import { hallIceCluster } from './grow-tower';
import { Part, hash, pick } from './kit/paint';
import { plate } from './kit/shape';
import { HULL_OPENING } from './jacket-layout';
import { HALL, HALL_FLOOR, RIBS } from './tower-layout';
import type { Mat } from './tower-floor-plan';
import { COLD, DARK, FRAME, PALE as FACE, SAGE, SILVER, STEEL, box, lightFixture, rod } from './tower-structure';

export const WALL_SKIN = 'tower-wall-skin';
const CLAD = 'farmClad';
type Roof = (x: number, z: number) => number;

/** Heights above the hall floor. */
const KICK = 0.3, DADO = 3.2, LEDGER = 4.62, GIRT = 4.15;
const GIRTS = Array.from({ length: 7 }, (_, i) => LEDGER + i * GIRT);
/** How far each layer stands off the bulkhead. */
const OFF = { clad: 0.05, dado: 0.075, frame: 0.36, station: 0.13 };

interface Opening { s0: number; s1: number; y0: number; y1: number }
export interface Wall {
  name: string; code: string;
  a: THREE.Vector2; length: number;
  /** Along the wall, chosen so that (along, up, -inward) is right-handed: a piece's -z front faces the hall. */
  along: THREE.Vector2; inward: THREE.Vector2;
  openings: Opening[];
  /** Frame positions along the wall (corners excluded). */
  frames: number[];
  deck: boolean;
}

const v2 = (x: number, z: number) => new THREE.Vector2(x, z);
/** The bay partition on the north wall: glazed above 4 m between its end posts. */
const BAY = { x0: 76.1, x1: 119.9, y0: 4 };

function walls(): Wall[] {
  const spec: [i: number, name: string, code: string, deck: boolean][] = [
    [0, 'west gable', 'W', true], [1, 'north-west', 'NW', true], [2, 'north-west return', 'NR', true],
    [3, 'north partition', 'N', true], [4, 'north-east', 'NE', true], [5, 'north-east return', 'ER', true],
    [6, 'east gable', 'E', true], [7, 'south-east', 'SE', false], [8, 'south-east pocket', 'SP', false],
    [HALL.length - 2, 'south-west pocket', 'WP', false], [HALL.length - 1, 'south-west', 'SW', false],
  ];
  return spec.map(([i, name, code, deck]) => {
    const [ax, az] = HALL[i]!, [bx, bz] = HALL[(i + 1) % HALL.length]!;
    const d = v2(bx - ax, bz - az), length = d.length();
    d.normalize();
    // The hall lies to the left of each edge walked in this order.
    let inward = v2(d.y, -d.x);
    const mid = v2((ax + bx) / 2, (az + bz) / 2).addScaledVector(inward, 1);
    if (Math.hypot(mid.x - 100, mid.y + 111) > Math.hypot((ax + bx) / 2 - 100, (az + bz) / 2 + 111)) inward = inward.negate();
    const along = v2(-inward.y, inward.x);
    // Measure along from whichever end `along` starts at.
    const start = along.dot(d) > 0 ? v2(ax, az) : v2(bx, bz);
    const openings: Opening[] = [];
    const sAt = (x: number, z: number) => along.dot(v2(x - start.x, z - start.y));
    if (code === 'W') openings.push({ s0: sAt(60, -99.4) - 2.15, s1: sAt(60, -99.4) + 2.15, y0: -1, y1: 3.4 },
      // The hull monitor and its case.
      { s0: sAt(60, -102.55) - 0.75, s1: sAt(60, -102.55) + 0.75, y0: 0.5, y1: 2.9 });
    if (code === 'N') {
      const [s0, s1] = [sAt(BAY.x0, -139), sAt(BAY.x1, -139)].sort((p, q) => p - q) as [number, number];
      openings.push({ s0, s1, y0: BAY.y0, y1: 99 });
    }
    if (code === 'E') openings.push({ s0: sAt(144, -110) - 2.3, s1: sAt(144, -110) + 2.3, y0: 4.3, y1: 8.6 });
    // The Jacket Lane's gantry goes out through the pocket, at deck height.
    if (code === 'WP') {
      const s = sAt(...HULL_OPENING.at), half = HULL_OPENING.w / 2 + 0.2;
      openings.push({ s0: s - half, s1: s + half, y0: 4.5, y1: 8.7 });
    }
    const frames: number[] = [];
    // Ribs that land on this wall come down to the floor; the rest of the wall is framed to suit.
    for (const x of RIBS) {
      const t = (x - ax) / (bx - ax);
      if (bx !== ax && t > 0.02 && t < 0.98) frames.push(sAt(x, az + (bz - az) * t));
    }
    // The gables are framed round what they carry: the way in, the hull monitor, the header door, the air handlers.
    if (code === 'W') frames.push(4.8, 9.6, 13.2, 20.2, 27.3);
    else if (code === 'E') frames.push(4.4, 9.4, 15.6);
    else if (!frames.length) {
      const bays = Math.max(1, Math.round(length / 4.8));
      for (let k = 1; k < bays; k++) {
        let s = length * k / bays;
        // A frame never stands in a doorway.
        for (const o of openings) if (o.y0 < 6 && s > o.s0 - 0.5 && s < o.s1 + 0.5) s = s - o.s0 < o.s1 - s ? o.s0 - 0.5 : o.s1 + 0.5;
        frames.push(s);
      }
    } else if (code === 'NE' || code === 'NW') {
      // Close the long bays between the rib frames.
      const all = [0, ...frames.sort((p, q) => p - q), length];
      for (let k = 1; k < all.length; k++) if (all[k]! - all[k - 1]! > 7) frames.push((all[k]! + all[k - 1]!) / 2);
    }
    frames.sort((p, q) => p - q);
    return { name, code, a: start, length, along, inward, openings, frames, deck };
  });
}
export const WALLS = walls();

const point = (w: Wall, s: number, off: number) => w.a.clone().addScaledVector(w.along, s).addScaledVector(w.inward, off);
/** The world matrix of a wall-local frame: x along, y up, z into the wall (so -z faces the hall). */
function frameAt(w: Wall, s: number, off = 0, y = HALL_FLOOR) {
  const p = point(w, s, off);
  return new THREE.Matrix4().makeBasis(new THREE.Vector3(w.along.x, 0, w.along.y), new THREE.Vector3(0, 1, 0),
    new THREE.Vector3(-w.inward.x, 0, -w.inward.y)).setPosition(p.x, y, p.y);
}
const blocked = (w: Wall, s0: number, s1: number, y0: number, y1: number) =>
  w.openings.some((o) => s1 > o.s0 && s0 < o.s1 && y1 > o.y0 && y0 < o.y1);

// ------------------------------------------------------------------ stations

type StationKind = 'dose' | 'power' | 'hose' | 'air';
export interface Station { wall: Wall; s: number; kind: StationKind; id: string; width: number }
const WIDTH: Record<StationKind, number> = { dose: 1.6, power: 1.15, hose: 1.3, air: 1.7 };
const ROTA: StationKind[] = ['dose', 'power', 'hose', 'air', 'power', 'dose', 'air', 'hose'];

function stations(): Station[] {
  const out: Station[] = [];
  let k = 0;
  for (const w of WALLS) {
    const marks = [0, ...w.frames, w.length];
    for (let i = 1; i < marks.length; i++) {
      const s0 = marks[i - 1]!, s1 = marks[i]!, s = (s0 + s1) / 2;
      const kind = ROTA[k % ROTA.length]!, width = WIDTH[kind];
      if (s1 - s0 < width + 1.6 || blocked(w, s - width / 2 - 0.3, s + width / 2 + 0.3, 0, 3.4)) continue;
      // Not every bay: a working wall has stretches of plain panelling.
      if ((i + w.code.length) % 3 === 2) continue;
      k++;
      out.push({ wall: w, s, kind, width, id: `${w.code}-${String(i).padStart(2, '0')}` });
    }
  }
  return out;
}
export const STATIONS = stations();

/** Anti-fatigue mats where people stood to work the stations (the floor plan lays them). */
export function stationMats(): Mat[] {
  return STATIONS.map(({ wall, s, width }) => {
    const c = point(wall, s, 1.05);
    return { center: [c.x, c.y], yaw: Math.atan2(-wall.along.y, wall.along.x), size: [width + 0.5, 0.95] };
  });
}

// ------------------------------------------------------------------ the skin

const ENAMEL = paintFin('#b9bdb7', { wear: 0.42, rough: 0.5, dirt: 0.55 });
const CABINET = paintFin('#c3c6c2', { wear: 0.38, rough: 0.46, dirt: 0.5 });
const SAGE_ENAMEL = paintFin('#8f9c90', { wear: 0.5, rough: 0.5, dirt: 0.55 });
const PIPE_WHITE = paintFin('#d5d8d3', { wear: 0.2, rough: 0.38, dirt: 0.6, rust: 0.05 });
const AHU_GREY = paintFin('#9ea4a3', { wear: 0.55, rough: 0.48, dirt: 0.7, rust: 0.3 });
const INK = '#26302b', PALE = '#e4e7e2';

function label(p: FacePaint, title: string, sub: string, id: string) {
  p.panel(0.04, 0.04, p.w - 0.08, p.h - 0.08, { r: 0.03, wd: 0.01, bolts: true });
  p.area(0.1, 0.1, p.w - 0.2, 0.17, { color: INK });
  p.text(title, p.w / 2, 0.185, 0.105, PALE, { align: 'center', spacing: 0.01 });
  p.text(sub, 0.12, 0.38, 0.065, INK, { spacing: 0.004 });
  p.text(id, p.w - 0.12, 0.38, 0.075, INK, { align: 'right' });
}

const shared = (finish: SkinSpec['finish'], key: string, o: Partial<SkinSpec> = {}) => spec(finish, undefined, { share: key, ...o });

function doseArt(id: string) {
  return spec(ENAMEL, (p) => {
    if (p.axis !== '-z') return;
    p.panel(0.04, 0.04, p.w - 0.08, p.h - 0.08, { r: 0.03, wd: 0.01, bolts: true });
    for (const [i, tag] of ['A', 'B', 'pH', 'CAL'].entries()) {
      const x = p.w / 2 + (i - 1.5) * 0.3;
      p.text(tag, x, p.h - 0.52, 0.06, INK, { align: 'center' });
      p.arrow(x, p.h - 0.42, 0.18, Math.PI / 2, INK, 0.018);
    }
    p.plate(p.w - 0.46, p.h - 0.3, 0.36, 0.2, ['FLOW 0.0 L/MIN', 'SET 2.4 mS'], 'DOSER');
    p.tag(0.12, p.h - 0.3, 0.26, 0.14, `HYD-${id}`);
    p.scuff(p.w * 0.3, p.h * 0.8, 0.2, 0.08);
  }, { hide: ['+z'], detail: 1.25 });
}
const doseTitle = (id: string) => spec(ENAMEL, (p) => {
  if (p.axis !== '-z') return;
  p.area(0.02, 0.02, p.w - 0.04, 0.14, { color: INK });
  p.text('NUTRIENT DOSING', p.w / 2, 0.09, 0.095, PALE, { align: 'center', spacing: 0.01 });
  p.text('LINE  A · B · pH · CAL', 0.06, 0.215, 0.055, INK, { spacing: 0.004 });
  p.text(id, p.w - 0.06, 0.215, 0.06, INK, { align: 'right' });
}, { hide: ['+z'], detail: 1.25 });
function powerArt(id: string) {
  return spec(CABINET, (p) => {
    if (p.axis !== '-z') return;
    p.seam(p.w / 2, 0.05, p.w / 2, p.h - 0.05, 0.008);
    p.panel(0.05, 0.05, p.w - 0.1, p.h - 0.1, { r: 0.02, wd: 0.012 });
    p.area(0.12, 0.12, p.w - 0.24, 0.14, { color: INK });
    p.text(`DB-${id}`, p.w / 2, 0.19, 0.09, PALE, { align: 'center' });
    p.text('400 V  ·  3 PH  ·  ISOLATE BEFORE OPENING', p.w / 2, 0.34, 0.034, INK, { align: 'center' });
    for (const side of [0.25, 0.75]) p.grille(p.w * side - 0.16, p.h - 0.42, 0.32, 0.24, 9);
    for (const side of [0.44, 0.56]) p.area(p.w * side - 0.015, p.h * 0.45, 0.03, 0.16, { color: '#2a2c2e' });
    p.plate(0.12, p.h * 0.56, 0.3, 0.16, ['IP55', 'AEGIS-9 / GRID 3'], 'CIRCUITS');
    p.tag(p.w - 0.36, p.h * 0.56, 0.24, 0.13, `ELE-${id}`);
    p.scuff(p.w * 0.6, p.h * 0.9, 0.18, 0.06);
  }, { hide: ['+z'], detail: 1.2 });
}
function hoseArt(id: string) {
  return spec(SAGE_ENAMEL, (p) => {
    if (p.axis !== '-z') return;
    label(p, 'WASHDOWN', 'MAX 6 BAR · DRAIN TO TRENCH', id);
    p.arrow(p.w - 0.18, p.h - 0.4, 0.22, Math.PI / 2, INK, 0.02);
    p.tag(0.12, p.h - 0.26, 0.26, 0.13, `WSH-${id}`);
  }, { hide: ['+z'] });
}
function airArt(id: string) {
  return spec(ENAMEL, (p) => {
    if (p.axis !== '-z') return;
    p.grille(0.1, 0.1, p.w - 0.2, p.h - 0.38, 16);
    p.area(0.1, p.h - 0.25, p.w - 0.2, 0.15, { color: INK });
    p.text(`AIR RETURN  ${id}  ·  KEEP CLEAR`, p.w / 2, p.h - 0.175, 0.07, PALE, { align: 'center' });
  }, { hide: ['+z'] });
}
const frameTag = (code: string) => spec(paintFin('#d9dcd6', { wear: 0.3, dirt: 0.45 }), (p) => {
  if (p.axis !== '-z') return;
  p.area(0, 0, p.w, p.h * 0.42, { color: INK });
  p.text(`FR ${code}`, p.w / 2, p.h * 0.22, p.h * 0.3, PALE, { align: 'center' });
  p.text('DECK 3 · HYDRO', p.w / 2, p.h * 0.7, p.h * 0.2, INK, { align: 'center' });
}, { hide: ['+z'] });

const ahuShroud = (side: string) => spec(AHU_GREY, (p) => {
  if (p.axis !== 'wrap') return;
  p.band(p.h * 0.1, p.h * 0.15, '#7c8381');
  p.band(p.h * 0.85, p.h * 0.9, '#7c8381');
  p.text(`AHU-3${side}  ·  HALL CIRCULATION`, p.front, p.h * 0.5, 0.42, INK, { align: 'center', spacing: 0.04 });
  p.text('STOPPED  ·  LOCK OUT AT DB', p.front + Math.PI * 2.6 * 0.6, p.h * 0.5, 0.2, INK, { align: 'center' });
  for (let i = 0; i < 6; i++) p.soot(p.r(0, p.w), p.h * 0.95, p.r(0.15, 0.4), p.r(0.3, 0.7), 0.25);
}, { map: 'wrap', detail: 0.45 });
const ahuPlate = (side: string) => spec(AHU_GREY, (p) => {
  if (p.axis !== '-z') return;
  p.panel(0.1, 0.1, p.w - 0.2, p.h - 0.2, { r: 0.1, wd: 0.03, bolts: true });
  p.plate(p.w * 0.06, p.h * 0.8, 1.2, 0.6, ['48 m³/s  ·  3.2 kPa', 'NORTHGATE CLIMATE'], `AHU-3${side}`);
}, { hide: ['+z'], detail: 0.35 });

interface Placed { matrix: THREE.Matrix4 }
/** The air handlers stand on their own mounting frame, proud of the hull frames behind them. */
const AHU_R = 3.2, AHU_OFF = 0.46;
export const AHUS = WALLS.filter((w) => w.code === 'W' || w.code === 'E').map((w) => {
  // Centred between two frames, high on the gable where the vault is tallest.
  const s = w.code === 'W' ? 16.7 : 12.5;
  return { wall: w, s, y: HALL_FLOOR + 25.2, side: w.code };
});

const wallSkin = new ModelSkin('Tower Hall walls', 2048, (root, m) => {
  const kit = new Kit();
  const put = (g: THREE.BufferGeometry, art: SkinSpec, at: Placed, local: V3, rot: V3 = [0, 0, 0]) => {
    P(g, art);
    g.applyQuaternion(new THREE.Quaternion().setFromEuler(new THREE.Euler(...rot))).translate(...local).applyMatrix4(at.matrix);
    kit.add(m.armor, g);
  };
  for (const st of STATIONS) {
    const at = { matrix: frameAt(st.wall, st.s, OFF.station) };
    if (st.kind === 'dose') {
      put(cbox(1.6, 1.75, 0.05, 0.012), doseArt(st.id), at, [0, 1.42, -0.025]);
      put(cyl(0.065, 1.34, 16), shared(PIPE_WHITE, 'dose-header', { map: 'wrap' }), at, [0, 0.98, -0.27], [0, 0, Math.PI / 2]);
      for (let i = 0; i < 4; i++) {
        const x = (i - 1.5) * 0.3;
        put(cbox(0.12, 0.15, 0.13, 0.02), shared(FIN.zinc, 'dose-valve'), at, [x, 0.98, -0.27]);
        put(cyl(0.075, 0.025, 16), shared(FIN.rubber, 'dose-wheel'), at, [x, 0.98, -0.37], [Math.PI / 2, 0, 0]);
        put(cyl(0.032, 2.3, 10), shared(PIPE_WHITE, 'dose-drop', { map: 'wrap' }), at, [x, 2.2, -0.16]);
      }
      for (const x of [-0.36, 0.36]) {
        put(cyl(0.095, 0.12, 20), spec(FIN.steel, (p) => { if (p.axis === '+y') p.gauge(p.w / 2, p.h / 2, 0.08, 0.04, 'L/MIN'); }, { share: 'dose-meter' }),
          at, [x, 1.62, -0.11], [-Math.PI / 2, 0, 0]);
      }
      put(cbox(0.38, 0.46, 0.15, 0.02), shared(CABINET, 'dose-controller'), at, [0, 1.62, -0.12]);
      // The title plate is strapped across the front of the pipes, where it can be read.
      put(cbox(1.34, 0.28, 0.02, 0.006), doseTitle(st.id), at, [0, 2.12, -0.205]);
    } else if (st.kind === 'power') {
      put(cbox(1.05, 1.95, 0.34, 0.02), powerArt(st.id), at, [0, 1.25, -0.17]);
      put(cbox(1.0, 0.14, 0.3, 0.015), shared(FIN.frame, 'power-plinth'), at, [0, 0.07, -0.16]);
      for (const x of [-0.3, 0, 0.3]) put(cyl(0.032, 1.22, 10), shared(FIN.zinc, 'power-conduit', { map: 'wrap' }), at, [x, 2.83, -0.18]);
    } else if (st.kind === 'hose') {
      put(cbox(1.3, 1.4, 0.04, 0.012), hoseArt(st.id), at, [0, 1.35, -0.02]);
      put(cyl(0.3, 0.3, 24), shared(FIN.zinc, 'hose-drum', { map: 'wrap' }), at, [0, 1.25, -0.3], [Math.PI / 2, 0, 0]);
      // Open flanges, so the coiled hose shows between them, on a hub.
      for (const z of [-0.14, -0.46]) put(lathe([[0.29, 0], [0.43, 0], [0.43, 0.025], [0.29, 0.025], [0.29, 0]], 32),
        shared(SAGE_ENAMEL, 'hose-flange'), at, [0, 1.25, z], [Math.PI / 2, 0, 0]);
      for (let k = 0; k < 4; k++) put(cbox(0.05, 0.58, 0.03, 0.006), shared(SAGE_ENAMEL, 'hose-spoke'), at, [0, 1.25, -0.475], [0, 0, k * Math.PI / 4]);
      put(cyl(0.09, 0.1, 16), shared(FIN.zinc, 'hose-hub'), at, [0, 1.25, -0.5], [Math.PI / 2, 0, 0]);
      // The hose's free end hangs in its holster with the nozzle.
      put(cyl(0.028, 0.75, 8), shared(FIN.rubber, 'hose-tail', { map: 'wrap' }), at, [0.36, 0.78, -0.4]);
      put(cyl(0.045, 0.22, 12, 0.03), shared(FIN.steel, 'hose-nozzle'), at, [0.36, 0.33, -0.4]);
      for (let i = 0; i < 4; i++) put(new THREE.TorusGeometry(0.33, 0.028, 8, 28), shared(FIN.rubber, 'hose-coil', { map: 'native', native: [2.1, 0.18] }),
        at, [0, 1.25, -0.19 - i * 0.07]);
      put(cbox(0.1, 0.5, 0.3, 0.02), shared(FIN.frame, 'hose-arm'), at, [0, 0.86, -0.17]);
      put(cyl(0.04, 1.85, 10), shared(PIPE_WHITE, 'hose-supply', { map: 'wrap' }), at, [0.5, 2.45, -0.12]);
      put(cbox(0.14, 0.16, 0.14, 0.02), shared(FIN.zinc, 'hose-valve'), at, [0.5, 1.42, -0.14]);
    } else {
      put(cbox(1.7, 1.15, 0.12, 0.02), airArt(st.id), at, [0, 0.82, -0.06]);
      put(cbox(0.9, 1.95, 0.32, 0.02), shared(ENAMEL, 'air-plenum'), at, [0, 2.38, -0.16]);
    }
  }
  // Every frame carries its number, as every hull frame on a ship does.
  for (const w of WALLS) w.frames.forEach((s, i) => {
    if (blocked(w, s - 0.4, s + 0.4, 2.3, 2.8)) return;
    put(cbox(0.34, 0.24, 0.02, 0.006), frameTag(`${w.code}${i + 1}`), { matrix: frameAt(w, s, OFF.frame + 0.06) }, [0, 2.55, -0.01]);
  });
  for (const { wall, s, y, side } of AHUS) {
    const at = { matrix: frameAt(wall, s, AHU_OFF, y) };
    put(cbox(7.2, 7.2, 0.16, 0.07), ahuPlate(side), at, [0, 0, -0.08]);
    put(cyl(AHU_R, 1.5, 48, AHU_R), ahuShroud(side), at, [0, 0, -0.9], [Math.PI / 2, 0, 0]);
    for (const z of [-0.18, -1.62]) put(cyl(AHU_R + 0.26, 0.14, 48), shared(AHU_GREY, `ahu-flange-${side}`, { detail: 0.4 }), at, [0, 0, z], [Math.PI / 2, 0, 0]);
    put(cyl(0.9, 0.9, 32), shared(FIN.frame, `ahu-hub-${side}`, { detail: 0.4 }), at, [0, 0, -1.05], [Math.PI / 2, 0, 0]);
    // The damper blades, frozen half open, each cut to the duct's circle.
    for (let i = 0; i < 11; i++) {
      const yb = (i - 5) * 0.58, half = Math.sqrt(Math.max(0, (AHU_R - 0.05) ** 2 - yb * yb));
      if (half < 0.4) continue;
      put(cbox(half * 2, 0.54, 0.05, 0.012), shared(AHU_GREY, `ahu-blade-${side}-${i}`, { detail: 0.35 }), at, [0, yb, -1.5], [-0.62, 0, 0]);
    }
  }
  kit.into(root);
}, { edge: 0.6 });

// ------------------------------------------------------------------ building

/** A strip of cladding from s0 to s1 between two heights, cut to the roof line, mapped one repeat per four panels
 * and one girt bay. Each bay is shuffled by whole panels so neighbouring bays never show the same lot order. */
function cladding(w: Wall, s0: number, s1: number, y0: number, y1: number, roof: Roof, shuffle: number) {
  const steps = Math.max(1, Math.ceil((s1 - s0) / 1.2));
  const pos: number[] = [], uv: number[] = [], index: number[] = [];
  for (let i = 0; i <= steps; i++) {
    const s = THREE.MathUtils.lerp(s0, s1, i / steps), p = point(w, s, OFF.clad);
    const top = Math.min(y1, roof(p.x, p.y) - HALL_FLOOR - 0.05);
    for (const y of [y0, Math.max(y0, top)]) {
      pos.push(p.x, HALL_FLOOR + y, p.y);
      uv.push((s / CLAD_PANEL + shuffle) / CLAD_PANELS, (y - y0) / GIRT);
    }
    if (i) { const k = (i - 1) * 2; index.push(k, k + 2, k + 1, k + 1, k + 2, k + 3); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(index);
  g.computeVertexNormals();
  // Face the hall.
  const n = g.getAttribute('normal');
  if (n.count && n.getX(0) * w.inward.x + n.getZ(0) * w.inward.y < 0) { g.setIndex(index.map((_, j) => index[j - j % 3 + [0, 2, 1][j % 3]!]!)); g.computeVertexNormals(); }
  return g;
}

/** Pressed sheets from s0 to s1 between two heights, cut to the roof line, each from its own production lot. */
function sheets(b: LevelBuilder, w: Wall, s0: number, s1: number, y0: number, y1: number, roof: Roof) {
  const n = Math.max(1, Math.round((s1 - s0) / 1.9)), wide = (s1 - s0) / n, p = new Part();
  const top = (s: number) => { const q = point(w, s, OFF.clad); return Math.min(y1, roof(q.x, q.y) - HALL_FLOOR - 0.04); };
  for (let i = 0; i < n; i++) {
    const a = s0 + i * wide + 0.008, c = s0 + (i + 1) * wide - 0.008, ta = top(a) - 0.008, tc = top(c) - 0.008;
    if (Math.max(ta, tc) < y0 + 0.12) continue;
    const lot = hash(w.length, a, y0);
    // Seen from the hall, `along` runs to the left.
    p.add(lot < 0.7 ? 'sage' : lot < 0.88 ? 'sageGrey' : 'sageLight', plate([[-c, y0 + 0.008], [-a, y0 + 0.008], [-a, Math.max(ta, y0 + 0.02)], [-c, Math.max(tc, y0 + 0.02)]], 0.035, { c: 0.012 }),
      { slide: true, shade: pick(0.9, 1.06, w.length, a, y0, 1), frost: pick(0, 0.2, w.length, a, y0, 2), shadow: false });
  }
  const o = point(w, 0, OFF.clad + 0.035);
  p.place(b, new THREE.Matrix4().makeBasis(new THREE.Vector3(-w.along.x, 0, -w.along.y), new THREE.Vector3(0, 1, 0), new THREE.Vector3(w.inward.x, 0, w.inward.y)).setPosition(o.x, HALL_FLOOR, o.y));
}

/** Split [s0, s1] × [y0, y1] round the wall's openings. */
function around(w: Wall, s0: number, s1: number, y0: number, y1: number): [number, number, number, number][] {
  const cuts = [s0, s1, ...w.openings.flatMap((o) => [o.s0, o.s1]).filter((s) => s > s0 && s < s1)].sort((p, q) => p - q);
  const out: [number, number, number, number][] = [];
  for (let i = 1; i < cuts.length; i++) {
    const a = cuts[i - 1]!, b = cuts[i]!;
    if (b - a < 0.02) continue;
    const hole = w.openings.find((o) => o.s0 <= a + 1e-6 && o.s1 >= b - 1e-6 && o.y1 > y0 && o.y0 < y1);
    if (!hole) { out.push([a, b, y0, y1]); continue; }
    if (hole.y0 > y0) out.push([a, b, y0, hole.y0]);
    if (hole.y1 < y1) out.push([a, b, hole.y1, y1]);
  }
  return out;
}

const local = (w: Wall, s: number, off: number, y: number): V3 => { const p = point(w, s, off); return [p.x, HALL_FLOOR + y, p.y]; };
const yawOf = (w: Wall) => Math.atan2(w.along.x, w.along.y) - Math.PI / 2;

function solidBox(b: LevelBuilder, w: Wall, s: number, off: number, y: number, size: [number, number, number]) {
  const [x, py, z] = local(w, s, off, y);
  b.physics.addStaticBox(new THREE.Vector3(x, py, z), new THREE.Vector3(size[0] / 2, size[1] / 2, size[2] / 2),
    new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), yawOf(w)));
}

/** An I-section hull frame from the floor to the roof line: web, face flange, base plate, girt cleats. */
function hullFrame(b: LevelBuilder, w: Wall, s: number, roof: Roof, heavy: boolean) {
  const p = point(w, s, 0), top = roof(p.x, p.y) - HALL_FLOOR - 0.3;
  const depth = heavy ? 0.76 : 0.34, web = heavy ? 1.46 : 0.16, face = heavy ? 1.05 : 0.46;
  const yaw = yawOf(w);
  box(b, FRAME, [web, top, depth], local(w, s, 0.05 + depth / 2, top / 2), heavy ? 0.09 : 0.012, yaw);
  box(b, FACE, [face, top - 0.2, heavy ? 0.06 : 0.045], local(w, s, 0.05 + depth + 0.02, top / 2 + 0.05), 0.01, yaw);
  box(b, STEEL, [face + 0.3, 0.05, depth + 0.24], local(w, s, 0.05 + depth / 2 + 0.06, 0.025), 0.01, yaw);
  for (const dx of [-1, 1]) for (const dz of [0.12, depth + 0.1]) {
    b.geo(SILVER, cyl(0.028, 0.05, 6).translate(...local(w, s + dx * (face / 2 + 0.08), 0.05 + dz, 0.07)));
  }
  for (const y of GIRTS) if (y < top - 0.3 && !blocked(w, s - 0.3, s + 0.3, y - 0.3, y + 0.3)) {
    box(b, SILVER, [face + 0.16, 0.28, 0.03], local(w, s, 0.05 + depth + 0.055, y), 0.008, yaw);
  }
  solidBox(b, w, s, 0.05 + depth / 2, Math.min(top, 6) / 2, [face + 0.1, Math.min(top, 6), depth]);
}

function cornerColumn(b: LevelBuilder, x: number, z: number, roof: Roof) {
  const toward = v2(100 - x, -111 - z).normalize(), c = v2(x, z).addScaledVector(toward, 0.55);
  const yaw = Math.atan2(toward.x, toward.y), top = roof(c.x, c.y) - HALL_FLOOR - 0.3;
  // The column runs into the deck, so its foot and the guard's never share a plane.
  box(b, FRAME, [0.86, top + 0.06, 0.86], [c.x, HALL_FLOOR + top / 2 - 0.03, c.y], 0.04, yaw + Math.PI / 4);
  // A cart guard round its foot: the corner every trolley clipped.
  box(b, STEEL, [0.98, 1.1, 0.98], [c.x, HALL_FLOOR + 0.55, c.y], 0.03, yaw + Math.PI / 4);
  box(b, SILVER, [1.0, 0.08, 1.0], [c.x, HALL_FLOOR + 1.12, c.y], 0.02, yaw + Math.PI / 4);
  b.physics.addStaticBox(new THREE.Vector3(c.x, HALL_FLOOR + 3, c.y), new THREE.Vector3(0.5, 3, 0.5),
    new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), yaw + Math.PI / 4));
}

/** The service band: a white nutrient feed, a grey return, and cable tray, bracketed at each frame. */
function serviceBand(b: LevelBuilder, w: Wall) {
  const ends = [0.45, w.length - 0.45];
  for (const [y, r, off, mat] of [[3.58, 0.085, 0.3, SILVER], [3.9, 0.11, 0.33, STEEL]] as const) {
    for (const [s0, s1] of around(w, ends[0]!, ends[1]!, y - 0.2, y + 0.2).map(([a, c]) => [a, c])) {
      b.geo(mat, rod(local(w, s0!, off, y), local(w, s1!, off, y), r, 10));
      for (const s of [s0!, s1!]) b.geo(DARK, rod(local(w, s, off - 0.06, y), local(w, s, off + 0.06, y), r + 0.035, 10));
    }
  }
  for (const [s0, s1] of around(w, ends[0]!, ends[1]!, 4.2, 4.5)) {
    box(b, DARK, [s1 - s0, 0.07, 0.36], local(w, (s0 + s1) / 2, 0.26, 4.32), 0, yawOf(w));
    b.geo(DARK, rod(local(w, s0, 0.22, 4.4), local(w, s1, 0.22, 4.4), 0.05, 6));
    b.geo(DARK, rod(local(w, s0, 0.33, 4.39), local(w, s1, 0.33, 4.39), 0.036, 6));
  }
  for (const s of w.frames) if (!blocked(w, s - 0.2, s + 0.2, 3.4, 4.5)) {
    box(b, STEEL, [0.08, 1.05, 0.5], local(w, s + 0.32, 0.27, 3.95), 0.01, yawOf(w));
  }
}

function dado(b: LevelBuilder, w: Wall, s0: number, s1: number, gaps: [number, number][]) {
  const yaw = yawOf(w);
  for (const [a, end] of around(w, s0, s1, 0, DADO)) {
    if (end - a < 0.3) continue;
    box(b, DARK, [end - a, KICK, 0.09], local(w, (a + end) / 2, 0.045 + 0.02, KICK / 2), 0.01, yaw);
    box(b, STEEL, [end - a, 0.07, 0.12], local(w, (a + end) / 2, 0.08, DADO + 0.035), 0.012, yaw);
    const n = Math.max(1, Math.round((end - a) / 1.2)), pw = (end - a) / n;
    for (let i = 0; i < n; i++) {
      const c = a + (i + 0.5) * pw;
      if (gaps.some(([g0, g1]) => c > g0 && c < g1)) continue;
      box(b, SAGE, [pw - 0.03, DADO - KICK - 0.04, 0.05], local(w, c, OFF.dado, (DADO + KICK) / 2), 0.012, yaw);
    }
  }
}

export function buildWalls(b: LevelBuilder, roof: Roof) {
  b.derive(WALL_SKIN, 'steel', () => wallSkin.materials().paint);
  const root = new THREE.Group(), stub = new THREE.MeshStandardMaterial();
  wallSkin.build(root, { armor: stub, dark: stub, steel: stub, rubber: stub, eye: stub });
  for (const piece of root.children) if (piece instanceof THREE.Mesh) b.geo(WALL_SKIN, piece.geometry, { nativeUV: true });
  stub.dispose();

  for (const [n, w] of WALLS.entries()) {
    const yaw = yawOf(w), top = (s: number) => { const p = point(w, s, 0); return roof(p.x, p.y) - HALL_FLOOR; };
    const marks = [0, ...w.frames, w.length];
    // Cladding: the service band behind the pipes, then one girt bay at a time up to the roof.
    for (const [lo, hi] of [[DADO + 0.07, LEDGER], ...GIRTS.map((y) => [y, y + GIRT])] as [number, number][]) {
      for (let i = 1; i < marks.length; i++) for (const [a, end, y0, y1] of around(w, marks[i - 1]!, marks[i]!, lo, hi)) {
        if (y0 >= Math.max(top(a), top(end)) - 0.1) continue;
        sheets(b, w, a, end, y0, y1, roof);
      }
    }
    // Girts span the wall between corners; each stops at the roof line.
    for (const y of GIRTS) {
      let a = 0.4, end = w.length - 0.4;
      while (a < end && top(a) < y + 0.4) a += 0.25;
      while (end > a && top(end) < y + 0.4) end -= 0.25;
      for (const [s0, s1] of around(w, a, end, y - 0.12, y + 0.12)) {
        box(b, FACE, [s1 - s0, 0.2, 0.14], local(w, (s0 + s1) / 2, OFF.clad + 0.07, y), 0.012, yaw);
        if ((n + Math.round(y)) % 3 === 0 && s1 - s0 > 4) {
          const s = s0 + (s1 - s0) * (0.3 + (n % 4) * 0.12);
          hallIceCluster(b, local(w, s, 0.2, y - 0.13), local(w, s + 1.6, 0.2, y - 0.13), n * 97 + Math.round(y * 10), 0.42);
        }
      }
    }
    for (const s of w.frames) hullFrame(b, w, s, roof, RIBS.some((x) => Math.abs(point(w, s, 0).x - x) < 0.01) && w.code !== 'W' && w.code !== 'E');
    serviceBand(b, w);
    dado(b, w, 0.5, w.length - 0.5, []);
    for (const st of STATIONS.filter((x) => x.wall === w)) {
      solidBox(b, w, st.s, 0.33, 1.2, [st.width, 2.4, 0.5]);
      // Each station's status lamp sits in its own bezel on the backplate.
      lightFixture(b, { at: local(w, st.s + st.width / 2 - 0.16, OFF.station + 0.07, 2.18), face: [w.inward.x, 0, w.inward.y],
        along: [w.along.x, 0, w.along.y], size: [0.09, 0.05], emit: (g) => b.glow(g, COLD, 1.5) });
    }
  }
  for (const i of [0, 1, 2, 3, 4, 6, 7, 8, HALL.length - 1]) {
    const [x, z] = HALL[i]!;
    cornerColumn(b, x, z, roof);
  }
  airHandlers(b);
  wallWash(b);
}

/** The guards, status ring and ducts round each gable's air handler (its body is in the skin). */
function airHandlers(b: LevelBuilder) {
  for (const { wall: w, s, y } of AHUS) {
    const off = (d: number) => AHU_OFF + d, h = y - HALL_FLOOR;
    for (const r of [1.05, 2.0, AHU_R - 0.05]) {
      const ring = new THREE.TorusGeometry(r, 0.03, 6, 48);
      b.geo(STEEL, ring.applyMatrix4(frameAt(w, s, off(1.72), y)));
    }
    for (let k = 0; k < 8; k++) {
      const a = k * Math.PI / 4, c = Math.cos(a), sn = Math.sin(a);
      b.geo(STEEL, rod(local(w, s + c * 0.95, off(1.72), h + sn * 0.95), local(w, s + c * (AHU_R - 0.05), off(1.72), h + sn * (AHU_R - 0.05)), 0.025, 6));
    }
    // The standby ring: the only light it shows, low and cold.
    b.glow(new THREE.TorusGeometry(AHU_R + 0.14, 0.035, 6, 64).applyMatrix4(frameAt(w, s, off(1.66), y)), COLD, 1.5);
    hallIceCluster(b, local(w, s - 2, off(1.4), h - 2.75), local(w, s + 2, off(1.4), h - 2.75), w.code.charCodeAt(0) * 13, 0.95);
    // Two floods on brackets over the unit light its face for the maintenance crews; they still glow on standby.
    for (const dx of [-2.2, 2.2]) {
      box(b, STEEL, [0.12, 0.12, 1.5], local(w, s + dx, AHU_OFF + 0.75, h + AHU_R + 1.15), 0.01, yawOf(w));
      lightFixture(b, { at: local(w, s + dx, AHU_OFF + 1.45, h + AHU_R + 1.0), face: [w.inward.x * 0.45, -0.89, w.inward.y * 0.45],
        along: [w.along.x, 0, w.along.y], size: [0.7, 0.24], housing: STEEL, emit: (g) => b.glow(g, COLD, 1.5),
        lamp: [COLD, 95, 16] });
    }
    // Two supply ducts run along the gable from the unit's flanks to the vault's main ducts.
    for (const dir of [-1, 1]) {
      const zEnd = dir < 0 ? -131.8 : -90.8, sEnd = w.along.dot(v2(0, zEnd - w.a.y));
      const s1 = THREE.MathUtils.clamp(sEnd, 0.6, w.length - 0.6), s0 = s + dir * (AHU_R + 0.25);
      if ((s1 - s0) * dir < 0.5) continue;
      for (const lift of [0, 0.58]) {
        const yd = h + 0.35 + lift * 0.5;
        b.geo(SAGE, rod(local(w, s0, 0.85, yd), local(w, s1, 0.85, yd), 0.26, 12));
        b.geo(SAGE, rod(local(w, s1, 0.85, yd), local(w, s1, 0.85 + 0.6 + lift, yd + 0.6), 0.26, 12));
        for (const sf of [s0 + dir * 0.1, s1 - dir * 0.3]) b.geo(DARK, rod(local(w, sf - 0.05, 0.85, yd), local(w, sf + 0.05, 0.85, yd), 0.31, 12));
      }
      for (let sb = s0 + dir * 1.5; (s1 - sb) * dir > 0.8; sb += dir * 3) box(b, STEEL, [0.1, 1.2, 1.3], local(w, sb, 0.6, h + 0.6), 0.01, yawOf(w));
    }
  }
}

/** Uplights on the deck ledger wash the cladding: a visible fixture under every lit patch of wall. */
function wallWash(b: LevelBuilder) {
  for (const w of WALLS) {
    if (!w.deck || w.code === 'N') continue;
    const bays = [0, ...w.frames, w.length];
    for (let i = 1; i < bays.length; i += 2) {
      const s = (bays[i - 1]! + bays[i]!) / 2;
      if (blocked(w, s - 1, s + 1, 4, 6)) continue;
      lightFixture(b, { at: local(w, s, OFF.clad + 0.16, LEDGER + 0.13), face: [0, 1, 0], along: [w.along.x, 0, w.along.y], size: [1.1, 0.12],
        housing: STEEL, emit: (g) => b.glow(g, COLD, 1.5), lamp: i % 4 === 1 ? [COLD, 30, 12] : undefined });
    }
  }
}

/** The way in from the nursery: low, dim and quiet, so the hall still opens up at its mouth. Washable liner panels
 * behind a cart rail, insulated cladding above, portal frames, and the hall's feed and return lines leading you on. */
export function buildPassageWalls(b: LevelBuilder, x0: number, zMid: number, zMouth: number, height: number) {
  const wall = (code: string, ax: number, az: number, length: number, inward: THREE.Vector2): Wall => ({
    name: `passage ${code}`, code, a: v2(ax, az), length, along: v2(-inward.y, inward.x), inward, openings: [], frames: [], deck: false,
  });
  const west = 55.5, east = 59.5, near = zMid + 2, far = zMouth - 2;
  const list = [
    wall('west', west, far, zMid - 2 - far, v2(1, 0)),
    wall('east', east, near, near - (zMouth + 2), v2(-1, 0)),
    wall('south', x0 + 1.2, near, east - x0 - 1.2, v2(0, -1)),
    wall('stub', west, zMid - 2, west - x0 - 1.2, v2(0, 1)),
    wall('end', 60, far, 60 - west, v2(0, 1)),
  ];
  const roof: Roof = () => HALL_FLOOR + height + 0.05;
  for (const [n, w] of list.entries()) {
    const yaw = yawOf(w), mid = w.length / 2;
    box(b, DARK, [w.length, 0.22, 0.07], local(w, mid, 0.045, 0.11), 0.01, yaw);
    const bays = Math.max(1, Math.round(w.length / 1.2)), pw = w.length / bays;
    for (let i = 0; i < bays; i++) box(b, SAGE, [pw - 0.03, 1.01, 0.04], local(w, (i + 0.5) * pw, 0.035, 0.835), 0.01, yaw);
    // The cart rail, scuffed steel on brackets.
    b.geo(STEEL, rod(local(w, 0.1, 0.13, 1.44), local(w, w.length - 0.1, 0.13, 1.44), 0.045, 8));
    for (let s = 0.5; s < w.length; s += 1.2) box(b, DARK, [0.07, 0.1, 0.12], local(w, s, 0.07, 1.44), 0.01, yaw);
    b.geo(CLAD, cladding(w, 0, w.length, 1.5, height, roof, n), { nativeUV: true, castShadow: false });
  }
  // Portal frames down the long run and across the first leg.
  const frame = (w: Wall, s: number) => {
    box(b, DARK, [0.2, height, 0.16], local(w, s, 0.08, height / 2), 0.015, yawOf(w));
    box(b, STEEL, [0.3, height - 0.1, 0.025], local(w, s, 0.172, height / 2), 0.008, yawOf(w));
    box(b, STEEL, [0.36, 0.05, 0.3], local(w, s, 0.13, 0.025), 0.008, yawOf(w));
  };
  const [long, opposite] = [list[0]!, list[1]!];
  for (const z of [-90.4, -93.0, -95.6]) {
    frame(long, long.along.y * (z - long.a.y));
    frame(opposite, opposite.along.y * (z - opposite.a.y));
    box(b, DARK, [east - west - 0.3, 0.2, 0.2], [(east + west) / 2, HALL_FLOOR + height - 0.1, z], 0.015);
    box(b, STEEL, [east - west - 0.34, 0.025, 0.3], [(east + west) / 2, HALL_FLOOR + height - 0.21, z], 0.008);
  }
  // Feed, return and cable tray turn the corner overhead, all the way to the hall's service band.
  const lines: [mat: string, r: number, inset: number, y: number][] = [[SILVER, 0.07, 0.34, 2.78], [STEEL, 0.09, 0.56, 2.76]];
  for (const [mat, r, inset, y] of lines) {
    const pts: V3[] = [[x0 + 1.2, HALL_FLOOR + y, near - inset], [east - inset, HALL_FLOOR + y, near - inset],
      [east - inset, HALL_FLOOR + y, zMouth + 2.1]];
    for (let i = 1; i < pts.length; i++) b.geo(mat, rod(pts[i - 1]!, pts[i]!, r, 10));
    b.geo(mat, new THREE.SphereGeometry(r * 1.25, 12, 8).translate(...pts[1]!));
    for (const z of [-87.6, -91.7, -94.3, -97.1]) b.geo(DARK, rod([east - inset, HALL_FLOOR + y, z - 0.05], [east - inset, HALL_FLOOR + y, z + 0.05], r + 0.03, 10));
  }
  box(b, DARK, [0.34, 0.05, zMid - 2 - far - 0.3], [west + 0.36, HALL_FLOOR + 2.84, (zMid - 2 + far) / 2], 0.01);
  for (const dx of [0.28, 0.42]) b.geo(DARK, rod([west + dx, HALL_FLOOR + 2.89, far + 0.2], [west + dx, HALL_FLOOR + 2.89, zMid - 2.2], 0.035, 6));
}
