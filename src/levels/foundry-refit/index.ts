import { fitFreight } from './freight-shaft';
import { TripLight } from './dispatch-tunnel';
import { StrippedLoaders } from './repair-line';
import { Cradle } from './tool-crib';
import { Vent } from './quench-vent';
import { titanSkin } from '../../render/titan';
import { Casting } from './script';
import type { LevelDef } from '../types';
import { build } from './build';

export const foundryRefit: LevelDef = {
  id: 'foundry-refit',
  number: 3,
  name: 'FOUNDRY',
  blurb: 'Checkerboard preview with the Foundry Titan.',
  status: 'blockout',
  heatReadout: 'unlocked',
  par: 510,
  secrets: 0,
  coldLoadout: { weapons: ['wrench', 'pulse', 'scatter', 'lance'], current: 'pulse', cells: 120, lanceAmmo: 6 },
  // Bake the loader before the tunnel turn, where the first scripted spawn would stall.
  preload: async () => titanSkin(),
  build,
  script: (g) => new class extends Casting {
    override start() {
      super.start();
      // Loading can present a frame before the first simulation tick.
      g.player.applyCamera(g.camera, 1);
      g.spark.position.copy(g.player.eye()).addScaledVector(g.player.forward(), 1.5);
      g.spark.position.x += Math.cos(g.player.yaw) * 1.25;
      g.spark.position.z -= Math.sin(g.player.yaw) * 1.25;
      g.spark.position.y += 0.55;
      g.idle(0.35);
      fitFreight(g);
      for (const { object } of g.level.live) {
        if (object instanceof StrippedLoaders) object.dress();
        if (object instanceof TripLight) object.lamp = g.lamps.find(l => l.def === g.level.lamps[object.source]);
        if (object instanceof Vent) object.restore(g.flags);
        if (object instanceof Cradle) object.issued = () => g.weapons.owned.has('quench');
      }
    }
  }(g),
};
