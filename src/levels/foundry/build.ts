// Level 2 — FOUNDRY: BLOCKOUT. Plain rooms that prove the level plumbing end to end (arrive, fight, exit, report).
// Not the real layout: replace freely. Fixed by the story so far (docs/STORY.md Part 7): you arrive by the Spire Lift,
// a furnace must be lit to go on, the Foundry Titan fight happens in a hall whose roof a strike tears open, and a
// tool-store room holds whatever the Foundry gives you (the thermal lance, pending).
import { LIGHT } from '../../render/lighting';
import type { LevelBuilder, V3 } from '../../game/level';

export function buildFoundry(b: LevelBuilder) {
  const D = b.data;
  const door = (id: string, pos: V3, lockedUntil?: string) => {
    D.doors.push({ id, pos: [pos[0], pos[1] + 1.75, pos[2]], size: [3, 3.5, 0.3], axis: 'x', lockedUntil });
    b.doorFrame(pos, 'x', 3, 3.5, 0x9fb0c0, 2.5);
  };
  const gap = (wall: 'n' | 's' | 'e' | 'w', c: number) => ({ wall, c, w: 3, h: 3.5 });

  // ---------------- A. LIFT LANDING: you step out of the Spire Lift car here, into a sodium-lit corridor
  D.zones.push({ id: 'A', name: 'FOUNDRY LANDING', quiet: true, min: [-4, 0, -20], max: [4, 5, 0], reverb: 'corridor', fog: 0x1a120a, fogDensity: 0.03, checkpoint: [0, 0, -3], yaw: 0, exposure: 1.05, sky: 0xffc890, ground: 0x201408, amb: 0.4 });
  b.room([-4, 0, -8], [4, 5, 0], { wall: 'hullDark', floor: 'grate', ceil: 'hullDark', ribs: 3, stains: 4, open: [gap('n', 0)] });
  b.room([-2, 0, -20], [2, 4, -8], { wall: 'hull', floor: 'floor', ceil: 'hullDark', ribs: 3, stains: 3, open: [gap('s', 0), gap('n', 0)] });
  b.box([-4, 0, -0.4], [4, 5, 0], 'hazard', false); // the lift gate you came through
  b.wallpack(-3.98, 4, -4, -Math.PI / 2); b.wallpack(3.98, 4, -4, Math.PI / 2);
  b.wallpack(-1.98, 3.2, -14, -Math.PI / 2, { flicker: 'faulty' });
  D.start = [0, 0, -2.5]; D.startYaw = 0;
  door('dHall', [0, 0, -20]);

  // ---------------- B. FURNACE HALL: the big room (Titan arena to come). Furnace at the north end, a catwalk on the west
  D.zones.push({ id: 'B', name: 'FURNACE HALL', min: [-18, 0, -56], max: [18, 14, -20], reverb: 'hall', fog: 0x2a1406, fogDensity: 0.022, checkpoint: [0, 0, -23], yaw: 0, exposure: 1.1, sky: 0xffa860, ground: 0x2a1408, amb: 0.45 });
  b.room([-18, 0, -56], [18, 14, -20], { wall: 'hull', floor: 'concrete', ceil: 'hullDark', ribs: 6, panels: ['vent', 'hull', 'hullDark'], stains: 14, open: [gap('s', 0), gap('n', 12), gap('e', -30)] });
  // the furnace: a dark mass with a glowing mouth
  b.box([-7, 0, -55.5], [7, 9, -50], 'hullDark');
  b.strip([-4, 1, -50.02], [4, 4, -49.98], 0xff6a1a, 6);
  b.lamp([0, 2.5, -48.5], 0xff7a2a, 30, 16, { flicker: 'breathe', seed: 3 });
  // catwalk along the west wall, reached by a ramp from the floor
  b.box([-18, 4, -52], [-14, 4.3, -36], 'grate');
  b.ramp([-16, 0, -24], [-16, 4.3, -36], 3, 'grate');
  for (const z of [-26, -38, -50]) for (const x of [-9, 9]) b.highbay(x, 14, z, 2.5, { color: LIGHT.sodium, intensity: 70 });
  D.triggers.push({ id: 'enter_B', min: [-17.5, 0, -24], max: [17.5, 6, -20.5], once: true });
  D.waves.push({ id: 'hall', trigger: 'enter_B', onDone: 'hall_clear', waves: [
    [{ type: 'bulwark', pos: [-6, 0, -40] }, { type: 'bulwark', pos: [6, 0, -44] }, { type: 'wasp', pos: [-4, 4, -36] }, { type: 'wasp', pos: [5, 5, -38] }],
    [{ type: 'wasp', pos: [0, 6, -46] }, { type: 'wasp', pos: [-8, 6, -30] }, { type: 'strider', pos: [-16, 4.3, -44] }],
  ] });
  D.pickups.push({ kind: 'health', pos: [-16, 4.8, -50], amount: 25 });

  // ---------------- C. TOOL STORE: side room off the hall (what the Foundry gives you will live here)
  D.zones.push({ id: 'C', name: 'TOOL STORE', min: [18, 0, -34], max: [28, 4, -26], reverb: 'ward', fog: 0x1a120a, fogDensity: 0.03, checkpoint: [21, 0, -30], yaw: -Math.PI / 2, exposure: 1.05 });
  b.room([18, 0, -34], [28, 4, -26], { wall: 'hullDark', floor: 'floor', ceil: 'hullDark', ribs: 3, stains: 4, open: [gap('w', -30)] });
  b.bulb(27.98, 3.2, -30, Math.PI / 2);
  b.crate(25, -32.5, 1.2, 1.2); b.crate(26.4, -28, 0.9, 1);
  D.pickups.push({ kind: 'cells', pos: [24, 0.5, -30], amount: 60 }, { kind: 'health', pos: [26.5, 0.5, -32.5], amount: 25 });

  // ---------------- D. EXIT: north of the furnace, sealed until the hall is clear
  // off-centre, beside the furnace, so the furnace hides it from the hall's entrance
  D.zones.push({ id: 'D', name: 'NORTH STAIR', min: [10, 0, -66], max: [14, 4, -56], reverb: 'corridor', fog: 0x1a120a, fogDensity: 0.03, checkpoint: [12, 0, -58], yaw: 0, exposure: 1.05 });
  door('dExit', [12, 0, -56], 'hall_clear');
  b.room([10, 0, -66], [14, 4, -56], { wall: 'hull', floor: 'grate', ceil: 'hullDark', ribs: 3, stains: 2, open: [gap('s', 12)] });
  b.troffer(12, 4, -61, 2.4, 'z');
  D.triggers.push({ id: 'exit', min: [10, 0, -66], max: [14, 4, -60], once: true });
}
