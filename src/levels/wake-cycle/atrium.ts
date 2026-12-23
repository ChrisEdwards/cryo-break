// The Grand Atrium (zone C): HALCYON's core hall, the hub every keyed door opens off.
import * as THREE from 'three';
import { plan, cbox, lathe, at, prof, torus } from '../../render/models';
import { LIGHT } from '../../render/lighting';
import * as F from '../../game/furniture';
import { type LevelBuilder, type V3 } from '../../game/level';
import { DECK } from './podbay';
import { buildAtriumOperations } from './atrium-ops';
import { door } from './doors';

/** the hall's centre */
const AC = -81;

export function buildAtrium(b: LevelBuilder) {
  const D = b.data;
  const CY = 0x5fe3f0, AMB = 0xffa030, LB = 0xa9c7ff;
  // ---------------- C. GRAND ATRIUM: HALCYON's core hall, the hub every keyed door opens off ----------------
  // Sunken reactor well (terraced, lit step lips) under the core hologram, bridges from the entry to the core and on to a
  // raised command dais (consoles, holo-table, the amber exit door). Status boards on the walls, radial girders overhead.
  const wellSegments = 144;
  const DIAPHRAGM_R = 5.15; // where the well stairs leave the bridges under 2 m of headroom
  // neon accents are trim, not floodlights: everything emissive in the hall runs at 40% so the hue survives tone mapping
  const dim = (k: number) => k * 0.4;
  D.zones.push({ id: 'C', name: 'GRAND ATRIUM', min: [-20, -3, -101], max: [20, 14, -61], reverb: 'hall', fog: 0x221a16, fogDensity: 0.016, checkpoint: [0, 0, -64], yaw: 0, sees: ['B@dB', 'A@dA', 'D@dCD', 'E@dCE', 'G@dCG'], exposure: 1.15, sky: 0xffd8b0, ground: 0x2a1e14, amb: 0.5 });
  // an octagonal hall under a ribbed dome; at its crown an oculus looks straight out into space over the core
  const OCUL = 4.6;
  const dome = (x: number, z: number) => { const r2 = x * x + (z - AC) ** 2; return r2 < OCUL * OCUL ? 23 : 14 + 5.5 * Math.sqrt(Math.max(0, 1 - r2 / (26 * 26))); };
  const OCT: [number, number][] = [[-16, -61], [16, -61], [20, -65], [20, -97], [16, -101], [-16, -101], [-20, -97], [-20, -65]];
  b.shell(OCT, 0, {
    wall: 'hull', floor: 'floor', ceil: 'hullDark', ceilAt: dome, res: 0.5, ribs: 5, noFloor: true, panels: ['vent', 'padded', 'hullDark', 'vent', 'paintTeal'], wainscot: 'hullDark', stains: 18,
    open: [{ at: [0, -61], w: 3, h: 3.5 }, { at: [0, -101], w: 3, h: 3.5, y0: 1.2 }, { at: [-20, AC], w: 3, h: 3.5 }, { at: [20, AC], w: 3, h: 3.5 }] });
  for (let k = 0; k < 16; k++) { const a = (k / 16) * Math.PI * 2, R = k % 2 ? 23 : 27; b.ceilingRib(dome, [Math.cos(a) * (OCUL + 0.6), AC + Math.sin(a) * (OCUL + 0.6)], [Math.cos(a) * R, AC + Math.sin(a) * R], 0.4, 0.5, 'hullDark', 0.5); }
  for (const R of [9, 15]) for (let k = 0; k < 48; k++) { const a0 = (k / 48) * Math.PI * 2, a1 = ((k + 1) / 48) * Math.PI * 2; b.ceilingRib(dome, [Math.cos(a0) * R, AC + Math.sin(a0) * R], [Math.cos(a1) * R, AC + Math.sin(a1) * R], 0.3, 0.3, 'steel', 2); }
  // the oculus: a steel collar, a window frame, and the sky beyond (stars only: it faces away from Earth)
  b.geo('steel', at(torus(OCUL + 0.15, 0.3, 10, 64), 0, dome(OCUL + 0.5, AC) - 0.1, AC, Math.PI / 2));
  for (let k = 0; k < 6; k++) b.geo('hullDark', at(cbox(OCUL * 2.05, 0.18, 0.14, 0.02), 0, 22.6, AC, 0, (k / 6) * Math.PI));
  { const g = new THREE.CircleGeometry(OCUL + 0.4, 48); g.rotateX(Math.PI / 2); g.translate(0, 22.85, AC); b.raw('sky', g); }
  b.lamp([0, 22, AC], 0xbfd4ff, 260, 30, { spot: { dir: [0, -1, 0], angle: 0.2, len: 22, beam: 0.12, motes: true }, seed: 3 }); // cold light down through the oculus
  // main deck (y 0) with the well cut out of it
  {
    const sh = new THREE.Shape(); OCT.forEach(([x, z], i) => (i ? sh.lineTo(x, -z) : sh.moveTo(x, -z))); sh.closePath();
    const hole = new THREE.Path(); hole.absarc(0, -AC, 11, 0, Math.PI * 2, true); sh.holes.push(hole);
    const g = new THREE.ExtrudeGeometry(sh, { depth: 0.5, bevelEnabled: false, curveSegments: wellSegments / 2 });
    g.rotateX(-Math.PI / 2); g.translate(0, -0.5, 0);
    b.solid('floor', g);
  }
  // deck finishes: rubber walkways from each door to the well rim, painted service bays in the corners, grime
  for (const sg of [-1, 1]) b.floorInset([Math.min(sg * 11.6, sg * 19.6), AC - 1.1], [Math.max(sg * 11.6, sg * 19.6), AC + 1.1], 0, 'rubberTile', null);
  b.floorInset([-1.1, -69.8], [1.1, -61.4], 0, 'rubberTile', null);
  b.floorInset([-19.4, -71], [-15.2, -66.2], 0, 'deckPaint'); b.floorInset([15.2, -71], [19.4, -66.2], 0, 'deckPaint');
  b.floorInset([-19.4, -96.5], [-15.6, -84], 0, 'deckPaint'); b.floorInset([15.6, -96.5], [19.4, -84], 0, 'deckPaint');
  for (const [x, z, k, sz, r] of [[-6, -66, 'decalOil', 1.8, 0.3], [9, -69, 'decalScuff', 3, 1], [-14, -78, 'decalScuff', 3.5, 2], [13, -90, 'decalOil', 1.4, 2.2], [-16, -92, 'decalLeak', 2, 0.6], [4, -62.5, 'decalScuff', 2.6, 0.2]] as const) b.decal(k, [x, 0.012, z], 'y', sz, sz * 0.8, r);
  // Shallow treads over one continuous incline. The collider meets the deck and well floor flush
  // and rises over the stair nosings, so players can run up from any angle with no autostep stalls.
  b.physics.addStaticTrimesh(at(lathe([[11, 0], [5, -2.4], [0, -2.4]], wellSegments), 0, 0, AC));
  for (let k = 0; k < 12; k++) {
    const r = 11 - k * 0.5, top = -0.2 * k, tread = top - 0.2;
    b.geo('gunmetal', at(lathe([[r, top], [r, tread]], wellSegments), 0, 0, AC));
    b.geo(k % 4 === 0 ? 'deckPaint' : 'medGrip', at(lathe([[r, tread], [r - 0.5, tread]], wellSegments), 0, 0, AC));
    b.geo('steel', at(lathe([[r - 0.5, tread + 0.006], [r - 0.555, tread + 0.006]], wellSegments), 0, 0, AC));
    if (k % 2 !== 0) continue;
    for (let side = 0; side < 4; side++) {
      const angle = side * Math.PI / 2 - 0.36;
      b.glow(at(lathe([[r - 0.008, top - 0.06], [r - 0.008, top - 0.09]], 20, angle, 0.72), 0, 0, AC), LIGHT.halogen, 1.1);
    }
  }
  b.geo('floor', at(lathe([[5, -2.4], [0, -2.4]], wellSegments), 0, 0, AC));
  // energy channels radiating across the well floor into the core
  for (let k = 0; k < 8; k++) { const a = (k + 0.5) * Math.PI / 4; b.glow(at(cbox(2.9, 0.03, 0.1, 0.01), Math.cos(a) * 4.55, -2.385, AC + Math.sin(a) * 4.55, 0, -a), LB, dim(4)); }
  // core pedestal rising from the well floor, top flush with the bridges
  b.solid('steel', at(lathe([[3.0, -2.4], [3.0, -1.1], [3.35, -0.9], [3.35, -0.12], [3.2, 0], [0, 0]], 64), 0, 0, AC));
  for (let k = 0; k < 20; k++) { const a = (k / 20) * Math.PI * 2; b.geo('hullDark', at(cbox(0.42, 1.15, 0.12, 0.02), Math.cos(a) * 3.12, -1.75, AC + Math.sin(a) * 3.12, 0, -a)); }
  b.glow(at(lathe([[3.365, -0.55], [3.365, -0.42]], 64), 0, 0, AC), LB, dim(4));
  b.glowRing([0, 0, AC], 2.55, 2.85, LB, dim(3)); b.glowRing([0, 0, AC], 1.15, 1.3, LB, dim(4));
  // bridges: entry -> core -> dais. No rails: lit edges, girders below
  const bridge = (z0: number, z1: number, pz: number) => {
    b.box([-1.5, -0.35, z0], [1.5, 0, z1], 'grate');
    b.box([-1.62, -0.7, z0], [-1.42, -0.3, z1], 'steel', false); b.box([1.42, -0.7, z0], [1.62, -0.3, z1], 'steel', false);
    // Under the inner end there's headroom to run round the core on the well floor. Further out the stairs climb to meet
    // the grate: a plated diaphragm closes that wedge, so a body backing under the deck meets a wall, not a ceiling.
    const out = Math.sign((z0 + z1) / 2 - AC), dz = AC + out * DIAPHRAGM_R, rimR = 11 - 0.36 / 0.4;
    const floorAt = (r: number) => -(11 - r) * 0.4;
    b.physics.addStaticHull(new Float32Array([-1.42, 1.42].flatMap((x) => [
      x, floorAt(DIAPHRAGM_R) - 0.05, dz, x, -0.36, dz, x, -0.36, AC + out * rimR, x, floorAt(rimR) - 0.05, AC + out * rimR])));
    const plateY0 = floorAt(DIAPHRAGM_R + 0.04) - 0.02, plateH = -0.36 - plateY0;
    b.geo('hullDark', at(cbox(2.84, plateH, 0.07, 0.012), 0, plateY0 + plateH / 2, dz + out * 0.035));
    for (const x of [-1.05, -0.35, 0.35, 1.05]) b.geo('steel', at(cbox(0.08, plateH - 0.1, 0.05, 0.01), x, plateY0 + plateH / 2, dz - out * 0.01));
    b.geo('hazard', at(cbox(2.7, 0.12, 0.015, 0.004), 0, plateY0 + 0.22, dz - out * 0.035));
    const lip = dz - out * 0.045;
    b.strip([-1.3, -0.52, lip - 0.005], [1.3, -0.47, lip + 0.005], 0xffe0b0, dim(1.6));
    b.strip([-1.64, -0.13, z0], [-1.6, -0.05, z1], 0xffe0b0, dim(2.5)); b.strip([1.6, -0.13, z0], [1.64, -0.05, z1], 0xffe0b0, dim(2.5));
    for (const x of [-1.05, 1.05]) b.column(x, pz, -2.0, -0.35, 0.4, 'steel');
  };
  bridge(-77.95, -70.05, -74.3); bridge(-91.95, -84.05, -87.7);
  // light pylons flanking each bridge end
  for (const [x, z] of [[-3.6, -69.2], [3.6, -69.2], [-3.6, -92.8], [3.6, -92.8]]) {
    b.solid('hullDark', at(lathe([[0.5, 0], [0.5, 0.35], [0.38, 0.5], [0.3, 3.4], [0.42, 3.6], [0.42, 3.9], [0.25, 4.05], [0, 4.05]], 8), x, 0, z), 'hull');
    // bollard lantern: a frosted warm-white band at the top, not a neon tube
    b.glow(at(lathe([[0.425, 3.62], [0.425, 3.88]], 8), x, 0, z), LIGHT.halogen, 1.6);
  }
  // command dais (+1.2) with chamfered front, front stairs, side stairs
  b.solid('floor', plan([[-14, 101], [14, 101], [14, 97], [9, 95], [-9, 95], [-14, 97]], 1.2, 0.04), 'hull');
  const daisStair = (x: number, z: number, yaw: number, width: number) => {
    const run = 1.8, rise = 1.2, steps = 6;
    const pitch = run / steps, riser = rise / steps;
    const place = (g: THREE.BufferGeometry, y: number, forward: number) =>
      at(g, x - Math.sin(yaw) * forward, y, z - Math.cos(yaw) * forward, 0, yaw);
    // A closed wedge meets both landings, including the corners where the side stairs join the dais.
    const hull = place(prof([[0, -0.04], [run, -0.04], [run, rise], [0, 0]], width, 0), 0, 0);
    b.physics.addStaticHull(new Float32Array(hull.getAttribute('position').array));
    const dx = -run * Math.sin(yaw), dz = -run * Math.cos(yaw);
    const wx = Math.abs(Math.cos(yaw) * width / 2), wz = Math.abs(Math.sin(yaw) * width / 2);
    b.surface([x + Math.min(0, dx) - wx, 0, z + Math.min(0, dz) - wz],
      [x + Math.max(0, dx) + wx, rise, z + Math.max(0, dz) + wz], 'grate', 0);
    for (let i = 0; i < steps; i++) {
      const top = i * riser, nose = i * pitch;
      b.geo('gunmetal', place(cbox(width, top + 0.035, pitch, 0.006), (top - 0.035) / 2, nose + pitch / 2));
      b.geo('grate', place(cbox(width - 0.08, 0.024, pitch - 0.03, 0.006), top + 0.008, nose + pitch / 2));
      if (i % 2 === 0) continue;
      for (const lateral of [-width / 2 + 0.21, width / 2 - 0.21]) {
        const lens = at(cbox(0.23, 0.035, 0.018, 0.006), lateral, 0, 0);
        b.glow(place(lens, top - 0.046, nose - 0.006), LIGHT.halogen, 1.25);
      }
    }
  };
  b.strip([-9, 0.95, -94.97], [-3.02, 1.03, -94.9], AMB, dim(4));
  b.strip([3.02, 0.95, -94.97], [9, 1.03, -94.9], AMB, dim(4));
  for (const sg of [-1, 1]) {
    b.glow(at(cbox(5.39, 0.08, 0.06, 0.01), sg * 11.5, 0.99, -95.98, 0, sg * 0.3805), AMB, dim(4));
    daisStair(sg * 15.8, -98, sg * Math.PI / 2, 2);
  }
  for (let x = -8.25; x <= 8.3; x += 1.5) if (Math.abs(x) > 3.3) b.geo('steel', at(cbox(0.12, 1.0, 0.08, 0.02), x, 0.55, -94.96));
  daisStair(0, -93.2, 0, 6);
  // planning table at the front of the dais: a slab console projecting a flat holographic plan of the deck
  b.box([-1.25, 1.2, -98.35], [1.25, 1.95, -96.85], 'hullDark', true, 0.04);
  b.box([-1.35, 1.95, -98.45], [1.35, 2.05, -96.75], 'steel', true, 0.02);
  b.strip([-1.2, 2.051, -98.3], [1.2, 2.056, -96.9], 0x203850, 0.6); // projector glass
  for (const x of [-1.32, 1.32]) b.strip([x - 0.015, 1.97, -98.4], [x + 0.015, 2.03, -96.8], LB, dim(3));
  D.screens.push({ kind: 'holo', pos: [0, 2.45, -97.8], w: 2.3, h: 1.4, yaw: 0 });
  // catwalk ring at +6
  const cw = (min: V3, max: V3) => { b.box(min, max, 'grate'); };
  { // catwalk ring: the hall's plan with the deck's rectangle cut out
    const sh = new THREE.Shape(); OCT.forEach(([x, z], i) => (i ? sh.lineTo(x, -z) : sh.moveTo(x, -z))); sh.closePath();
    const hole = new THREE.Path(); hole.moveTo(-17, 64); hole.lineTo(-17, 98); hole.lineTo(17, 98); hole.lineTo(17, 64); hole.closePath(); sh.holes.push(hole);
    const g = new THREE.ExtrudeGeometry(sh, { depth: 0.3, bevelEnabled: false }); g.rotateX(-Math.PI / 2); g.translate(0, 5.7, 0);
    b.solid('grate', g); void cw;
  }
  const rail = (min: V3, max: V3) => { b.box(min, max, 'steel'); b.strip([min[0], max[1], min[2]], [max[0], max[1] + 0.04, max[2]], 0xffb040, dim(1.2)); };
  rail([-14, 6, -64.08], [14, 7.05, -63.92]); rail([-17, 6, -98.08], [17, 7.05, -97.92]);
  rail([-17.08, 6, -98], [-16.92, 7.05, -64]); rail([16.92, 6, -98], [17.08, 7.05, -64]);
  for (const x of [-18.5, 18.5]) for (let z = -95; z < -60; z += 10) b.column(x, z, 0, 5.7, 0.5, 'steel');
  for (let x = -15; x <= 15; x += 10) { b.column(x, -62.5, 0, 5.7, 0.5, 'steel', Math.PI / 2); b.column(x, -99.5, 0, 5.7, 0.5, 'steel', Math.PI / 2); }
  b.ramp([-15.25, 0, -77], [-15.25, 6, -64], 2.5, 'grate'); b.ramp([15.25, 0, -77], [15.25, 6, -64], 2.5, 'grate');
  // grav lifts (deck -> side catwalks, dais -> north catwalk)
  const lift = (from: V3, to: V3) => b.gravLift(from, to, { color: CY, k: dim(5) });
  lift([-13, 0, -88], [-18.5, 6, -88]); lift([13, 0, -88], [18.5, 6, -88]); lift([-6, 1.2, -96.6], [-6, 6, -99.5]); lift([6, 1.2, -96.6], [6, 6, -99.5]);
  buildAtriumOperations(b);
  for (const sg of [-1, 1]) {
    // sodium wall-packs under the catwalk: warm working light along the side walls
    for (const z of [-71, -91]) b.wallpack(sg * 19.98, 4.9, z, sg * Math.PI / 2, { intensity: 14, dist: 12, flicker: sg > 0 && z === -91 ? 'faulty' : 'hum' });
    // floor guide lines from the side doors to the well rim, and from the entry to the bridge
    b.strip([Math.min(sg * 19.9, sg * 11.05), 0, AC - 1.35], [Math.max(sg * 19.9, sg * 11.05), 0.02, AC - 1.2], CY, dim(1.5));
    b.strip([Math.min(sg * 19.9, sg * 11.05), 0, AC + 1.2], [Math.max(sg * 19.9, sg * 11.05), 0.02, AC + 1.35], CY, dim(1.5));
    b.strip([Math.min(sg * 1.2, sg * 1.35), 0, -70], [Math.max(sg * 1.2, sg * 1.35), 0.02, -61.2], CY, dim(1.5));
  }
  for (const x of [-10, 10]) b.bulb(x, 3.2, -61.02, 0, { intensity: 6, dist: 6 });
  // overhead: radial girders converging on a ring around the core shaft
  b.geo('steel', at(torus(5.6, 0.35, 8, 64), 0, 13.3, AC, Math.PI / 2));
  for (let k = 0; k < 8; k++) {
    const a = k * Math.PI / 4, L = k % 2 ? 25 : 20 / Math.max(Math.abs(Math.cos(a)), Math.abs(Math.sin(a))), mid = (5.6 + L) / 2;
    b.geo('hullDark', at(cbox(L - 5.6, 0.7, 0.45, 0.04), Math.cos(a) * mid, 13.3, AC + Math.sin(a) * mid, 0, -a));
  }
  b.cylinder([0, 13.2, AC], 2.6, 0.8, 'hullDark', false, 40); b.glowRing([0, 13.15, AC], 2.0, 2.45, LB, dim(3));
  // cover on the deck
  const crate = (x: number, z: number, h = 1.2, w = 1.6) => b.crate(x, z, h, w);
  crate(-8, -65.5); crate(8, -66.5, 1.0, 2.0); crate(-12.5, -71, 1.4, 1.4); crate(12.2, -72, 1.0, 1.4); crate(-16, -86, 1.2, 1.6); crate(16, -86, 1.0, 1.6);
  D.canisters.push([4.6, -2.4, AC], [-4.6, -2.4, AC]);
  // lighting: lavender core, cyan well uplights, red-orange dais, cool ceiling, warm sides
  // lighting: mercury high-bays hang from the girders and cut visible shafts through the haze; halogen floods on the
  // catwalk rake the core; the AI's own lavender glow comes up out of the well; tungsten work light on the dais
  for (const [x, z] of [[-10, -70.8], [10, -70.8], [-10, -91.2], [10, -91.2]]) b.highbay(x, dome(x, z), z, dome(x, z) - 11.8, { intensity: 520, angle: 0.42, beam: 0.13, flicker: x > 0 && z < -90 ? 'faulty' : 'hum' });
  b.flood([-16.5, 7.4, -63.5], [0.75, -0.42, -0.5], { intensity: 420, angle: 0.22, len: 18, beam: 0.1, mount: 6 });
  b.flood([16.5, 7.4, -98.5], [-0.75, -0.42, 0.5], { intensity: 420, angle: 0.22, len: 18, beam: 0.1, mount: 6 });
  b.lamp([0, 9, AC], LB, 32, 22, { flicker: 'breathe', seed: 2 }); b.lamp([-6.5, -1.3, AC], LB, 9, 9); b.lamp([6.5, -1.3, AC], LB, 9, 9);
  b.lamp([0, 4, -98], LIGHT.tungsten, 14, 11);
  b.pipe([-19.5, 12.5, -65.6], [-19.5, 12.5, -96.4], 0.4, 'pipe'); b.pipe([19.5, 12.0, -65.6], [19.5, 12.0, -96.4], 0.3, 'pipe');
  D.waves.push({ id: 'atriumIntro', trigger: 'enter_C', onDone: 'atrium_clear', waves: [[{ type: 'wasp', pos: [-6, 4, -80] }, { type: 'wasp', pos: [6, 5, -84] }, { type: 'bulwark', pos: [-3, 1.2, -98] }]] });
  D.triggers.push({ id: 'enter_C', min: [-20, 0, -70], max: [20, 8, -61], once: true });
  // The Cold Storage threshold gives the quiet warning its own beat ahead of the original atrium trigger.
  D.triggers.push({ id: 'cold_return', min: [19, -0.5, -83], max: [26.5, 4, -79], once: true });
  D.triggers.push({ id: 'lockdown', min: [-14, -3, -95], max: [14, 8, -66], once: true });
  D.waves.push({ id: 'purge', trigger: 'lockdown_go', onDone: 'purge_done', arrive: true, waves: [
    [{ type: 'wasp', pos: [-10, 11, -75] }, { type: 'wasp', pos: [10, 11, -75] }, { type: 'wasp', pos: [-10, 11, -88] }, { type: 'wasp', pos: [10, 11, -88] }, { type: 'wasp', pos: [0, 12, -70] }, { type: 'wasp', pos: [0, 12, -94] }],
    [{ type: 'bulwark', pos: [-12, 0, -95] }, { type: 'bulwark', pos: [12, 0, -95] }, { type: 'strider', pos: [0, 6, -99.5] }, { type: 'wasp', pos: [0, 10, -66] }],
    [{ type: 'prime', pos: [0, 0, -65.5] }],
  ] });

  door(b, 'dCD', [-20.5, 0, AC], 'z', { window: true });
  door(b, 'dCE', [20.5, 0, AC], 'z', { card: 'cyan' });
  door(b, 'dCG', [0, 1.2, -101.5], 'x', { card: 'amber', lockedUntil: 'purge_done' });
}

