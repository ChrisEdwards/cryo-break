import * as THREE from 'three';
import { audio } from '../../audio';
import type { EmitterDef } from '../../audio/emitters';
import type { Enemy } from '../../game/enemies';
import type { Game } from '../../game/game';
import { T } from '../../tuning';
import { growTowerEffects } from './grow-tower';
import { towerAir } from './tower-air';
import { irrigationGauge } from './tower-architecture';
import { JACKET_LANE } from './jacket-layout';
import { NURSERY } from './nursery';
import { HEADER, TOWER_FIRST_CLEAR } from './pump-layout';
import { DRAIN_OPEN, drainLine, ringValves, SUPPLY_SHUT } from './ring-valves';
import { GLAZE } from './tower-drainage';
import { PIPE_X, PIPE_Z } from './tower-drum';
import { BASIN, BASIN_FLOOR, BASIN_ICE, CHANNEL_FLOOR, GARDEN_OPEN, GARDEN_PORTAL, HALL_FLOOR, TENDING_DECK, TOWER_HALL, TOWER_SHUTTER,
  TOWER_TRANSFER, VAULT_PANELS } from './tower-layout';
import { hallSlab, towerRoof } from './tower-hall';
import { hallLight, vaultPanels } from './hall-ring';
import { airlockBounce } from './tower-light';
import { towerPatrol } from './tower-rails';
import { freezeBasin, HARVESTER_INTRO, towerReturn } from './tower-return';
import { towerKeycard } from './tower-keycard';
import { towerRobots } from './tower-robots';
import { channelRunoff, illuminateTowerIce } from './tower-water';

/** Dev only: starts the return fight from the tending deck, without turning the valves. */
export const TOWER_RETURN = 'tower-hall-return';
/** Every room that can have the hall in view. */
const HALL_VIEWS = [TOWER_HALL, TOWER_TRANSFER, NURSERY, HEADER, JACKET_LANE];
/** How full the main is when the player comes back. */
const MAIN_LEVEL = 0.58;
const HATCH = new THREE.Vector3(GARDEN_PORTAL.x, TENDING_DECK + 1.9, -84.3);
const PIPE = new THREE.Vector3(PIPE_X, TENDING_DECK + 1, PIPE_Z);

