// The Grand Atrium (zone C): HALCYON's core hall, the hub every keyed door opens off.
import * as THREE from 'three';
import { plan, cbox, lathe, at, prof, torus } from '../../render/models';
import { LIGHT } from '../../render/lighting';
import * as F from '../../game/furniture';
import { type LevelBuilder, type V3 } from '../../game/level';
import { DECK } from './podbay';
import { collidersOnly, Part } from '../kit/paint';
import { turn } from '../kit/shape';
import { buildDrum, CORNICE, CROWN, drumCollider, stayAt } from './atrium-drum';
import { buildDeck, liftPlate, OCT } from './atrium-deck';
import { buildFittings, transitCase, WEST_BENCH } from './atrium-fittings';
import { HALL_RING, inHall } from './atrium-light';
import { buildAtriumOperations, buildVaultBoard } from './atrium-ops';
import { door } from './doors';

/** the hall's centre */
const AC = -81;

export function buildAtrium(b: LevelBuilder) {
  const D = b.data;
  const CY = 0x5fe3f0, AMB = 0xffa030, LB = 0xa9c7ff;
  // ---------------- C. GRAND ATRIUM: HALCYON's core hall, the hub every keyed door opens off ----------------
  // Sunken reactor well (terraced, lit step lips) under the core hologram, bridges from the entry to the core and on to a
  // raised command dais (consoles, holo-table, the amber exit door). Status boards on the walls, radial girders overhead.
  // neon accents are trim, not floodlights: everything emissive in the hall runs at 40% so the hue survives tone mapping
  const dim = (k: number) => k * 0.4;
  D.zones.push({ id: 'C', name: 'GRAND ATRIUM', min: [-20, -3, -101], max: [20, 14, -61], reverb: 'hall', fog: 0x0c101c, fogDensity: 0.011, checkpoint: [0, 0, -64], yaw: 0, sees: ['B@dB', 'A@dA', 'D@dCD', 'E@dCE', 'G@dCG'], exposure: 1.15, sky: 0xd6dcec, ground: 0x22263a, amb: 0.6 });
  // The octagon stops you; the drum and the dome over it stop shots. What you see of them is atrium-drum.ts.
  collidersOnly(b, () => b.shell(OCT, 0, {
    wall: 'hull', floor: 'floor', ceil: 'hullDark', ceilAt: () => CORNICE, ceilSkip: () => true, wallTop: CORNICE, noFloor: true,
    open: [{ at: [0, -61], w: 3, h: 3.5 }, { at: [0, -101], w: 3, h: 3.5, y0: 1.2 }, { at: [-20, AC], w: 3, h: 3.5 }, { at: [20, AC], w: 3, h: 3.5 }] }));
  drumCollider(b);
  inHall(b, () => buildDrum(b));
  b.lamp([0, CROWN - 0.5, AC], 0xbfd4ff, 420, 32, { spot: { dir: [0, -1, 0], angle: 0.2, len: 25, beam: 0.05, motes: true }, seed: 3 }); // starlight down through the window
  // Everything you walk on: colliders here, and what you see of it in atrium-deck.ts.
  inHall(b, () => buildDeck(b));
  collidersOnly(b, () => buildFootings(b));
  // Her light: the rings on her pedestal and the channels that feed it.
  for (let k = 0; k < 8; k++) { const a = (k + 0.5) * Math.PI / 4; b.glow(at(cbox(2.9, 0.03, 0.1, 0.01), Math.cos(a) * 4.55, -2.385, AC + Math.sin(a) * 4.55, 0, -a), LB, dim(4)); }
  b.glow(at(lathe([[3.365, -0.55], [3.365, -0.42]], 64), 0, 0, AC), LB, dim(4));
  b.glowRing([0, 0, AC], 2.55, 2.85, LB, dim(3)); b.glowRing([0, 0, AC], 1.15, 1.3, LB, dim(4));
  D.screens.push({ kind: 'holo', pos: [0, 2.45, -97.8], w: 2.3, h: 1.4, yaw: 0 });
  // The shorter dais throws clear the north rail on the way up. Aiming at -99.5 lands on the rail.
  for (const [from, to] of [[[-13, 0, -88], [-18.5, 6, -88]], [[13, 0, -88], [18.5, 6, -88]], [[-6, 1.2, -96.6], [-6, 6, -99.05]], [[6, 1.2, -96.6], [6, 6, -99.05]]] as [V3, V3][]) {
    collidersOnly(b, () => b.gravLift(from, to, { color: CY, k: dim(5) }));
    inHall(b, () => liftPlate(from, to).place(b, from));
  }
  buildVaultBoard(b);
  inHall(b, () => { buildAtriumOperations(b); buildFittings(b); });
  // working light under the walk, from the small lamps in its soffit
  for (const sg of [-1, 1]) for (const z of [-71, -91]) b.lamp([sg * 18.2, 4.7, z], 0xdfe7ff, 17, 13, { flicker: sg > 0 && z === -91 ? 'faulty' : 'hum', seed: sg * 4 + z });
  for (const x of [-10, 10]) b.lamp([x, 4.6, -63.2], 0xdfe7ff, 13, 11, { flicker: 'hum', seed: x });
  b.glowRing([0, 13.15, AC], 2.0, 2.45, LB, dim(3)); // her ring: atrium-drum.ts hangs it
  // cover on the deck
  const crate = (x: number, z: number, h = 1.2, w = 1.6) => { collidersOnly(b, () => b.crate(x, z, h, w)); inHall(b, () => transitCase(w, h, x + z).place(b, [x, 0, z])); };
  crate(-8, -65.5); crate(8, -66.5, 1.0, 2.0); crate(-12.5, -71, 1.4, 1.4); crate(12.2, -72, 1.0, 1.4); crate(-16, -86, 1.2, 1.6); crate(16, -86, 1.0, 1.6);
  D.canisters.push([4.6, -2.4, AC], [-4.6, -2.4, AC]);
  // lighting: lavender core, cyan well uplights, red-orange dais, cool ceiling, warm sides
  // lighting: mercury high-bays hang from the girders and cut visible shafts through the haze; halogen floods on the
  // catwalk rake the core; the AI's own lavender glow comes up out of the well; tungsten work light on the dais
  for (const i of [1, 4, 6, 9]) {
    const [x, y, z] = stayAt(i, 14.3), drop = y - 11.8;
    b.highbay(x, y, z, drop, { color: 0xd9e4ff, intensity: 460, angle: 0.4, beam: 0.05, flicker: i === 9 ? 'faulty' : 'hum' });
    // The same lamp in the hall's own metal: one draw, and its lens.
    const pendant = b.pendants.at(-1)!, shade = new Part();
    shade.add('stainless', turn([[0.02, -drop + 0.3], [0.02, 0]], 8), {}).add('pearl', turn([[0.4, -drop - 0.36], [0.47, -drop - 0.42], [0.46, -drop - 0.34], [0.36, -drop - 0.12], [0.16, -drop + 0.06], [0.09, -drop + 0.3], [0.03, -drop + 0.34]], 32), {});
    pendant.parts = [[HALL_RING, shade.bake()], pendant.parts.at(-1)!];
  }
  b.lamp([0, 9, AC], LB, 32, 22, { flicker: 'breathe', seed: 2 }); b.lamp([-6.5, -1.3, AC], LB, 9, 9); b.lamp([6.5, -1.3, AC], LB, 9, 9);
  b.lamp([0, 4, -98], LIGHT.tungsten, 14, 11);
  D.waves.push({ id: 'atriumIntro', trigger: 'enter_C', onDone: 'atrium_clear', waves: [[{ type: 'wasp', pos: [-6, 4, -80] }, { type: 'wasp', pos: [6, 5, -84] }, { type: 'bulwark', pos: [-3, 1.2, -98] }]] });
  D.triggers.push({ id: 'enter_C', min: [-20, 0, -70], max: [20, 8, -61], once: true });
  // The quiet warning has its own beat before the strike: it starts as you make for Cold Storage's door with the card. Start it
  // at the door and a sprint is deep in the hall before the alarm, under the walk, where the board can't be read.
  D.triggers.push({ id: 'cold_return', min: [19, -0.5, -86], max: [30, 4, -75], once: true });
  D.triggers.push({ id: 'lockdown', min: [-14, -3, -95], max: [14, 8, -66], once: true });
  D.waves.push({ id: 'purge', trigger: 'lockdown_go', onDone: 'purge_done', arrive: true, waves: [
    [{ type: 'wasp', pos: [-10, 11, -75] }, { type: 'wasp', pos: [10, 11, -75] }, { type: 'wasp', pos: [-10, 11, -88] }, { type: 'wasp', pos: [10, 11, -88] }, { type: 'wasp', pos: [0, 12, -70] }, { type: 'wasp', pos: [0, 12, -94] }],
    [{ type: 'bulwark', pos: [-12, 0, -95] }, { type: 'bulwark', pos: [12, 0, -95] }, { type: 'strider', pos: [0, 6, -99.5] }, { type: 'wasp', pos: [0, 10, -66] }],
    [{ type: 'prime', pos: [0, 0, -65.5] }],
  ] });

  door(b, 'dCD', [-20.5, 0, AC], 'z', { window: true });
  door(b, 'dCE', [20.5, 0, AC], 'z', { card: 'cyan' });
  door(b, 'dCG', [0, 1.2, -101.5], 'x', { card: 'amber', lockedUntil: 'purge_done', dark: true });
}

