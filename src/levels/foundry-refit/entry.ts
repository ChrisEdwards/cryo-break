import { galleryPaths } from './layout';
import type { Crawler } from '../../game/crawler';
import { groundNavigation } from '../hydroponics/ground-navigation';
import { Vector3 } from 'three';
import type { Game } from '../../game/game';
import type { LevelBuilder } from '../../game/level';

export function entry(b: LevelBuilder) {
  b.data.waves.push(
    { id: 'channel', trigger: 'under_grate', onDone: 'channel_clear', waves: [[
      { type: 'crawler', pos: [4.6, 2.1, -55.8], hang: true },
      { type: 'crawler', pos: [6.3, 2.1, -55.5], hang: true },
      { type: 'crawler', pos: [1, -2, -42] },
      { type: 'crawler', pos: [3, -2, -41] },
      { type: 'torch', pos: [2, -2, -43] },
    ], [
      { type: 'torch', pos: [4, -2, -33] },
      { type: 'wasp', pos: [6, 1, -30] },
      { type: 'wasp', pos: [3, 2, -24] },
      { type: 'crawler', pos: [6, -2, -31] },
    ]] },
    { id: 'gallery', trigger: 'in_gallery', onDone: 'gallery_clear', waves: [[
      { type: 'wasp', pos: [-30, 4, 17] },
      { type: 'crawler', pos: [-40, -3, 18] },
      { type: 'crawler', pos: [-47, -3, 18] },
      { type: 'crawler', pos: [-38, 2, 23] },
      { type: 'strider', pos: [-34, 2, 22.5] },
      { type: 'bulwark', pos: [-43, -3, 18] },
    ], [
      { type: 'torch', pos: [-57, 2, 21.7] },
      { type: 'torch', pos: [-62, 2, 18] },
      { type: 'strider', pos: [-64, 2, 13] },
      { type: 'crawler', pos: [-60, 2, 20] },
      { type: 'crawler', pos: [-66, 2, 17] },
      { type: 'wasp', pos: [-54, 5, 20] },
      { type: 'wasp', pos: [-59, 5, 20] },
      { type: 'crawler', pos: [-57, 2, 20.8] },
    ]] },
  );
  b.data.triggers.push(
    { id: 'under_grate', min: [-6, -3, -54], max: [11, 5, -46], once: true },
    { id: 'in_gallery', min: [-65, -4, 9], max: [-5, 8, 26], once: true },
  );
  b.data.pickups.push(
    { kind: 'overcharge', pos: [6.6, 0.8, -63] },
    { kind: 'overcharge', pos: [-10, 2.8, 10] },
    { kind: 'overcharge', pos: [-43, 2.8, 23.4] },
    { kind: 'overcharge', pos: [-31, -0.2, 17.2] },
    { kind: 'overcharge', pos: [-41, -2.2, 18] },
    { kind: 'card_cyan', pos: [-68.5, 2.85, 14] },
    { kind: 'health', pos: [4, -1.2, -28], amount: 25 },
    { kind: 'cells', pos: [1, 2.8, -11], amount: 60 },
    { kind: 'health', pos: [-18, 2.8, 16], amount: 30 },
    { kind: 'cells', pos: [-37, 2.8, 23], amount: 45 },
    { kind: 'health', pos: [-43, -2.2, 18], amount: 25 },
  );
}

// A shot at the collar vents the pipe down into the channel, beneath the grating.
export function fitPipe(g: Game) {
  const at = new Vector3(1.5, 2.5, -42);
  const flange = g.physics.addStaticBox(at, new Vector3(0.51, 0.76, 0.76), undefined, {
    onHit() {
      if (g.flags.has('pipe_burst')) return;
      g.emit('pipe_burst');
      for (let i = 0; i < 6; i++) g.after(i * 0.12, () => {
        const jet = at.clone().setY(1.8 - i * 0.65);
        g.fx.frostCloud(jet, 1 + i * 0.45);
        for (const e of g.enemies) {
          if (!e.dead && e.frozen <= 0 && e.chest.distanceTo(jet) < 1.5 + i * 0.55) e.freeze();
        }
      });
      g.physics.owners.delete(flange.handle);
    },
  });
}

export function readyCrews(g: Game) {
  const navigate = groundNavigation(g.physics, galleryPaths);
  for (const wave of g.waves) for (const e of wave.stages.flat()) {
    e.hold = true;
    if (wave.def.id === 'channel' && e.suspended) (e as Crawler).grate = { end: -51, start: -60, speed: 6.8 };
    if (wave.stages[1]?.includes(e)) e.stowed = true;
    if (wave.def.id !== 'gallery' || e.type !== 'crawler') continue;
    let next = -1, goal: Vector3 | null = null;
    (e as Crawler).chasePoint = from => {
      if (g.time.now >= next) {
        goal = navigate(from, g.player.pos, true);
        next = g.time.now + 0.25;
      }
      return goal;
    };
  }
}