export function towerHallBeats(g: Game) {
  const clock = new THREE.Uniform(0), flow = new THREE.Uniform(0);
  const fixtures = VAULT_PANELS.map(([x, z]) => [x, towerRoof(x, z) - 1.11, z] as const);
  const updateGrowTowers = growTowerEffects(g, fixtures);
  airlockBounce(g);
  const updateGauge = irrigationGauge(g);
  const sceneAir = towerAir(g, clock);
  const runoff = channelRunoff(clock, flow);
  const returns = [{ kind: 'trickle', pos: [106, CHANNEL_FLOOR, -121.4] },
    { kind: 'trickle', pos: [100.3, BASIN_ICE, -114.8] }] as const;
  const waterSounds = returns.map(({ kind, pos }) => ({ kind, pos: [...pos] as [number, number, number] }));
  // The same channel with the pumps still feeding the main: a steady stream, and no ice yet.
  const stream: EmitterDef[] = [
    { kind: 'pipe_water', pos: [123.4, CHANNEL_FLOOR + 0.1, -121.6], water: { rush: T.drainLine.hallRush } },
    { kind: 'pipe_water', pos: [99.8, CHANNEL_FLOOR, -118.4], water: { rush: T.drainLine.hallRush } },
    { kind: 'trickle', pos: [97.4, BASIN_FLOOR + 0.1, -105.4] },
  ];
  let streaming = false;
  g.scene.add(runoff.mesh);
  g.tagZone(runoff.mesh, new THREE.Vector3(119, CHANNEL_FLOOR, -121));
  illuminateTowerIce(g.mats[GLAZE] as THREE.MeshStandardMaterial, clock, flow, 'glaze');
  // Built with the level, so its shader is ready before the first look at the rink.
  const iceGeometry = hallSlab(BASIN, BASIN_ICE, 0.6);
  const iceMaterial = new THREE.MeshPhysicalMaterial({
    color: 0x3f6d5f, roughness: 0.22, metalness: 0.2, clearcoat: 0.9, clearcoatRoughness: 0.1,
    emissive: 0x1c4a3c, emissiveIntensity: 0.3, envMap: g.scene.environment, envMapIntensity: 0.05, // almost none: the studio's white panel came up as a cyan glow at the ramp's foot
  });
  illuminateTowerIce(iceMaterial, clock, flow, 'ice', hallLight(vaultPanels(towerRoof)));
  const ice = new THREE.Mesh(iceGeometry, iceMaterial);
  ice.name = 'tower-hall frozen basin';
  ice.receiveShadow = true;
  ice.visible = false;
  g.scene.add(ice);
  g.tagZone(ice, new THREE.Vector3(100, BASIN_ICE, -111));
  const hatchLight = g.addLamp({ pos: [100, TENDING_DECK + 3, -81], color: 0xffc98a, intensity: 55, dist: 11 });
  hatchLight.on = false;

  const field = towerRobots(g, false, sceneAir.onGrip);
  const openingHarvester = field.harvester(towerPatrol[0], towerPatrol);
  openingHarvester.waiting = true;
  const roster: Enemy[] = [openingHarvester, field.robot('crawler', [120, HALL_FLOOR, -106]), field.robot('crawler', [98, CHANNEL_FLOOR, -122])];
  const keycard = towerKeycard(g, field);
  // A new kind of robot gets one line, the first time you see it swing, before it has seen you.
  // Not looking its way, you are told a moment after you walk into the open.
  let introduced = Infinity, inOpen = 0;
  const introduce = (open: boolean, dt: number) => {
    if (introduced < Infinity || openingHarvester.dead) return;
    if (g.player.pos.x > T.towerHall.introCue) openingHarvester.waiting = false;
    if (g.player.pos.x < T.towerHall.introFrom) return; // the deck overhead still hides it
    if (open) inOpen += dt;
    const at = openingHarvester.chest.project(g.camera), edge = T.towerHall.introEdge;
    const seen = at.z < 1 && Math.abs(at.x) < edge && Math.abs(at.y) < edge && g.physics.los(g.player.eye(), openingHarvester.chest);
    if (!seen && inOpen < T.towerHall.introWait) return;
    introduced = g.time.now;
    g.say('spark', 'Harvester. It climbs the towers. Look up.', { priority: 'story', group: HARVESTER_INTRO, maxWait: 3, finish: true, valid: () => !openingHarvester.dead && !g.player.dead });
  };
  let opened = false, musicQuiet = false;
  let well = 1, frostFrom: number | null = null;
  const fight = towerReturn(g, sceneAir.onGrip, () => {
    runoff.mesh.visible = false;
    for (const sound of waterSounds) g.level.sounds.splice(g.level.sounds.indexOf(sound), 1);
    audio.play('hull_groan', { pos: PIPE, pitch: 1.2, volume: 0.9 });
  });

  /** The drain is open and the main is still being fed. It starts while the player is at the valve, out of sight of the hall. */
  function startStream() {
    streaming = true;
    flow.value = T.drainLine.hallFlow;
    runoff.mesh.visible = true;
    g.level.sounds.push(...stream);
  }

  /** Freeze the basin, start the runoff and post the robots. Only ever out of the player's sight, or from the dev event. */
  function setReturn(frost: number) {
    frostFrom = frost;
    ice.visible = true;
    freezeBasin(g.physics, iceGeometry);
    g.level.iceFloors.push({ min: [87, BASIN_ICE - 0.09, -119], max: [113, BASIN_ICE + T.player.radius, -94.5] });
    updateGauge(well = MAIN_LEVEL);
    flow.value = 1;
    runoff.mesh.visible = true;
    runoff.meetIce();
    if (streaming) for (const sound of stream) g.level.sounds.splice(g.level.sounds.indexOf(sound), 1);
    streaming = false;
    g.level.sounds.push(...waterSounds);
    fight.stage();
  }

  return {
    update(dt: number) {
      clock.value = g.time.now;
      updateGrowTowers(frostFrom === null ? null : clock.value - frostFrom);
      sceneAir.update(dt, frostFrom !== null);
      if (!streaming && fight.phase === 'away' && drainLine(g.flags) === 'fed') startStream();
      if (fight.phase === 'away' && ringValves(g.flags).bothTurned && g.flags.has(TOWER_FIRST_CLEAR)
        && g.zone && !HALL_VIEWS.includes(g.zone.id)) setReturn(-Infinity);
      const p = g.player.pos;
      const inHall = g.zone?.id === TOWER_HALL || g.zone?.id === TOWER_TRANSFER;
      const open = p.x >= 70 && p.z < -88;
      if (inHall && !opened) introduce(open, dt);
      if (!opened && inHall && (openingHarvester.alerted || p.x > T.towerHall.introTo && p.z < -88 || (open && g.time.now - introduced > T.towerHall.introHold))) {
        opened = true;
        for (const e of roster) { e.hold = false; e.alert(); }
      }
      if (!g.flags.has(TOWER_FIRST_CLEAR) && roster.every((e) => e.dead)) g.emit(TOWER_FIRST_CLEAR);
      keycard.update();
      const quiet = inHall && !opened;
      if (quiet !== musicQuiet) {
        musicQuiet = quiet;
        if (quiet) audio.stopMusic();
        else audio.startMusic();
      }
      fight.update();
      if (fight.phase === 'fight' || fight.phase === 'won') {
        // Freezing already put a walkable lid on the sump. Each cleared threat advances the remaining water.
        const left = fight.remaining();
        well = THREE.MathUtils.damp(well, left * MAIN_LEVEL, left ? 2.4 : 3.6, dt);
        flow.value = THREE.MathUtils.damp(flow.value, left && 0.38 + 0.62 * left, 5, dt);
        updateGauge(well < 0.004 ? 0 : well);
      }
    },
    onEmit(id: string) {
      if (id === GARDEN_OPEN) {
        // Warm air meets the cold hall.
        hatchLight.on = true;
        audio.play('pod_hiss', { pos: HATCH, pitch: 0.72, volume: 1 });
        for (let i = 0; i < 34; i++) {
          g.fx.smoke.spawn(HATCH.clone().add(new THREE.Vector3((i / 33 - 0.5) * 4.1, (i * 0.37) % 1 * 3.2 - 1.3, 0)),
            new THREE.Vector3((i % 5 - 2) * 0.35, 0.25 + (i % 3) * 0.3, -1.6 - (i % 4) * 0.7),
            new THREE.Color(0.82, 0.68, 0.5), 0.9 + (i % 4) * 0.25, 1.3 + (i % 5) * 0.25, 0.12, 2.1, 1.5, 0.11); // big and thin: the camera is close
        }
      }
      if (id !== TOWER_RETURN) return;
      // The dev shortcut into the fight, from anywhere on the deck. It leaves the level as a real run would.
      const p = g.player.pos;
      if (fight.phase === 'fight' || fight.phase === 'won' || p.y < TENDING_DECK - 0.3 ||
          p.y > TENDING_DECK + 0.7 || p.x < 72 || p.x > 143 || p.z > -92 || p.z < -138) return false;
      for (const e of roster) if (!e.dead) g.removeEnemy(e);
      opened = true;
      for (const flag of [SUPPLY_SHUT, DRAIN_OPEN]) g.flags.add(flag);
      g.emit(TOWER_FIRST_CLEAR);
      keycard.settle();
      if (fight.phase === 'away') setReturn(g.time.now);
      fight.begin();
    },
    onRespawn() { fight.onRespawn(); keycard.onRespawn(); },
    dispose() { sceneAir.dispose(); fight.dispose(); },
    onCard() { keycard.onCard(); },
    placeSpark(dt: number) { return fight.placeSpark(dt) || keycard.placeSpark(dt); },
    isReturn() { return fight.phase !== 'away'; },
    fighting() { return fight.phase === 'fight'; },
    roster() {
      if (fight.phase === 'fight') return fight.left();
      const ambush = keycard.left();
      return ambush.length ? ambush : null;
    },
    checkpointAllowed() { return !g.sealed.has(TOWER_SHUTTER); },
    objective() {
      if (g.flags.has(GARDEN_OPEN)) return 'The garden door is open. Cross the bridge and go in.';
      if (fight.phase === 'won') return 'Tower Hall clear.';
      if (fight.phase === 'set') return 'Both valves are turned. Cross the bridge to the garden door.';
      if (fight.phase === 'fight') return 'Clear the Tower Hall.';
      return keycard.objective();
    },
  };
}
