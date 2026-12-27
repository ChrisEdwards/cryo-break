import type { LevelBuilder } from '../game/level';
import { foundryVault, foundryWall } from '../levels/kit/foundry';
import { walls } from '../levels/kit/walls';
import { blockMesh, slabGeometry } from '../levels/shared/blockout';
import { collidersOnly } from '../levels/kit/paint';

export function foundryLab(b: LevelBuilder) {
  b.data.zones.push({ id: 'forge', name: 'FOUNDRY KIT', min: [111,-2,-16], max: [180,17,16],
    checkpoint: [122,0,-6], yaw: 0, reverb: 'hall', fog: 0x171c24, fogDensity: 0.008,
    cold: 0.5, exposure: 1.2, sky: 0xe3e8ff, ground: 0x697184, amb: 0.8 });
  collidersOnly(b, () => blockMesh(b, 'floor', slabGeometry([[111,-16],[180,-16],[180,16],[111,16]], 0, 0.3)));
  walls(b, { outline: [[116,-12],[128,-12],[128,-8]], open: true, face: 0, floor: 0, roof: 4.8,
    style: foundryWall((edge,i) => edge || !i ? 'clean' : i === 1 ? 'scorched' : 'repair') });
  for (const x of [116,120,124]) foundryVault(4,3).place(b,[x,4.8,-10.42]);
  foundryVault(1.58,3).place(b,[126.42,4.8,-12], -Math.PI/2);
  b.lamp([118,2.8,-8], 0xfff6ed, 42, 12);
  b.lamp([126,3,-9], 0xf4f6ff, 26, 9);
}
