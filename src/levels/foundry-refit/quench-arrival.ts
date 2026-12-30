import { Mesh, Vector3 } from 'three';
import { audio } from '../../audio';
import { makeLadder } from '../../game/climb';
import type { Game } from '../../game/game';
import { RING } from '../../render/materials/ring';
import { T } from '../../tuning';
import { grating, Part, rect, ringBar } from '../kit/round';
import { rod } from '../kit/shape';
import { MOUTH, start } from './layout';
import { lines } from './lines';
import { MOUTH_FOOT } from './quench-mouth';

export function arrival(g: Game, shortcut: boolean) {
  const { x, y, z } = MOUTH, r = 1.19;
  const grate = new Part();
  grating(grate, 0.14, r, 0, 360, 0, { pitch: 0.085, cross: 0.14, depth: 0.046, frame: 'railSteel' });
  grate.add('foundryOrange', ringBar(rect(0, 0.14, -0.05, 0.006), 0, 360, { bevel: 0.006 }), { wear: 0.7 });
  for (const dz of [-0.24, 0.24])
    grate.add('cutSteel', rod(0.055, 0.28, 12).rotateX(Math.PI / 2).translate(-r, 0, dz));
  const leaf = new Mesh(grate.bake().translate(r, 0, 0), g.mats[RING]);
  leaf.name = 'Quench feed grate';
  leaf.position.set(x - r, y + 0.024, z);
  leaf.rotation.z = 1.48;
  g.scene.add(leaf);
  let sealed = false, elapsed = 0, landed = 0;
  function seal() {
    if (sealed) return;
    sealed = true;
    leaf.rotation.z = 0;
    g.physics.addStaticBox(new Vector3(x, y - 0.06, z), new Vector3(1.21, 0.06, 1.21));
  }
  if (shortcut) { seal(); return; }

  const ladder = makeLadder([x, MOUTH_FOOT + 0.2, z + 0.95], [x, y, z + 0.95], Math.PI);
  const p = g.player, exit = new Vector3(...start);
  p.teleport(ladder.base.clone().addScaledVector(ladder.out, T.climb.standOff).setY(y - 5.1), Math.PI, 0.95);
  p.climb.grab(g.physics, [ladder], p.pos, new Vector3(0, 0, 1), false);
  g.guidedClimb = 2.75;
  g.hud.fade(1);
  const aim = new Vector3(), landing = new Vector3();
  const guide = g.guided(() => {
    // Carry the last climb's sightline through the fade before turning to the open grate.
    const t = Math.min(1, Math.max(0, (elapsed - 0.5) / 0.95));
    landing.set(x - 0.76 + Math.max(0, elapsed - 1) * 1.68, y + 1.97, z + 1.6 + Math.max(0, elapsed - 1.18) ** 2 * 4);
    return aim.set(x, p.eye().y + 2 * Math.tan(0.95), p.pos.z + 2).lerp(landing, t * t * (3 - 2 * t));
  }, lines.arrival, {
    id: 'quench-arrival', turn: 0.12, hold: 3, linger: 0, zoom: 0, breakOnDamage: false,
    onEnd() {
      g.guidedClimb = 0;
      g.hud.fade(0);
      p.teleport(exit, g.level.startYaw);
      seal();
    },
  });
  return {
    skip() { if (guide.state !== 'ended') guide.cancel(); },
    placeSpark() {
      if (sealed) return false;
      g.spark.position.copy(leaf.position).add(new Vector3(0.4, 2.5, 0.32));
      g.spark.lookAt(x, y, z);
      return true;
    },
    tick(dt: number) {
      if (guide.state === 'ended') return;
      elapsed += dt;
      g.hud.fade(Math.max(0, 1 - elapsed / 0.42));
      if (p.climb.active || sealed) return;
      landed += dt;
      const t = Math.min(1, landed / 0.36);
      p.teleport(ladder.top.clone().addScaledVector(ladder.out, -T.climb.stepIn).lerp(exit, t), p.yaw, p.pitch);
      const fall = Math.max(0, (landed - 0.15) / 0.45);
      leaf.rotation.z = 1.48 * (1 - fall * fall);
      if (fall >= 1) {
        seal();
        audio.play('gate_stop', { pos: leaf.position });
      }
    },
  };
}
