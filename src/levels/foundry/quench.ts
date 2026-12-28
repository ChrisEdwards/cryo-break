// H. QUENCH CHANNEL and I. HEAVY FREIGHT LIFT: the escape after the strike. A low, angular service tunnel with the
// quench-water channel down its middle (frozen for eleven years; once the furnace runs the ice cracks and smokes),
// pumps, valve manifolds, pipe racks overhead. At the end, the freight shaft: a 12 x 10 m platform under a heavy
// headframe, its plate reading LOWER DECKS. The platform itself is a live object (./script.ts lowers it).
import { at, cbox, cyl } from '../../render/models';
import { LIGHT } from '../../render/lighting';
import * as F from '../../game/furniture';
import { startButton } from '../shared/start-button';
import type { LevelBuilder } from '../../game/level';
import { FREIGHT as FR, QUENCH } from './layout';
import { door, snd, slab, rect } from './kit';
import { pump, valve, main, railing, hoseReel, drum, ibeam, gasCage } from './props';

export function buildQuench(b: LevelBuilder) {
  const D = b.data;
  // ---------------- H. QUENCH CHANNEL ----------------
  // two boxes: the west vestibule off the hall's north door, and the main run (kept clear of the hall's own box)
  D.zones.push({ id: 'H', sees: ['G@dGH', 'I'], name: 'QUENCH CHANNEL', min: [-61, -2, -168], max: [-43, 7, -160.8], reverb: 'corridor', fog: 0x121820, fogDensity: 0.035, checkpoint: [-56, 0, -163.5], yaw: Math.PI / 2, exposure: 1.25, sky: 0x9cb4cc, ground: 0x1a1d22, amb: 0.5 });
  D.zones.push({ id: 'H', sees: ['G@dGH', 'I'], name: 'QUENCH CHANNEL', min: [-43, -2, -168], max: [18, 7, -153.3], reverb: 'corridor', fog: 0x121820, fogDensity: 0.035, checkpoint: [-30, 0, -155.5], yaw: -Math.PI / 2, exposure: 1.25, sky: 0x9cb4cc, ground: 0x1a1d22, amb: 0.5 });
  const DX = QUENCH.door[0], DZ = QUENCH.door[1] - 0.6; // the vestibule's south wall, just north of the hall's notch
  const poly: [number, number][] = [[DX - 4, DZ], [DX + 4, DZ], [-44, -156], [-36, -153.6], [-20, -153.6], [-15, -156.4], [2, -156.4], [7, -153.6], [18, -153.6], [18, -166], [6, -166], [1, -163.6], [-16, -163.6], [-21, -166], [-38, -166], [-48, -167.5], [DX - 4, -167.5]];
  // a low ceiling with a lowered spine where the pipe racks run
  const ceil = (x: number, z: number) => { void x; return 5.4 - (Math.abs(z + 160) < 1.8 ? 0.6 : 0); };
  b.shell(poly, 0, {
    wall: 'concrete', floor: 'concreteScorch2', ceil: 'hullDark', ceilAt: ceil, noFloor: true, concave: true, ribs: 3.2, panels: ['brick3', 'vent', 'castIron2'], wainscot: 'brick3', stains: 22,
    open: [{ at: [DX, DZ], w: 3.4, h: 3.8 }, { at: [18, -158], w: 6, h: 4.2 }],
  });
  // the quench channel: a trench full of old quench water, frozen to a dirty sheet 0.25 m below the walkways
  const CH = rect(-40, -161.2, 16, -158.8);
  slab(b, poly, 0, 'concreteScorch2', { holes: [CH] });
  b.box([-40, -1.4, -161.2], [16, -1.0, -158.8], 'concrete');
  b.box([-40, -1.0, -161.4], [16, 0, -161.2], 'castIron2'); b.box([-40, -1.0, -158.8], [16, 0, -158.6], 'castIron2');
  b.box([-40, -0.32, -161.2], [16, -0.25, -158.8], 'ice');
  D.iceFloors.push({ min: [-40, -0.6, -161.2], max: [16, 0.2, -158.8] });
  b.surface([-40, -0.3, -161.2], [16, -0.25, -158.8], 'ice');
  for (const z of [-161.25, -158.75]) b.box([-40, -0.02, z - 0.06], [16, 0.02, z + 0.06], 'paintYellow', false); // lip paint
  // grated bridges across it
  for (const x of [-26, -6, 10]) { b.box([x - 1.2, -0.12, -161.6], [x + 1.2, 0, -158.4], 'grate'); railing(b, [x - 1.2, 0, -161.4], [x - 1.2, 0, -158.6]); railing(b, [x + 1.2, 0, -161.4], [x + 1.2, 0, -158.6]); }
  // overhead pipe racks down the spine, lagged quench mains along the north wall, pumps and valve stations
  for (let x = -38; x < 16; x += 6) b.geo('hullDark', at(cbox(0.12, 0.6, 5.2, 0.01), x, 4.5, -160));
  for (const [y, z, r] of [[4.3, -159.2, 0.22], [4.3, -160.8, 0.3], [4.0, -160, 0.16]] as const) b.pipe([-40, y, z], [16, y, z], r, 'pipe');
  main(b, [[-42, 1.2, -165.2], [-22, 1.2, -165.2]], 0.45, { brackets: true }); main(b, [[0, 1.2, -165.2], [17, 1.2, -165.2]], 0.45, { brackets: true });
  for (const [x, z, yaw] of [[-30, -164.4, 0], [-9, -162.4, 0], [12, -164.6, 0]] as const) pump().place(b, x, 0, z, yaw);
  for (const x of [-34, -18, -2, 14]) valve(0.36).place(b, x, 1.6, -154.0, Math.PI);
  for (const x of [-27, 4]) hoseReel().place(b, x, 0, -153.9, Math.PI);
  gasCage(5).place(b, -12, 0, -154.6, Math.PI);
  drum('castIron2', true).place(b, -17.5, 0, -162.8, 0.4); drum('paintYellow2', false).place(b, 2.6, 0, -162.9, 0);
  F.sign(b, -35, 3.2, -153.62, Math.PI, 'quench', 1.2); F.sign(b, 6.4, 3.0, -153.95, Math.PI, 'freight', 1.2);
  F.extinguisher(b, -20.5, 0, -153.62, Math.PI);
  // lighting: caged bulkhead lamps along the walls (two out), red emergency beacons that run after the strike
  for (const [x, z, fl] of [[-34, -153.65, 'hum'], [-24, -153.65, 'faulty'], [-8, -156.45, 'hum'], [10, -153.65, 'hum'], [-30, -165.95, 'hum'], [-6, -163.65, 'dying'], [14, -165.95, 'hum']] as const) b.bulb(x, 3.4, z, z < -160 ? 0 : Math.PI, { color: LIGHT.sodium, intensity: 7, dist: 9, flicker: fl });
  for (const x of [-32, -12, 8]) b.beacon(x, 5.0, -160, { under: true, intensity: 9, dist: 10 });
  // light resistance on the way out: crawlers that came down the channel after the strike, a Torch at the far bridge
  D.triggers.push({ id: 'quench', min: [-44, -1, -168], max: [-38, 5, -153], once: true });
  D.waves.push({ id: 'quenchW', trigger: 'quench', onDone: 'quench_clear', arrive: true, waves: [
    [{ type: 'crawler', pos: [-18, 0, -155] }, { type: 'crawler', pos: [-27, 0, -164.6] }],
    [{ type: 'torch', pos: [12, 0, -155.2] }, { type: 'crawler', pos: [9, 0, -165] }],
  ] });
  snd(b, 'ice', [-30, 0, -160], [-10, 0, -160], [8, 0, -160]); snd(b, 'drip', [-20, 3, -162], [2, 3, -157]); snd(b, 'steam', [-14, 3.8, -160.8], [6, 3.8, -159.2]);
  snd(b, 'fan', [-40, 4.5, -165], [16, 4.5, -155]);

  // ---------------- I. HEAVY FREIGHT LIFT ----------------
  D.zones.push({ id: 'I', sees: ['H'], name: 'HEAVY FREIGHT LIFT', min: [18.2, -2, -166], max: [34, 18, -148], reverb: 'hall', fog: 0x16120e, fogDensity: 0.03, checkpoint: [19.4, 0, -158], yaw: -Math.PI / 2, exposure: 1.2, sky: 0xffc890, ground: 0x201610, amb: 0.5 });
  // the shaft: tall walls dropping away into the dark below the platform
  b.shell([[18, -147.5], [33.5, -147.5], [33.5, -168.5], [18, -168.5]], 0, {
    wall: 'concrete', floor: 'checker', ceil: 'hullDark', ceilAt: () => 16, noFloor: true, wallY0: -30, ribs: 3.5, panels: ['castIron2', 'brick3'], stains: 8,
    open: [{ at: [18, -158], w: 6, h: 4.2 }],
  });
  b.box([18, -0.5, -168.5], [20.9, 0, -147.5], 'checker'); // the landing sill on the tunnel side
  b.box([20.75, -0.06, -165], [20.9, 0.01, -151], 'hazard', false);
  // guide columns, a headframe with a crosshead and four rope sheaves
  for (const x of [20.6, 32.6]) for (const z of [-166.4, -149.6]) b.column(x, z, -30, 15.6, 0.5, 'paintYellow2');
  for (const z of [-166.4, -149.6]) b.geo('paintYellow2', ibeam([20.2, 14.6, z], [33, 14.6, z], 0.8, 0.4));
  b.geo('paintYellow2', ibeam([26.6, 14.6, -167], [26.6, 14.6, -149], 0.8, 0.4));
  for (const [x, z] of [[24, -162], [29, -162], [24, -154], [29, -154]]) b.geo('castIron3', at(cyl(0.9, 0.3, 28), x, 13.6, z, 0, 0, Math.PI / 2)); // sheaves (the ropes are the platform's: ./freight.ts)
  // what you see down the gap: the shaft wall's lit rungs fading into the depth
  for (let y = -3; y > -30; y -= 4) b.strip([33.4, y, -162], [33.5, y + 0.12, -154], 0xff8a30, 1.4);
  F.sign(b, 26.6, 4.6, -147.52, Math.PI, 'lowerDecks', 2.2);
  b.highbay(26.6, 16, -158, 2.5, { color: LIGHT.sodium, intensity: 240, angle: 0.62, beam: 0.15, flicker: 'hum' });
  b.wallpack(33.48, 6, -158, Math.PI / 2, { intensity: 9, dist: 10 });
  snd(b, 'transformer', [26.6, 13, -158]); snd(b, 'fan', [33, 10, -150]);
  // the platform itself is live (./freight.ts): built and run by the script
  b.handGear(startButton('exit', { x: FR.cx + 4.6, y: FR.y, z: FR.cz - 4.4, yaw: 0 }, { at: [0.17, 1.07, 0.15], tilt: Math.PI / 2 - 0.35 }));
}