/** What stops you in the hall below its roof: deck, well, bridges, pylons, dais, walk, ramps. Every number here is a route or
 * a sightline somebody has fought over. */
function buildFootings(b: LevelBuilder) {
  const wellSegments = 144;
  const DIAPHRAGM_R = 5.15; // where the well stairs leave the bridges under 2 m of headroom
  {
    const sh = new THREE.Shape(); OCT.forEach(([x, z], i) => (i ? sh.lineTo(x, -z) : sh.moveTo(x, -z))); sh.closePath();
    const hole = new THREE.Path(); hole.absarc(0, -AC, 11, 0, Math.PI * 2, true); sh.holes.push(hole);
    const g = new THREE.ExtrudeGeometry(sh, { depth: 0.5, bevelEnabled: false, curveSegments: wellSegments / 2 });
    g.rotateX(-Math.PI / 2); g.translate(0, -0.5, 0);
    b.solid('floor', g);
  }
  // what your boots sound like on the three ways to the well
  for (const sg of [-1, 1]) b.floorInset([Math.min(sg * 11.6, sg * 19.6), AC - 1.1], [Math.max(sg * 11.6, sg * 19.6), AC + 1.1], 0, 'rubberTile', null);
  b.floorInset([-1.1, -69.8], [1.1, -61.4], 0, 'rubberTile', null);
  // Shallow treads over one continuous incline. The collider meets the deck and well floor flush
  // and rises over the stair nosings, so players can run up from any angle with no autostep stalls.
  b.physics.addStaticTrimesh(at(lathe([[11, 0], [5, -2.4], [0, -2.4]], wellSegments), 0, 0, AC));
  // core pedestal rising from the well floor, top flush with the bridges
  b.solid('steel', at(lathe([[3.0, -2.4], [3.0, -1.1], [3.35, -0.9], [3.35, -0.12], [3.2, 0], [0, 0]], 64), 0, 0, AC));
  // bridges: entry -> core -> dais. No rails: lit edges, girders below
  const bridge = (z0: number, z1: number, pz: number) => {
    b.box([-1.5, -0.35, z0], [1.5, 0, z1], 'grate');
    // Under the inner end there's headroom to run round the core on the well floor. Further out the stairs climb to meet
    // the grate: a plated diaphragm closes that wedge, so a body backing under the deck meets a wall, not a ceiling.
    const out = Math.sign((z0 + z1) / 2 - AC), dz = AC + out * DIAPHRAGM_R, rimR = 11 - 0.36 / 0.4;
    const floorAt = (r: number) => -(11 - r) * 0.4;
    b.physics.addStaticHull(new Float32Array([-1.42, 1.42].flatMap((x) => [
      x, floorAt(DIAPHRAGM_R) - 0.05, dz, x, -0.36, dz, x, -0.36, AC + out * rimR, x, floorAt(rimR) - 0.05, AC + out * rimR])));
    for (const x of [-1.05, 1.05]) b.column(x, pz, -2.0, -0.35, 0.4, 'steel');
  };
  bridge(-77.95, -70.05, -74.3); bridge(-91.95, -84.05, -87.7);
  // light pylons flanking each bridge end
  for (const [x, z] of [[-3.6, -69.2], [3.6, -69.2], [-3.6, -92.8], [3.6, -92.8]]) {
    b.solid('hullDark', at(lathe([[0.5, 0], [0.5, 0.35], [0.38, 0.5], [0.3, 3.4], [0.42, 3.6], [0.42, 3.9], [0.25, 4.05], [0, 4.05]], 8), x, 0, z), 'hull');
  }
  // command dais (+1.2) with chamfered front, front stairs, side stairs
  b.solid('floor', plan([[-14, 101], [14, 101], [14, 97], [9, 95], [-9, 95], [-14, 97]], 1.2, 0.04), 'hull');
  const daisStair = (x: number, z: number, yaw: number, width: number) => {
    const run = 1.8, rise = 1.2;
    const place = (g: THREE.BufferGeometry, y: number, forward: number) =>
      at(g, x - Math.sin(yaw) * forward, y, z - Math.cos(yaw) * forward, 0, yaw);
    // A closed wedge meets both landings, including the corners where the side stairs join the dais.
    const hull = place(prof([[0, -0.04], [run, -0.04], [run, rise], [0, 0]], width, 0), 0, 0);
    b.physics.addStaticHull(new Float32Array(hull.getAttribute('position').array));
    const dx = -run * Math.sin(yaw), dz = -run * Math.cos(yaw);
    const wx = Math.abs(Math.cos(yaw) * width / 2), wz = Math.abs(Math.sin(yaw) * width / 2);
    b.surface([x + Math.min(0, dx) - wx, 0, z + Math.min(0, dz) - wz],
      [x + Math.max(0, dx) + wx, rise, z + Math.max(0, dz) + wz], 'grate', 0);
  };
  for (const sg of [-1, 1]) daisStair(sg * 15.8, -98, sg * Math.PI / 2, 2);
  daisStair(0, -93.2, 0, 6);
  // planning table at the front of the dais: a slab console projecting a flat holographic plan of the deck
  b.box([-1.25, 1.2, -98.35], [1.25, 1.95, -96.85], 'hullDark', true, 0.04);
  b.box([-1.35, 1.95, -98.45], [1.35, 2.05, -96.75], 'steel', true, 0.02);
  { // catwalk ring: the hall's plan with the deck's rectangle cut out
    const sh = new THREE.Shape(); OCT.forEach(([x, z], i) => (i ? sh.lineTo(x, -z) : sh.moveTo(x, -z))); sh.closePath();
    const hole = new THREE.Path(); hole.moveTo(-17, 64); hole.lineTo(-17, 98); hole.lineTo(17, 98); hole.lineTo(17, 64); hole.closePath(); sh.holes.push(hole);
    const g = new THREE.ExtrudeGeometry(sh, { depth: 0.3, bevelEnabled: false }); g.rotateX(-Math.PI / 2); g.translate(0, 5.7, 0);
    b.solid('grate', g);
  }
  const rail = (min: V3, max: V3) => b.box(min, max, 'steel');
  rail([-14, 6, -64.08], [14, 7.05, -63.92]); rail([-17, 6, -98.08], [17, 7.05, -97.92]);
  rail([-17.08, 6, -98], [-16.92, 7.05, -64]); rail([16.92, 6, -98], [17.08, 7.05, -64]);
  for (const x of [-18.5, 18.5]) for (let z = -95; z < -60; z += 10) b.column(x, z, 0, 5.7, 0.5, 'steel');
  for (let x = -15; x <= 15; x += 10) { b.column(x, -62.5, 0, 5.7, 0.5, 'steel', Math.PI / 2); b.column(x, -99.5, 0, 5.7, 0.5, 'steel', Math.PI / 2); }
  b.ramp([-15.25, 0, -77], [-15.25, 6, -64], 2.5, 'grate'); b.ramp([15.25, 0, -77], [15.25, 6, -64], 2.5, 'grate');
}