export function dressAtrium(b: LevelBuilder) {
  // C. security desk facing the entrance, benches, signs
  F.terminal(b, -4.6, 0, -64.2, Math.PI, ['map', 'fault'], { chair: 'pushed' });
  F.bench(b, -19.3, 0, -80, -Math.PI / 2); F.bench(b, 19.3, 0, -71, Math.PI / 2);
  // the dais watch's hull monitors, either side of the amber door: in view the whole time you fight toward the dais
  for (const sg of [-1, 1]) F.hullMonitor(b, sg * 3.45, 1.2 + 2.15, -101, Math.PI, 1.5, DECK, { conduit: 0.45 });
  F.sign(b, -19.98, 2.6, AC - 3.1, -Math.PI / 2, 'medDeck', 1.2); F.sign(b, 19.98, 2.6, AC + 3.1, Math.PI / 2, 'coldStore', 1.2);
  F.sign(b, -6, 2.4, -61.02, 0, 'poster', 1.0); F.sign(b, 6, 2.4, -61.02, 0, 'deck2', 0.8);
  // PURPOSE: the atrium was the crew's commons, with a hydroponic garden under magenta grow-lights along the south wall
  F.planter(b, -10, 0, -62.1, 0, 7.6, 5.7, 2); F.planter(b, 10, 0, -62.1, 0, 7.6, 5.7, 5);
}
