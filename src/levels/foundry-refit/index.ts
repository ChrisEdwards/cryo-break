import { Grille } from './extract';
import { foundryCard } from './card';
import { TripLight } from './dispatch-tunnel';
import { StrippedLoaders } from './repair-line';
import { chassisSkin } from './chassis';
import { Cradle } from './tool-crib';
import { Vent } from './quench-vent';
import { titanSkin } from '../../render/titan';
import { Casting } from './script';
import type { LevelDef } from '../types';
import { build } from './build';

export const foundryRefit: LevelDef = {
  ...foundryCard,
  events: ['channel_live', 'bridge_live', 'casting_live', 'drop0', 'drop1', 'cache_open'],
  // Paint both skins with the level, in the workers.
  preload: async () => { titanSkin(); chassisSkin.materials(); },
  build,
  script: (g) => new class extends Casting {
    override init() {
      super.init();
      // Before the shaders are got ready: worn from `start`, it compiled in view, and the control room stood still for 0.8 s.
      for (const { object } of g.level.live) if (object instanceof StrippedLoaders) object.dress();
    }
    override start() {
      super.start();
      // Loading can present a frame before the first simulation tick.
      g.player.applyCamera(g.camera, 1);
      g.spark.position.copy(g.player.eye()).addScaledVector(g.player.forward(), 1.5);
      g.spark.position.x += Math.cos(g.player.yaw) * 1.25;
      g.spark.position.z -= Math.sin(g.player.yaw) * 1.25;
      g.spark.position.y += 0.55;
      g.idle(0.35);
      for (const { object } of g.level.live) {
        if (object instanceof TripLight) object.lamp = g.lamps.find(l => l.def === g.level.lamps[object.source]);
        if (object instanceof Grille) object.port = g.director.ports.find(p => p.def.id === object.portId);
        if (object instanceof Vent) object.restore(g.flags);
        if (object instanceof Cradle) object.issued = () => g.weapons.owned.has('quench');
      }
    }
  }(g),
};
