// Cold Storage's floor: dark rubber and resin round the walls, and in the middle a sheet of scraped ice that the freight
// carts have been turning on since before anyone slept.
import * as THREE from 'three';
import type { LevelBuilder } from '../../game/level';
import { refracts } from '../../render/scene-snapshot';
import { scrapedIce, type Track } from '../../render/materials/scraped-ice';
import { CRYO_FLOOR, deck, floorPlan } from '../kit/floor';
import { drift, patch } from '../kit/drift';
import { Part } from '../kit/paint';
import { box, type V3 } from '../kit/shape';
import { FLOODS, inCold } from './cold-light';
import { HALL } from './cold-shell';
import { CRANE_FROST } from './coldstorage-props';

/** Where it's slippery, x0, z0, x1, z1. What you see frays a hand's width past it. */
export const ICE = [28, -90, 40, -72] as const;
/** The thaw on the floor stands under the middle of the thaw on the rail, and spreads as it does, not as far. */
export const FLOOR_MELT = { centre: CRANE_FROST.melt.centre, radius: { value: 0 } };
/** The dock cart's last few rounds: in from the west aisle, about the crane's bay, out to the far tank and back. */
const TRACKS: Track[] = [
  { x: 33.6, z: -81.6, r: 4.4, from: -0.4, to: 4.3, gauge: 0.46 }, { x: 31.2, z: -76.4, r: 3.4, from: 0.9, to: 4.9, gauge: 0.46 },
  { x: 37.2, z: -86.6, r: 3.5, from: -2.6, to: 1.4, gauge: 0.46 }, { x: 25.4, z: -84.6, r: 9.6, from: -0.75, to: 0.5, gauge: 0.5 },
  { x: 40.5, z: -73.2, r: 6.8, from: 1.7, to: 3.3, gauge: 0.5 }, { x: 34.4, z: -97.6, r: 10.4, from: 0.95, to: 2.3, gauge: 0.46 },
];

export function buildColdFloor(b: LevelBuilder) {
  const [x0, z0, x1, z1] = ICE, name = 'cold-deck';
  floorPlan(b, {
    name, outline: HALL, levels: [0], base: 'epoxy', colors: { ...CRYO_FLOOR, composite: 0x2f3440, drain: 0x3b404c },
    zones: [
      { finish: 'rubber', shape: { path: [[22.9, -70.6], [22.9, -91.4]], width: 3.2 }, why: 'The west aisle, where people walk in off the atrium' },
      { finish: 'tread', shape: { rect: [21, -83.2, 23.3, -78.8] }, why: 'Boots are knocked clean here' },
      { finish: 'composite', shape: { rect: [42.9, -94, 47, -68] }, why: 'The stores under the gantry' },
      { finish: 'drain', shape: { band: [-0.62, -0.3], of: [[x0, z0], [x1, z0], [x1, z1], [x0, z1]] }, why: 'What melts runs off the ice into this' },
      { finish: 'tread', shape: { rect: [26.2, -71.9, 28.1, -68.4] }, why: 'The foot of the ramp' },
    ],
    lines: [[[27.1, -90.9], [27.1, -72.5]], [[41.0, -91.1], [41.0, -72.5]]],
    traffic: [{ path: [[21, -81], [27, -81]], width: 2.2 }, { path: [[23, -88], [23, -73], [28, -70.2]], width: 1.6 }, { path: [[41.8, -92], [41.8, -72]], width: 1.4 }],
    wet: { film: 0.3, rough: 0.3 },
  });
  deck(b, name, HALL, 0);
  sill(b);
  ice(b);
  inCold(b, () => frost(b));
}

/** The gap under the door: the atrium's floor stops at its own threshold. */
function sill(b: LevelBuilder) {
  const p = new Part(); p.add('stainless', box(0.6, 0.02, 3.06, 0.006, { open: ['-y'] }).translate(21.3, 0.004, -81), { frost: 0.12 }); p.place(b, [0, 0, 0]);
}

function ice(b: LevelBuilder) {
  const [x0, z0, x1, z1] = ICE, xs = [x0 - 0.9, x0 - 0.25, x0 + 0.1, (x0 + x1) / 2, x1 - 0.1, x1 + 0.25, x1 + 0.9], zs = [z0 - 0.9, z0 - 0.25, z0 + 0.1, (z0 + z1) / 2, z1 - 0.1, z1 + 0.1, z1 + 0.24];
  const pos: number[] = [], up: number[] = [], uv: number[] = [], index: number[] = [];
  const high = (x: number, z: number) => { const d = Math.max(x0 - x, x - x1, z0 - z, z - z1); return d <= -0.05 ? 0.06 : d < 0.4 ? 0.036 : 0.012; };
  for (const z of zs) for (const x of xs) { pos.push(x, high(x, z), z); up.push(0, 1, 0); uv.push(x, z); }
  for (let j = 0; j < 6; j++) for (let i = 0; i < 6; i++) { const a = j * 7 + i; index.push(a, a + 7, a + 1, a + 1, a + 7, a + 8); }
  const g = new THREE.BufferGeometry().setIndex(index);
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(up, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  const mesh = refracts(new THREE.Mesh(g, scrapedIce({ sheet: ICE, tracks: TRACKS, melt: FLOOR_MELT, lamps: FLOODS })), 0);
  mesh.name = 'Scraped ice';
  b.live(mesh, [34, 1, -81], () => { FLOOR_MELT.radius.value = CRANE_FROST.melt.radius.value * 0.68; });
}

/** Dry snow in the corners where nobody drives, and blown thin across the aisles. */
function frost(b: LevelBuilder) {
  const p = new Part(), run = (a: V3, c: V3, out: V3, reach: number, seed: number) => {
    const L = Math.hypot(c[0] - a[0], c[2] - a[2]), n = Math.max(2, Math.round(L / 0.3));
    drift(p, Array.from({ length: n + 1 }, (_, i): V3 => [a[0] + (c[0] - a[0]) * i / n, 0, a[2] + (c[2] - a[2]) * i / n]), () => out, { reach, height: 0.07, seed });
  };
  run([25, 0, -93.9], [47, 0, -93.9], [0, 0, 1], 1.5, 3); run([47, 0, -94], [47, 0, -68], [-1, 0, 0], 0.9, 5);
  run([21, 0, -90], [21, 0, -83], [1, 0, 0], 0.9, 7); run([21, 0, -79], [21, 0, -72], [1, 0, 0], 0.9, 9);
  run([25, 0, -94], [21, 0, -90], [0.7, 0, 0.7], 1.2, 11); run([21, 0, -72], [25, 0, -68], [0.7, 0, -0.7], 1.2, 13);
  for (const [x, z, rx, rz, s] of [[24.6, -87.2, 1.5, 1.1, 1], [25.4, -74.4, 1.2, 1.6, 2], [41.8, -91.6, 1.6, 1.0, 3], [34, -92.2, 2.4, 0.8, 4], [42.2, -76.2, 0.9, 1.8, 5], [45, -80.4, 1.3, 1.9, 6], [22.6, -77.2, 0.9, 1.3, 7], [28.4, -92.4, 1.7, 0.7, 8]] as const) patch(p, x, 0.004, z, rx, rz, s, 0.5);
  p.place(b, [0, 0, 0]);
}
