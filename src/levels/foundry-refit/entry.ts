import { Strider } from '../../game/enemies';
import { T } from '../../tuning';
import { ambush, bayPaths, galleryPaths, loading, pipeCollar } from './layout';
import type { Crawler } from '../../game/crawler';
import { groundNavigation } from '../hydroponics/ground-navigation';
import { Vector3 } from 'three';
import type { Game } from '../../game/game';
import type { LevelBuilder } from '../../game/level';

export function entry(b: LevelBuilder) {
  b.data.waves.push(
    // The pipe's crew comes first, so nothing stands between you and the robots you froze.
    { id: 'channel', trigger: 'channel_live', onDone: 'channel_clear', waves: [[
      { type: 'crawler', pos: [2, -2, -52] },
      { type: 'crawler', pos: [4.4, -2, -51] },
      { type: 'torch', pos: [3.2, -2, -53] },
    ], [
      { type: 'crawler', pos: [2.8, 2.1, -37.8], hang: true },
      { type: 'crawler', pos: [4.5, 2.1, -37.5], hang: true },
    ], [
      { type: 'torch', pos: [4.5, -2, -27] },
      { type: 'wasp', pos: [6, 1, -25] },
      { type: 'crawler', pos: [6, -2, -25.5] },
    ]] },
    { id: 'gallery', trigger: 'in_gallery', onDone: 'gallery_clear', waves: [[
      { type: 'wasp', pos: [-30, 4, 17] },
      { type: 'crawler', pos: [-40, -3, 18] },
      { type: 'crawler', pos: [-38, 2, 23] },
    ], [
      { type: 'strider', pos: [-62.5, 1.4, 18.5] },
      { type: 'torch', pos: [-64.5, 2, 16.8] },
      { type: 'crawler', pos: [-60, 2, 20] },
      { type: 'wasp', pos: [-59, 5, 20] },
      { type: 'wasp', pos: [-54, 5, 20] },
    ]] },
    // Three left behind among the cradles. The plate drops under you first: `script.ts`, `bridge`.
    { id: 'ambush', trigger: 'bridge_live', onDone: 'bridge_clear', waves: [
      (['crawler', 'torch', 'crawler'] as const).map((type, i) => ({ type, pos: ambush.hides[i] })),
    ] },
  );
  b.data.triggers.push(
    { id: 'bridge', min: [loading.x - 4.6, loading.y - 0.2, loading.z - 3.2], max: [loading.x + 4.6, loading.y + 3.5, loading.z + 3.2], once: true },
    { id: 'pipe_seen', min: [-6, -4, -68], max: [11, 5, -46], once: true },
    { id: 'in_gallery', min: [-65, -4, 9], max: [-5, 8, 26], once: true },
  );
  b.data.pickups.push(
    { kind: 'overcharge', pos: [6.6, -2.2, -63] },
    { kind: 'cells', amount: 45, pos: [-68.5, 2.85, 14] },
    { kind: 'health', pos: [4, -1.2, -28], amount: 25 },
    { kind: 'cells', pos: [1, 2.8, -11], amount: 60 },
    { kind: 'health', pos: [-18, 2.8, 16], amount: 30 },
    { kind: 'cells', pos: [-37, 2.8, 23], amount: 45 },
    // Past the weighbridge, so the Titan never finds you with what the bay left you.
    { kind: 'health', pos: [-50.6, -5.2, -80.9], amount: 30 },
    { kind: 'cells', pos: [-44.4, -5.2, -80.9], amount: 60 },
  );
}

// A shot at the collar vents the pipe down into the channel, beneath the grating.
export function fitPipe(g: Game) {
  const at = new Vector3(...pipeCollar);
  const flange = g.physics.addStaticBox(at, new Vector3(0.51, 0.76, 0.76), undefined, {
    onHit() {
      if (g.flags.has('pipe_burst')) return;
      g.emit('pipe_burst');
      for (let i = 0; i < 6; i++) g.after(i * 0.12, () => {
        const jet = at.clone().setY(1.8 - i * 0.65);
        g.fx.frostCloud(jet, 1 + i * 0.45);
        for (const e of g.enemies) {
          if (!e.dead && e.frozen <= 0 && e.chest.distanceTo(jet) < 1.5 + i * 0.55) {
            e.freeze();
            e.frozen = T.foundry.pipeFrozen;
          }
        }
      });
      g.physics.owners.delete(flange.handle);
    },
  });
}

export function readyCrews(g: Game) {
  const gallery = groundNavigation(g.physics, galleryPaths), bay = groundNavigation(g.physics, bayPaths);
  for (const wave of g.waves) {
    const floor = wave.def.id === 'casting';
    // A stray shot can wake all three shifts. Stagger their tells even when they wake together.
    const recovery = wave.def.id === 'gallery' ? T.foundry.galleryRecovery : T.foundry.attackInterval;
    const gap = floor ? T.foundry.floorGap : T.foundry.crewGap;
    const close = floor ? T.foundry.floorClose : T.foundry.closeGap;
    const cadence = floor || wave.def.id === 'gallery' || wave.def.id === 'channel' || wave.def.id === 'ambush'
      ? { next: 0 } : undefined;
    for (const e of wave.stages.flat()) {
      e.cadence = cadence;
      // The visor latch and the full cutting arc outlast a normal telegraph.
      e.tellGap = e.type === 'crawler' || e.type === 'torch' ? close : gap;
      e.hold = true;
      e.attackInterval = floor && e.type !== 'wasp' ? T.foundry.floorRecovery : recovery;
      if (!floor && e.type === 'torch') e.attackInterval = T.foundry.torchRecovery;
      e.cooldown += (e.id % 3) * 0.65;
      // The deck guns enter from opposite sides. Give the player time to turn between beams.
      if (e instanceof Strider) {
        e.attackInterval = T.foundry.beamInterval;
        e.visibleLock = T.foundry.beamFire;
        e.tellGap = T.foundry.closeGap; // includes the anchor before the lens lights up
      }
      if (wave.def.id === 'channel' && e.suspended) (e as Crawler).grate = { end: -33, start: -44, speed: 6.8 };
      // Quench splashes alert everything within 20 m, including the pit below the lesson.
      if (wave.def.id === 'casting' || wave.def.id === 'ambush' || !wave.stages[0].includes(e)) e.stowed = true;
      if (e.type !== 'crawler' || (wave.def.id !== 'gallery' && wave.def.id !== 'ambush')) continue;
      const route = wave.def.id === 'gallery' ? gallery : bay;
      let next = -1, goal: Vector3 | null = null;
      (e as Crawler).chasePoint = from => {
        if (g.time.now >= next) {
          goal = route(from, g.player.pos, true);
          next = g.time.now + 0.25;
        }
        return goal;
      };
    }
  }
}
