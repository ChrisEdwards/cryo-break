import * as THREE from 'three';
import { Crawler } from '../../game/crawler';
import type { Enemy } from '../../game/enemies';
import type { Game } from '../../game/game';
import { Harvester, swingBody } from '../../game/harvester';
import { T } from '../../tuning';
import { growTowerEffects } from './grow-tower';
import { BASIN, BASIN_ICE, CHANNEL_FLOOR, HALL_FLOOR, HALL_ENTRY, RETURN_CHECKPOINT, TENDING_DECK, TOWER_SHUTTER } from './tower-layout';
import { hallSlab } from './tower-hall';
import { towerNavigation } from './tower-navigation';
import { towerClimbs, towerGrips, towerIceClimbs, towerPatrol } from './tower-rails';

export const TOWER_RETURN = 'tower-hall-return';
const HALL_PULL = new THREE.Vector3(...HALL_ENTRY);

export function towerHallBeats(g: Game) {
  const updateGrowTowers = growTowerEffects(g);
  // The station's dim reflection level is calibrated for painted metal. The exposed
  // foil picks up more of the same environment through its puckered surface.
  const foil = g.mats.farmQuilt;
  if (foil instanceof THREE.MeshStandardMaterial) {
    foil.envMap = g.scene.environment;
    foil.envMapIntensity = 1.12;
    foil.onBeforeCompile = (shader) => {
      // The shared station probe has cyan and orange fixtures. Keep their shapes
      // in the foil reflections, with the softer color of the hall's white fixtures.
      const env = THREE.ShaderChunk.envmap_physical_pars_fragment.replaceAll('envMapColor.rgb',
        'mix(vec3(dot(envMapColor.rgb, vec3(0.2126, 0.7152, 0.0722))), envMapColor.rgb, 0.12)');
      shader.fragmentShader = shader.fragmentShader.replace('#include <envmap_physical_pars_fragment>', env);
    };
  }
  let roster: Enemy[] = [];
  let opened = false, returning = false, sealed = false;
  let groundTarget = towerNavigation(g, false);
  const playerTarget = () => g.player.pos.x < 68 ? HALL_PULL : g.player.pos;
  const navigate = (from: THREE.Vector3, to: THREE.Vector3) => groundTarget(from, to);
  function harvester(start: number, alerted = false) {
    const grip = new THREE.Vector3(...towerGrips.grips[start]);
    const feet = swingBody(grip, grip, 0);
    const unit = g.spawnEnemy('harvester', feet, alerted, undefined, false) as Harvester;
    unit.hold = !alerted;
    unit.setup({ graph: towerGrips, climbs: returning ? towerIceClimbs : towerClimbs,
      patrol: towerPatrol, groundTarget: navigate, playerTarget }, start);
    roster.push(unit);
  }
  function robot(type: 'crawler' | 'wasp', point: [number, number, number], alerted = false) {
    const unit = g.spawnEnemy(type, new THREE.Vector3(...point), alerted, undefined, false);
    unit.hold = !alerted;
    if (unit instanceof Crawler) {
      let nextQuery = 0;
      let waypoint: THREE.Vector3 | null = null;
      unit.chasePoint = (from) => {
        if (g.time.now >= nextQuery) {
          waypoint = navigate(from, playerTarget());
          nextQuery = g.time.now + 0.16;
        }
        return waypoint;
      };
    }
    roster.push(unit);
  }

  harvester(towerPatrol[0]);
  robot('crawler', [120, HALL_FLOOR, -106]);
  robot('crawler', [98, CHANNEL_FLOOR, -122]);

  return {
    update() {
      updateGrowTowers();
      const p = g.player.pos;
      if (!opened && p.x >= 70 && p.z < -88) {
        opened = true;
        for (const e of roster) { e.hold = false; e.alert(); }
      }
      if (sealed && roster.every((e) => e.dead)) {
        g.unseal([TOWER_SHUTTER]);
        sealed = false;
      }
    },
    onEmit(id: string) {
      if (id !== TOWER_RETURN) return;
      // Only a level-preview event. Arm it well inside the hall, so no player or respawn is on the wrong side.
      const p = g.player.pos;
      if (returning || p.y < TENDING_DECK - 0.3 ||
          p.y > TENDING_DECK + 0.7 || p.x < 72 || p.x > 143 || p.z > -92 || p.z < -138) return false;
      for (const e of roster) if (!e.dead) g.removeEnemy(e);
      roster = [];
      opened = returning = sealed = true;
      g.seal([TOWER_SHUTTER]);
      g.checkpoint.pos.set(...RETURN_CHECKPOINT);
      g.checkpoint.yaw = Math.PI;
      const geometry = hallSlab(BASIN, BASIN_ICE, 0.6);
      const material = new THREE.MeshPhysicalMaterial({
        color: 0x6ca8aa, roughness: 0.22, metalness: 0.25, clearcoat: 0.75,
        emissive: 0x153030, emissiveIntensity: 0.2,
      });
      const ice = new THREE.Mesh(geometry, material);
      ice.name = 'tower-hall frozen basin';
      ice.receiveShadow = true;
      g.scene.add(ice);
      g.physics.addStaticTrimesh(geometry);
      g.level.iceFloors.push({ min: [87, BASIN_ICE - 0.09, -119], max: [113, BASIN_ICE + T.player.radius, -94.5] });
      groundTarget = towerNavigation(g, true);
      harvester(towerPatrol[3], true);
      harvester(towerPatrol[1], true);
      robot('wasp', [91, BASIN_ICE + 3.5, -112.5], true);
      robot('wasp', [112, BASIN_ICE + 4, -99.5], true);
      robot('crawler', [100, BASIN_ICE, -100], true);
    },
    checkpointAllowed() { return !sealed; },
    objective() {
      if (roster.some((e) => !e.dead)) return 'Clear the Tower Hall.';
      return 'Tower Hall clear.';
    },
  };
}
