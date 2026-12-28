import type { LevelBuilder, SpawnDef } from '../../game/level';
import { T } from '../../tuning';
import * as L from './layout';

export function floor(b: LevelBuilder) {
  const deck = (angle: number): SpawnDef => ({type: 'strider', pos: L.feet(L.hall(angle, 2.5),6)});
  b.data.waves.push(
    { id: 'casting', trigger: 'casting_live', onDone: 'casting_clear', waves: [
      [
        { type: 'torch', pos: [-53, 0, -9] },
        { type: 'wasp', pos: [-43, 4, -11] },
        { type: 'bulwark', pos: [-35, 0, -13] },
        { type: 'crawler', pos: [-56, -3, -19] },
      ], [
        deck(350),
        { type: 'crawler', pos: [-20, 0, -34] },
        { type: 'wasp', pos: [-37, 4, -38] },
        { type: 'wasp', pos: [-29, 5, -21] },
        { type: 'crawler', pos: [-35, 0, -22] },
      ], [
        deck(210),
        { type: 'wasp', pos: [-51, 4, -47] },
        { type: 'crawler', pos: [-72, 0, -50] },
        { type: 'wasp', pos: [-58, 6, -50] },
        { type: 'crawler', pos: [-75, 0, -39] },
      ],
    ] },
    ...[174, 198].map((angle,i) => ({
      id: 'hooks'+i, trigger: 'drop'+i, onDone: 'clear_hooks'+i,
      // Drop onto the lip. The same crew can rush the store or jump down into the channel.
      waves: [[angle, angle+8].map(a => ({ type: 'crawler' as const, pos: L.feet(L.repair(a, T.foundry.hookRadius), 6.25), hang: true })), [
        { type: 'crawler' as const, pos: L.feet(L.repair(angle+16, T.foundry.hookRadius), 6.25), hang: true },
        { type: 'wasp' as const, pos: L.feet(L.repair(angle+12, 53), 4.5) },
      ]],
    })),
  );
  // Taking the amber card drops one more crew between you and its door.
  b.data.waves.push({ id: 'cache', trigger: 'cache_open', onDone: 'clear_cache', waves: [[
    ...[186, 194, 212].map(a => ({ type: 'crawler' as const, pos: L.feet(L.repair(a, 64.5), 9.4), hang: true })),
    { type: 'wasp' as const, pos: L.feet(L.repair(218, 60), 5) },
  ]] });
  b.data.pickups.push(
    { kind: 'overcharge', pos: [-49, 0.8, -9] },
    { kind: 'cells', amount: 80, pos: [-54, -2.2, -19] },
    { kind: 'coolant', amount: 8, pos: [-40, 0.8, -12] },
    { kind: 'health', amount: 35, pos: [-28, 0.8, -35] },
    { kind: 'cells', amount: 80, pos: [-35, 0.8, -44] },
    { kind: 'coolant', amount: 8, pos: [-47, 0.8, -49] },
    { kind: 'coolant', amount: 10, pos: [-99, 0.8, -33] },
    { kind: 'coolant', amount: 6, pos: L.feet(L.repair(182,63),3.8) },
    { kind: 'cells', amount: 75, pos: L.feet(L.repair(190,54),-2.2) },
    { kind: 'health', amount: 30, pos: L.feet(L.repair(196,53),-2.2) },
    { kind: 'card_amber', pos: L.amberCard, cardBeacon: false },
    { kind: 'coolant', amount: 10, pos: [-63,-2.2,-110] },
  );
}
