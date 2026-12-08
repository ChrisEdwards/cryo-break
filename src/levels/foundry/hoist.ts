// A. HOIST HOUSE: where the Spire Lift ends. A machine room on a mezzanine at +8: the car parked in its shaft opening,
// the headframe and the great sheave over it, the winding drum, gearbox and motor on their plinth, brake drums furred
// with eleven years of frost. A grimy angled window looks down on the casting floor. Nobody has been up here in years.
import * as THREE from 'three';
import { at, cbox, cyl, lathe, rod, torus, fins, prof } from '../../render/models';
import { LIGHT } from '../../render/lighting';
import * as F from '../../game/furniture';
import type { LevelBuilder } from '../../game/level';
import { Prop } from '../../game/furniture';
import { HOIST, CAR } from './layout';
import { door, snd, slab, rect } from './kit';
import { ibeam, railing, stair, drum, mcc, chain } from './props';

export function buildHoist(b: LevelBuilder) {
  const D = b.data, Y = HOIST.y;
  D.zones.push({ id: 'A', sees: ['B', 'C'], name: 'HOIST HOUSE', quiet: true, min: [-16, 7.5, -8], max: [6, 21, 8.5], reverb: 'hall', fog: 0x0c141e, fogDensity: 0.022, checkpoint: [-4, Y, 0], yaw: Math.PI / 2, exposure: 1.35, sky: 0x9ab8dc, ground: 0x1c2027, amb: 0.62 });
  D.start = [CAR.x, CAR.y, CAR.z]; D.startYaw = Math.PI / 2;
  b.physics_box([CAR.x, CAR.y - 0.15, CAR.z], [2.5, 0.15, 2.5]); // the car's deck as the level knows it (the live deck sits on top)

  // a pitched machine-room roof, the ridge running east-west over the shaft
  const roof = (x: number, z: number) => { void x; return Y + 10 + 2.6 * Math.max(0, 1 - Math.abs(z) / 8.5); };
  b.shell(HOIST.poly, Y, {
    wall: 'concrete', floor: 'checker', ceil: 'hullDark', ceilAt: roof, noFloor: true, ribs: 3.6, panels: ['castIron2', 'brick3', 'hullDark', 'vent'], wainscot: 'brick3', stains: 14,
    open: [{ at: [-6, 8], w: 3, h: 3.5 }, { at: [-16, -2], w: 8.4, h: 3.6, y0: 1.1 }],
  });
  // floor: oily checker plate with the shaft opening the car sits in, a hazard-striped kerb round it
  slab(b, HOIST.poly, Y, 'checker2', { holes: [rect(-2.62, -2.62, 2.62, 2.62)] });
  for (const [x0, z0, x1, z1] of [[-2.9, -2.9, 2.9, -2.62], [-2.9, 2.62, 2.9, 2.9], [2.62, -2.62, 2.9, 2.62]] as const) b.box([x0, Y, z0], [x1, Y + 0.12, z1], 'hazard');
  b.box([-2.9, Y, -2.9], [-2.62, Y + 0.012, 2.9], 'hazard', false); // the gate sill: flush, so you walk straight out
  for (const s of [-1, 1]) b.box([-3.3, Y - 9, s > 0 ? 2.62 : -3.3], [3.3, Y - 0.5, s > 0 ? 3.3 : -2.62], 'concrete'); // shaft lining below
  b.box([2.62, Y - 9, -2.62], [3.3, Y - 0.5, 2.62], 'concrete'); b.box([-3.3, Y - 9, -2.62], [-2.62, Y - 0.5, 2.62], 'concrete');
  for (let k = 0; k < 9; k++) { const x = -12 + k * 1.5; b.ceilingRib(roof, [x, -8.2], [x, 8.2], 0.28, 0.5, 'hullDark', 0.5); }
  b.ceilingRib(roof, [-16.2, 0], [6.2, 0], 0.4, 0.6, 'hullDark', 0.5);

  // headframe: four columns from the floor to a portal over the shaft, guide rails down the north and south faces
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) b.column(sx * 2.95, sz * 2.95, Y, Y + 10.4, 0.36, 'paintYellow2');
  for (const sz of [-1, 1]) b.geo('paintYellow2', ibeam([-3.2, Y + 10.6, sz * 2.95], [3.2, Y + 10.6, sz * 2.95], 0.55, 0.3));
  for (const sx of [-1, 1]) b.geo('paintYellow2', ibeam([sx * 2.95, Y + 10.6, -3.2], [sx * 2.95, Y + 10.6, 3.2], 0.55, 0.3));
  for (const sz of [-1, 1]) {
    b.geo('steel', at(cbox(0.16, 10, 0.05, 0.01), 0, Y + 5, sz * 2.78)); b.geo('steel', at(cbox(0.05, 10, 0.12, 0.01), 0, Y + 5, sz * 2.84));
    for (let y = Y + 1; y < Y + 10; y += 1.6) b.geo('hullDark', at(cbox(0.6, 0.12, 0.22, 0.02), 0, y, sz * 2.9));
  }
  // diagonal bracing in the headframe's open bays
  for (const sz of [-1, 1]) { b.geo('hullDark', rod([-2.95, Y + 4, sz * 2.95], [2.95, Y + 9.8, sz * 2.95], 0.045, 8)); b.geo('hullDark', rod([2.95, Y + 4, sz * 2.95], [-2.95, Y + 9.8, sz * 2.95], 0.045, 8)); }
  // the sheave: a 3.6 m spoked wheel on bearing blocks atop the portal. Ropes go straight down to the car's hitch
  const SX = 1.8, SY = Y + 11.7;
  {
    const p = new Prop();
    p.add('castIron3', at(lathe([[1.62, -0.22], [1.8, -0.24], [1.82, -0.1], [1.72, 0], [1.82, 0.1], [1.8, 0.24], [1.62, 0.22]], 48), 0, 0, 0, Math.PI / 2));
    p.add('castIron', at(cyl(0.35, 0.5, 20), 0, 0, 0, Math.PI / 2), at(cyl(0.12, 1.5, 12), 0, 0, 0, Math.PI / 2));
    for (let k = 0; k < 8; k++) { const a = (k / 8) * Math.PI * 2; p.add('castIron', rod([Math.cos(a) * 0.3, Math.sin(a) * 0.3, 0], [Math.cos(a) * 1.62, Math.sin(a) * 1.62, 0], 0.07, 8)); }
    for (const s of [-1, 1]) p.add('castIron', at(cbox(0.6, 0.55, 0.4, 0.04), 0, -0.45, s * 0.6), at(cbox(0.9, 0.12, 0.55, 0.02), 0, -0.75, s * 0.6));
    p.place(b, SX, SY, 0, 0);
  }
  for (const z of [-0.18, -0.06, 0.06, 0.18]) {
    b.geo('chain', rod([0, Y + 5.1, z], [0, SY, z], 0.022, 6)); // to the car's hitch
    b.geo('chain', rod([SX * 2, SY, z], [3.5, Y + 2.6, z * 3 - 1], 0.022, 6)); // off the sheave down to the winding drum
    b.geo('chain', at(torus(1.79, 0.022, 4, 32, Math.PI), SX, SY, z));
  }
  // the winding machine on its plinth: motor, gearbox, rope drum, two thruster brakes (frozen solid)
  b.box([3.2, Y, -7.6], [5.9, Y + 0.6, 2.8], 'concrete', true, 0.04);
  b.box([3.15, Y + 0.58, -7.65], [5.95, Y + 0.62, 2.85], 'hazard', false);
  {
    const p = new Prop(), DY = 2.0;
    p.add('castIron2', at(cyl(1.05, 3.0, 40), 0, DY, -1, Math.PI / 2));
    for (const z of [-2.55, 0.55]) p.add('castIron', at(cyl(1.28, 0.12, 40), 0, DY, z, Math.PI / 2));
    for (let k = 0; k < 14; k++) p.add('chain', at(torus(1.08, 0.028, 4, 36), 0, DY, -2.35 + k * 0.1));
    for (const z of [-2.9, 0.9]) p.add('castIron', at(cbox(0.9, 1.6, 0.4, 0.04), 0, 0.8 + 0.6, z), at(cyl(0.3, 0.45, 16), 0, DY, z, Math.PI / 2));
    p.add('heatSteel', at(cyl(0.16, 4.6, 14), 0, DY, -1.1, Math.PI / 2));
    // gearbox: a ribbed casing with an inspection cover
    p.add('castIron2', at(cbox(1.7, 2.1, 1.3, 0.08), 0, 1.15, -3.9), at(cbox(1.8, 0.14, 1.4, 0.03), 0, 1.4, -3.9));
    for (let k = -2; k <= 2; k++) p.add('castIron2', at(cbox(0.06, 1.8, 1.32, 0.01), k * 0.3, 1.1, -3.9));
    p.add('hullDark', at(cbox(0.6, 0.06, 0.5, 0.01), 0, 2.24, -3.9));
    // the DC winding motor: yoke, cooling ribs, commutator end, terminal box, the blower on top
    p.add('hullDark', at(cyl(0.95, 2.3, 32), 0, 1.25, -6.1, Math.PI / 2), at(fins(10, 1.9, 0.08, 0.03, 0.2), 0, 1.25, -6.1, 0, Math.PI / 2, Math.PI / 2));
    p.add('castIron', at(cyl(0.75, 0.2, 28), 0, 1.25, -7.3, Math.PI / 2), at(cbox(0.6, 0.5, 0.4, 0.04), 0.9, 1.5, -6.0));
    p.add('hullDark', at(cyl(0.35, 0.6, 18), 0, 2.4, -6.3), at(cbox(0.75, 0.3, 0.75, 0.04), 0, 2.15, -6.3));
    // brakes: drums and the caliper arms with their thrusters
    for (const z of [1.55, 2.25]) {
      p.add('castIron3~c', at(cyl(0.72, 0.38, 32), 0, DY, z, Math.PI / 2));
      for (const s of [-1, 1]) { p.add('paintYellow2~c', at(cbox(0.14, 1.8, 0.2, 0.02), s * 0.92, 1.15, z)); p.add('castIron~c', at(cbox(0.12, 0.7, 0.36, 0.03), s * 0.8, DY, z)); }
      p.add('paintYellow2~c', rod([-0.92, 0.25, z], [0.92, 0.25, z], 0.05, 8));
      p.add('hullDark~c', at(cyl(0.16, 0.7, 14), 0.95, 0.55, z + 0.3), at(cyl(0.08, 0.5, 10), 0.95, 1.05, z + 0.3));
    }
    p.add('heatSteel', at(cyl(0.12, 1.2, 12), 0, DY, 1.9, Math.PI / 2));
    p.solid([0, 1.4, -2.4], [1.3, 1.4, 5]);
    p.place(b, 4.55, Y + 0.6, 0, 0);
  }
  railing(b, [3.1, Y, -7.6], [3.1, Y, -3.2]); railing(b, [3.1, Y, 3.0], [3.1, Y, 2.85]);
  // control cubicles along the north wall, and the winder's own lectern by the shaft
  mcc(5, false).tint('~c').place(b, -7.6, Y, -7.55, Math.PI);
  F.wallScreen(b, -11.2, Y + 2.2, -7.95, 0, 'shift', 1.1);
  F.sign(b, -3.2, Y + 2.6, -7.97, 0, 'ppe', 1.0);
  F.sign(b, -11.2, Y + 4.4, -7.97, 0, 'deck6', 2.4);
  F.sign(b, 2.6, Y + 9.6, -2.97, 0, 'swl', 0.9);
  {
    const p = new Prop();
    p.add('hullDark', at(prof([[-0.3, 0], [0.3, 0], [0.32, 0.8], [0.05, 1.15], [-0.32, 1.2]], 0.9, 0.02), 0, 0, 0));
    p.add('emi_30ff70_1.2', at(cyl(0.03, 0.02, 8), -0.2, 1.08, -0.08, 0.6)); p.add('emi_ff2b1a_1.6', at(cyl(0.03, 0.02, 8), 0.0, 1.06, -0.06, 0.6));
    p.add('paintYellow', at(cyl(0.06, 0.04, 12), 0.22, 1.02, -0.04, 0.6)); // the emergency stop
    p.add('steel', rod([0.3, 0.95, 0.05], [0.3, 1.3, -0.05], 0.015, 6), at(cyl(0.04, 0.1, 8), 0.3, 1.33, -0.07)); // brake lever
    p.solid([0, 0.6, 0], [0.3, 0.6, 0.45]);
    p.place(b, -4.1, Y, -3.6, -Math.PI / 2 - 0.5);
  }
  // the window over the casting floor: an angled pane, mullions, an observation desk with the crane schedule
  {
    const x = -16.25, z0 = -6.2, z1 = 2.2, y0 = Y + 1.1, y1 = Y + 4.7;
    const g = new THREE.BoxGeometry(0.04, y1 - y0, z1 - z0); g.rotateZ(0.12); g.translate(x, (y0 + y1) / 2, (z0 + z1) / 2); b.geo('glass', g);
    b.physics_box([x, (y0 + y1) / 2, (z0 + z1) / 2], [0.25, (y1 - y0) / 2, (z1 - z0) / 2]);
    for (let z = z0; z <= z1 + 0.01; z += 2.1) b.box([x - 0.2, y0, z - 0.07], [x + 0.2, y1, z + 0.07], 'hullDark', false);
    b.box([x - 0.3, y0 - 0.12, z0], [x + 0.35, y0, z1], 'hullDark'); b.box([x - 0.3, y1, z0], [x + 0.3, y1 + 0.15, z1], 'hullDark', false);
    b.decal('decalStreak', [x + 0.05, y0 + 1.6, -1], '+x', 6, 3.2); b.decal('decalStreak', [x + 0.06, y0 + 1.4, -4.5], '+x', 2.5, 3);
    F.terminal(b, -15.3, Y, -3.2, -Math.PI / 2, ['craneCab', 'thermal'], { chair: 'pushed' });
    F.terminal(b, -15.3, Y, 0.4, -Math.PI / 2, ['mimic'], { chair: false });
  }
  // a crew corner by the door: lockers, a bench, a kettle on a cold heater, a phone that won't ring
  F.lockers(b, -15.7, Y, 3.4, -Math.PI / 2, 4, 1);
  F.bench(b, -12.2, Y, 7.4, 0, 2.4);
  b.box([-9.4, Y, 7.3], [-8.2, Y + 0.9, 7.95], 'hullDark', true, 0.03); b.geo('steel', at(cyl(0.09, 0.2, 12), -8.8, Y + 1.0, 7.6)); b.geo('steel', at(torus(0.06, 0.012, 4, 10, Math.PI), -8.71, Y + 1.04, 7.6, 0, 0, -Math.PI / 2));
  drum('paintYellow2', false).place(b, 1.8, Y, 6.6, 0.4); drum('castIron2', true).place(b, -1.2, Y, 6.9, 1.2);
  F.toolCart(b, -1.4, Y, -6.2, 0.2);
  F.extinguisher(b, -2.6, Y, 7.98, Math.PI);
  // a hoist chain on a beam trolley over the machinery, its block hanging, for lifting motor brushes
  b.geo('hullDark', ibeam([4.55, Y + 9.6, -8], [4.55, Y + 9.6, 2], 0.3, 0.16));
  { const p = new Prop(); chain(p, [0, 0, 0], [0, -4.2, 0], 0.1); p.add('paintYellow', at(cbox(0.3, 0.35, 0.22, 0.04), 0, 0.1, 0), at(torus(0.12, 0.035, 6, 12, Math.PI * 1.3), 0, -4.38, 0, 0, Math.PI / 2)); p.place(b, 4.55, Y + 9.3, -4.8, 0); }
  // grime: oil under the machinery, a frozen puddle by the window where melt ran in once
  b.decal('decalOil', [4, Y + 0.012, -4.4], 'y', 3, 2.2, 0.3); b.decal('decalOil', [-4.8, Y + 0.012, 1.2], 'y', 2.2, 1.6, 1.1); b.decal('decalScuff', [-8, Y + 0.012, 0], 'y', 4, 3, 0.4);
  b.decal('decalLeak', [-14.4, Y + 0.012, -2], 'y', 2.4, 1.8, 0.2);
  b.box([-15.6, Y, -4], [-13.6, Y + 0.03, -0.6], 'ice', false);

  // lighting: one sodium wall-pack still running, another failing; a mercury high-bay giving up under the ridge;
  // a caged lamp over the observation desk. Most of the cold light comes in through the window from the floor below.
  b.wallpack(-15.98, Y + 6.2, 4.5, -Math.PI / 2, { intensity: 10, dist: 11 });
  b.wallpack(5.98, Y + 6.5, -5.5, Math.PI / 2, { intensity: 8, dist: 9, flicker: 'faulty' });
  b.highbay(-8, roof(-8, 0), 0, 3.2, { intensity: 140, angle: 0.55, beam: 0.12, flicker: 'dying', color: LIGHT.mercury });
  b.bulb(-15.99, Y + 3.5, -5.3, -Math.PI / 2, { intensity: 5, dist: 6, flicker: 'faulty' });
  b.beacon(-6, Y + 4.2, 7.98, { color: 0xffa020, intensity: 6, dist: 7, under: true });
  b.lamp([-17.5, Y + 2.6, -2], 0x7fa6d8, 12, 11, { flicker: 'breathe', seed: 4 }); // the casting floor's glow coming up through the glass

  door(b, 'dA', [-6, Y, 8.25], 'x', { window: true });

  snd(b, 'transformer', [4.5, Y + 1.5, -6]); snd(b, 'ice', [4.5, Y + 2, 1.9], [-14, Y + 2, -2]);
  snd(b, 'fan', [5.8, Y + 9, 4], [-15.8, Y + 8, 6]); snd(b, 'drip', [-15.2, Y + 4.4, -3]);
  snd(b, 'terminal', [-15.2, Y + 1, -3.2]);

  // B's east end: the gantry outside the door and the stair down to the gallery floor
  b.box([-9, Y - 0.25, 8.6], [3.6, Y, 11.2], 'grate');
  for (let x = -8; x <= 2; x += 3.3) b.column(x, 11.0, 1.5, Y - 0.25, 0.3, 'hullDark');
  railing(b, [-9, Y, 11.2], [1.4, Y, 11.2]); railing(b, [-9, Y, 8.6], [-9, Y, 11.2]);
  stair(b, [2.5, 4.75, 16.8], [2.5, Y, 11.2], 1.8, { rails: 'lr' });
  b.box([-1.2, 4.5, 16.8], [3.6, 4.75, 19.3], 'grate'); b.column(-0.9, 19, 1.5, 4.5, 0.3, 'hullDark'); b.column(3.3, 19, 1.5, 4.5, 0.3, 'hullDark');
  railing(b, [3.6, 4.75, 16.8], [3.6, 4.75, 19.3]); railing(b, [-1.2, 4.75, 19.3], [3.6, 4.75, 19.3]);
  stair(b, [-7, 1.5, 18.05], [-1.2, 4.75, 18.05], 1.8, { rails: 'lr' });
  b.wallpack(-1, Y - 0.6, 8.62, Math.PI, { intensity: 7, dist: 9 });
}