export function dressAtrium(b: LevelBuilder) {
  collidersOnly(b, () => { F.bench(b, ...WEST_BENCH, -Math.PI / 2); F.bench(b, 19.3, 0, -71, Math.PI / 2); });
  // the coolant skids along the south wall: waist-high cover, where the crew's planters used to be
  for (const x of [-10, 10]) b.physics_box([x, 0.4, -62.1], [3.8, 0.4, 0.45]);
  // the dais watch's hull monitors, either side of the amber door: in view the whole time you fight toward the dais. No screen
  // changes in the refit, so they keep their own materials.
  for (const sg of [-1, 1]) F.hullMonitor(b, sg * 3.45, 1.2 + 2.15, -101, Math.PI, 1.5, DECK, { conduit: 0.45 });
  inHall(b, () => {
    // security desk facing the entrance
    F.terminal(b, -4.6, 0, -64.2, Math.PI, ['map', 'fault'], { chair: 'pushed' });
    F.sign(b, -19.84, 2.6, AC - 3.1, -Math.PI / 2, 'medDeck', 1.2); F.sign(b, 19.84, 2.6, AC + 3.1, Math.PI / 2, 'coldStore', 1.2);
    F.sign(b, -6, 2.4, -61.22, 0, 'poster', 1.0); F.sign(b, 6, 2.4, -61.22, 0, 'deck2', 0.8);
  });
}
