import { Color, Vector3 } from 'three';
import { audio } from '../../audio';
import type { Crawler } from '../../game/crawler';
import type { Game } from '../../game/game';
import type { GuideHandle } from '../../game/guided';
import type { V3 } from '../../game/level';
import { T } from '../../tuning';
import {
  BAY_CRAWLERS, BAY_MOUTHS, BRINE_JOINT, COIL_GALLERY_CHECKPOINT, GALLERY, GALLERY_COUNT_SEEN, GALLERY_FIGHT_CLEAR,
  GALLERY_ROUTES, GALLERY_SCREENS, JOINT, PUMP_GALLERY_CHECKPOINT, TRENCH, TRENCH_FLOOR,
} from './gallery-layout';
import { groundNavigation } from './ground-navigation';
import { GALLERY_OPEN } from './pump-layout';
import { ringValves } from './ring-valves';

const countLines = [
  { who: 'spark', text: 'Fourteen seventy-two.' },
  { who: 'spark', text: 'My last idea was fire.' },
  { who: 'player', text: "This one's water." },
] as const;

function underBrine({ x, z }: { x: number; z: number }) {
  return x > TRENCH.x0 && x < TRENCH.x1 && z > TRENCH.z0 && z < TRENCH.z1;
}

export function galleryBeats(g: Game) {
  g.emit(GALLERY_OPEN);
  const joint = g.fracts.find(({ def }) => def.id === BRINE_JOINT)!;
  const navigate = groundNavigation(g.physics, GALLERY_ROUTES);
  const mouthTargets = BAY_MOUTHS.map((pos) => new Vector3(...pos));
  const crawlers = BAY_CRAWLERS.map((home) => {
    const unit = g.spawnEnemy('crawler', new Vector3(...home), false, undefined, false) as Crawler;
    unit.hold = true;
    let nextQuery = -1;
    let waypoint: Vector3 | null = null;
    unit.chasePoint = (from) => {
      if (g.time.now >= nextQuery) {
        const p = g.player.pos;
        const target = p.x > 96 && p.x < 121 && p.z > -26.75 && g.zone?.id === GALLERY
          ? p : mouthTargets[p.x >= JOINT[0] ? 0 : 1];
        waypoint = navigate(from, target, true);
        nextQuery = g.time.now + T.brineGallery.navRefresh;
      }
      return waypoint;
    };
    return unit;
  });
  const screens = GALLERY_SCREENS.map((screen) => {
    const face = new Vector3(...screen.pos), spark = new Vector3(...screen.spark);
    const lamp = g.addLamp({
      pos: screen.spark, color: 0xc6ffe5, intensity: 12, dist: 4.5,
      spot: { dir: face.clone().sub(spark).normalize().toArray(), angle: 0.36, len: 2, beam: 0.08 },
    });
    lamp.on = false;
    return { ...screen, face, spark, lamp };
  });

  let inGallery = false, released = false, vented = false, fallen = 0;
  let count: GuideHandle | undefined, staged: typeof screens[number] | undefined;

  /** The fall lands: cold vapour rolls out of the trench both ways and lifts off the lip. */
  function splash() {
    const vapor = new Color(0x9fb9bd), frost = new Color(0xbbedff), at = new Vector3(), v = new Vector3(), n = 84;
    for (let i = 0; i < n; i++) {
      const u = (i / (n - 1) - 0.5) * 2, side = i % 2 ? 1 : -1, wild = Math.sin(i * 12.9898) * 0.5 + 0.5;
      at.set(JOINT[0] + u * 7.6, TRENCH_FLOOR + 0.12 + 0.3 * wild, JOINT[2] + side * (0.3 + wild * 1.5));
      v.set(u * 1.4 + Math.sin(i * 7.1) * 0.5, 0.35 + wild * 0.9, side * (0.9 + wild * 2.2));
      g.fx.smoke.spawn(at, v, vapor, 0.5 + wild * 0.55, 1.1 + wild * 1.3, -0.12, 1.5, 0.95, 0.17);
      if (i % 2) g.fx.glow.spawn(at, v.multiplyScalar(1.7), frost, 0.03 + wild * 0.04, 0.5 + wild * 0.3, 2.4, 1.1);
    }
  }

  function ventBrine() {
    vented = true;
    const [x, y, z] = JOINT;
    const at = new Vector3(x, y, z);
    audio.play('steam_burst', { pos: at, pitch: 0.76, volume: 0.82 });
    g.fx.flash(at, 0x99edff, 52, 13, 0.24);
    g.after(T.brineGallery.fallTime, () => {
      for (const unit of crawlers) {
        if (!unit.dead && underBrine(unit.pos)) unit.applyFrost(T.combat.frostThreshold);
      }
      if (!g.player.dead && g.zone?.id === GALLERY && underBrine(g.player.pos)) {
        g.player.frostSlow = Math.max(g.player.frostSlow, T.brineGallery.spraySlow);
      }
    });
  }

  function checkpoint(from: V3, yaw: number) {
    g.checkpoint.pos.set(...from);
    g.checkpoint.yaw = yaw;
  }

  return {
    update(dt: number) {
      if (joint.broken && !vented) ventBrine();
      if (vented && fallen < 0.26 && (fallen += dt) >= 0.26) splash();
      if (g.player.dead) return;
      if (staged) {
        g.spark.position.lerp(staged.spark, 1 - Math.exp(-dt * 8));
        g.spark.lookAt(staged.face);
      }
      const p = g.player.pos;
      const here = g.zone?.id === GALLERY;
      if (here && !inGallery) {
        if (p.x >= JOINT[0]) checkpoint(PUMP_GALLERY_CHECKPOINT, Math.PI / 2);
        else checkpoint(COIL_GALLERY_CHECKPOINT, -Math.PI / 2);
      }
      inGallery = here;

      if (!g.flags.has(GALLERY_FIGHT_CLEAR) && crawlers.every((unit) => unit.dead)) g.emit(GALLERY_FIGHT_CLEAR);
      if (!here) return;
      if (!released) {
        const eye = g.player.eye();
        const seesRobot = crawlers.some((unit) => !unit.dead && unit.chest.distanceTo(eye) < T.brineGallery.sightRange
          && g.physics.los(eye, unit.chest));
        if (seesRobot || (p.x > 99 && p.x < 118)) {
          released = true;
          for (const unit of crawlers) unit.hold = false;
          if (!joint.broken) {
            g.say('spark', 'Brine pipe, right above them. Hit the joint.', {
              key: BRINE_JOINT, limit: 1, maxWait: 3,
              valid: () => !g.player.dead && g.zone?.id === GALLERY && !joint.broken && !g.flags.has(GALLERY_FIGHT_CLEAR),
            });
          }
        }
      }
      if (!g.flags.has(GALLERY_FIGHT_CLEAR) || g.flags.has(GALLERY_COUNT_SEEN) || count) return;

      const screen = screens.find((screen) => screen.inPassage(p) && g.physics.los(g.player.eye(), screen.face));
      if (!screen) return;
      count = g.guided(screen.face, [...countLines], {
        id: 'gallery-resident-count', zoom: 0.05, linger: T.brineGallery.countLinger, maxHold: 22, breakOnDamage: false,
        valid: () => g.zone?.id === GALLERY && screen.inPassage(g.player.pos) && g.physics.los(g.player.eye(), screen.face),
        onStart: () => {
          staged = screen;
          screen.lamp.on = true;
          if (!g.physics.los(g.player.eye(), g.spark.position)) g.spark.position.copy(screen.spark);
        },
        onEnd: (reason) => {
          screen.lamp.on = false;
          staged = undefined;
          count = undefined;
          if (reason === 'done' || reason === 'skipped') g.emit(GALLERY_COUNT_SEEN);
        },
      });
    },
    stagingSpark() { return Boolean(staged); },
    onRespawn() {
      count?.cancel();
      for (const unit of crawlers) {
        if (!unit.dead && unit.pos.distanceTo(g.player.pos) < T.brineGallery.recoveryRadius) unit.warp(unit.home);
      }
    },
    objective() {
      if (!g.flags.has(GALLERY_FIGHT_CLEAR)) return 'Clear the crawlers in the dosing bay.';
      if (!g.flags.has(GALLERY_COUNT_SEEN)) return 'Follow the passage past the dosing bay.';
      const valves = ringValves(g.flags);
      if (valves.bothTurned) return 'Return to the Tower Hall.';
      return valves.supplyShut ? 'Follow the gallery to the drain valve in the Coil Vault.' : 'Follow the gallery to the supply valve in the Pump Hall.';
    },
  };
}
