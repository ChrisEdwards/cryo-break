import type { LevelBuilder, SpawnDef } from '../../game/level';
import * as L from './layout';

export function floor(b: LevelBuilder) {
  const deck = (angle: number): SpawnDef => ({type: 'strider', pos: L.feet(L.hall(angle, 2.5),6)});
  b.data.waves.push(
    { id: 'casting', trigger: 'casting_live', onDone: 'casting_clear', waves: [
      [
        { type: 'torch', pos: [-55, 0, -8] },
        { type: 'torch', pos: [-45, 0, -8] },
        { type: 'wasp', pos: [-47, 4, -8] },
        { type: 'crawler', pos: [-56, -3, -19] },
        { type: 'crawler', pos: [-50, -3, -19] },
        { type: 'strider', pos: L.feet(L.hall(82,2),2) },
      ], [
        deck(350),
        { type: 'wasp', pos: [-29, 5, -21] },
        { type: 'wasp', pos: [-32, 5, -43] },
        { type: 'bulwark', pos: [-26, 0, -31] },
        { type: 'crawler', pos: [-35, 0, -22] },
        { type: 'torch', pos: [-27, 0, -39] },
      ], [
        deck(210),
        { type: 'wasp', pos: [-58, 6, -50] },
        { type: 'torch', pos: [-54, 0, -51] },
        { type: 'bulwark', pos: [-73, 0, -44] },
        { type: 'crawler', pos: [-75, 0, -39] },
        { type: 'crawler', pos: [-72, 0, -50] },
      ],
    ] },
    ...[174, 198].map((angle,i) => ({
      id: 'hooks'+i, trigger: 'drop'+i, onDone: 'clear_hooks'+i,
      waves: [[
        ...[angle, angle+8, angle+16].map(a => ({ type: 'crawler' as const, pos: L.feet(L.repair(a, 56), 2.25), hang: true })),
        { type: 'wasp' as const, pos: L.feet(L.repair(angle+12, 53), 4.5) },
      ], [
        { type: 'torch' as const, pos: L.feet(L.repair(angle+14, 54), -3) },
        { type: 'wasp' as const, pos: L.feet(L.repair(angle+17, 55), 2.5) },
      ]],
    })),
  );
  b.data.pickups.push(
    { kind: 'overcharge', pos: [-69, 2.8, 10] },
    { kind: 'cells', amount: 80, pos: [-54, -2.2, -19] },
    { kind: 'coolant', amount: 8, pos: [-40, 0.8, -12] },
    { kind: 'health', amount: 35, pos: [-28, 0.8, -35] },
    { kind: 'cells', amount: 80, pos: [-35, 0.8, -44] },
    { kind: 'coolant', amount: 8, pos: [-47, 0.8, -49] },
    { kind: 'coolant', amount: 10, pos: [-99, 0.8, -33] },
    { kind: 'coolant', amount: 6, pos: L.feet(L.repair(182,63),3.8) },
    { kind: 'cells', amount: 75, pos: L.feet(L.repair(190,54),-2.2) },
    { kind: 'health', amount: 30, pos: L.feet(L.repair(196,53),-2.2) },
    { kind: 'card_amber', pos: [-60,-2.2,-109], lockedUntil: 'bay_clear' },
    { kind: 'coolant', amount: 10, pos: [-63,-2.2,-110] },
  );
}
