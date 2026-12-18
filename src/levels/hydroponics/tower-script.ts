import * as THREE from 'three';
import { audio } from '../../audio';
import { Crawler } from '../../game/crawler';
import type { Enemy } from '../../game/enemies';
import type { Game } from '../../game/game';
import { Harvester, swingBody } from '../../game/harvester';
import { T } from '../../tuning';
import { growTowerEffects } from './grow-tower';
import { towerAir } from './tower-air';
import { irrigationGauge } from './tower-architecture';
import { TOWER_FIRST_CLEAR } from './pump-layout';
import { GLAZE } from './tower-drainage';
import { BASIN, BASIN_ICE, CHANNEL_FLOOR, HALL_FLOOR, HALL_ENTRY, RETURN_CHECKPOINT, TENDING_DECK,
  TOWER_HALL, TOWER_SHUTTER, TOWER_TRANSFER, VAULT_PANELS } from './tower-layout';
import { hallSlab, towerRoof } from './tower-hall';
import { towerBounceLight } from './tower-light';
import { towerNavigation } from './tower-navigation';
import { towerClimbs, towerGrips, towerIceClimbs, towerPatrol } from './tower-rails';
import { channelRunoff, illuminateTowerIce } from './tower-water';

export const TOWER_RETURN = 'tower-hall-return';
const HALL_PULL = new THREE.Vector3(...HALL_ENTRY);

export function towerHallBeats(g: Game) {
  const clock = new THREE.Uniform(0), flow = new THREE.Uniform(0);
  const fixtures = VAULT_PANELS.map(([x, z]) => [x, towerRoof(x, z) - 1.11, z] as const);
  const updateGrowTowers = growTowerEffects(g, fixtures);
  towerBounceLight(g, fixtures);
  const updateGauge = irrigationGauge(g);
  const sceneAir = towerAir(g, clock);
  const runoff = channelRunoff(clock, flow);
  const returns = [{ kind: 'trickle', pos: [106, CHANNEL_FLOOR, -121.4] },
    { kind: 'trickle', pos: [100.3, BASIN_ICE, -114.8] }] as const;
  const waterSounds = returns.map(({ kind, pos }) => ({ kind, pos: [...pos] as [number, number, number] }));
  g.scene.add(runoff);
  g.tagZone(runoff, new THREE.Vector3(119, CHANNEL_FLOOR, -121));
  illuminateTowerIce(g.mats[GLAZE] as THREE.MeshStandardMaterial, clock, flow, 'glaze');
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
  let opened = false, sealed = false, musicQuiet = false;
  let well = 1;
  let returnStart: number | null = null;
  let groundTarget = towerNavigation(g, false);
  const playerTarget = () => g.player.pos.x < 68 ? HALL_PULL : g.player.pos;
  const navigate = (from: THREE.Vector3, to: THREE.Vector3) => groundTarget(from, to);
  function harvester(start: number, alerted = false) {
    const grip = new THREE.Vector3(...towerGrips.grips[start]);
    const feet = swingBody(grip, grip, 0);
    const unit = g.spawnEnemy('harvester', feet, alerted, undefined, false) as Harvester;
    unit.hold = !alerted;
    unit.setup({ graph: towerGrips, climbs: returnStart !== null ? towerIceClimbs : towerClimbs,
      patrol: towerPatrol, groundTarget: navigate, playerTarget, onGrip: sceneAir.onGrip }, start);
    roster.push(unit);
    return unit;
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

  const openingHarvester = harvester(towerPatrol[0]);
  robot('crawler', [120, HALL_FLOOR, -106]);
  robot('crawler', [98, CHANNEL_FLOOR, -122]);

  return {
    update(dt: number) {
      clock.value = g.time.now;
      updateGrowTowers(returnStart === null ? null : clock.value - returnStart);
      sceneAir.update(dt, returnStart !== null);
      const p = g.player.pos;
      const inHall = g.zone?.id === TOWER_HALL || g.zone?.id === TOWER_TRANSFER;
      if (!opened && inHall && (openingHarvester.alerted || (p.x >= 70 && p.z < -88))) {
        opened = true;
        for (const e of roster) { e.hold = false; e.alert(); }
      }
      if (returnStart === null && roster.every((e) => e.dead) && !g.flags.has(TOWER_FIRST_CLEAR)) g.emit(TOWER_FIRST_CLEAR);
      const quiet = inHall && !opened;
      if (quiet !== musicQuiet) {
        musicQuiet = quiet;
        if (quiet) audio.stopMusic();
        else audio.startMusic();
      }
      if (sealed) {
        const left = roster.filter((e) => !e.dead).length;
        // Freezing already put a walkable lid on the sump. Each cleared threat advances the remaining water.
        well = left ? THREE.MathUtils.damp(well, left / roster.length * 0.58, 2.4, dt) : 0;
        flow.value = left ? 0.38 + 0.62 * left / roster.length : 0;
        updateGauge(well);
        if (!left) {
          runoff.visible = false;
          for (const sound of waterSounds) g.level.sounds.splice(g.level.sounds.indexOf(sound), 1);
          g.unseal([TOWER_SHUTTER]);
          sealed = false;
        }
      }
    },
    onEmit(id: string) {
      if (id !== TOWER_RETURN) return;
      // Only a level-preview event. Arm it well inside the hall, so no player or respawn is on the wrong side.
      const p = g.player.pos;
      if (returnStart !== null || p.y < TENDING_DECK - 0.3 ||
          p.y > TENDING_DECK + 0.7 || p.x < 72 || p.x > 143 || p.z > -92 || p.z < -138) return false;
      for (const e of roster) if (!e.dead) g.removeEnemy(e);
      roster = [];
      opened = sealed = true;
      returnStart = g.time.now;
      g.seal([TOWER_SHUTTER]);
      g.checkpoint.pos.set(...RETURN_CHECKPOINT);
      g.checkpoint.yaw = Math.PI;
      const geometry = hallSlab(BASIN, BASIN_ICE, 0.6);
      const material = new THREE.MeshPhysicalMaterial({
        color: 0x697c7f, roughness: 0.28, metalness: 0.37, clearcoat: 0.75, clearcoatRoughness: 0.18,
        emissive: 0x1e2529, emissiveIntensity: 0.21, envMapIntensity: 0.69,
      });
      illuminateTowerIce(material, clock, flow, 'ice');
      const ice = new THREE.Mesh(geometry, material);
      ice.name = 'tower-hall frozen basin';
      ice.receiveShadow = true;
      g.scene.add(ice);
      g.tagZone(ice, new THREE.Vector3(100, BASIN_ICE, -111));
      g.physics.addStaticTrimesh(geometry);
      g.level.iceFloors.push({ min: [87, BASIN_ICE - 0.09, -119], max: [113, BASIN_ICE + T.player.radius, -94.5] });
      groundTarget = towerNavigation(g, true);
      well = 0.58;
      updateGauge(well);
      flow.value = 1;
      runoff.visible = true;
      sceneAir.returnVisit();
      g.level.sounds.push(...waterSounds);
      harvester(towerPatrol[3], true);
      harvester(towerPatrol[1], true);
      robot('wasp', [91, BASIN_ICE + 3.5, -112.5], true);
      robot('wasp', [112, BASIN_ICE + 4, -99.5], true);
      robot('crawler', [100, BASIN_ICE, -100], true);
    },
    isReturn() { return returnStart !== null; },
    checkpointAllowed() { return !sealed; },
    objective() {
      if (roster.some((e) => !e.dead)) return 'Clear the Tower Hall.';
      return 'Tower Hall clear.';
    },
  };
}
