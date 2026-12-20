import * as THREE from 'three';
import { audio } from '../../audio';
import type { Game, Lamp } from '../../game/game';
import { STRIKE_LOSSES } from '../../game/sleepers';
import type { LevelScript } from '../types';
import { HATCH_X, HATCH_Z, type LiftCar, plateTexture, ROOF_Y } from '../shared/liftcar';
import { hangingSpireRopes, makeSpireCar, SERVICE_SILL, SPIRE, spireLandingLabel } from '../shared/spire-shaft';
import { BYPASS, CAR_ROOF, FREIGHT_LIFT_HEARD, GATE_X, inShaft, LOBBY_ENTRY_X, SERVICE_CENTRE_Z, SERVICE_DOOR_X, SERVICE_YAW, SHAFT_RUNG_Z, STRANDED_Y, TRANSFER_X } from './layout';
import { NURSERY } from './nursery';
import { nurseryBeats } from './nursery-script';
import { towerHallBeats } from './tower-script';
import { GARDEN_AIRLOCK, GARDEN_OPEN, TENDING_DECK, TOWER_EXITS_OPEN, TOWER_HALL, TOWER_TRANSFER } from './tower-layout';
import { heatReadoutBeat } from './heat-readout';
import { quarantineBeats } from './quarantine-script';
import { HEADER, PUMP_HALL } from './pump-layout';
import { pumpHallBeats } from './pump-script';
import { gardenBriefing, valveAnnouncements } from './ring-dialogue';
import { ringValves } from './ring-valves';
import { GALLERY } from './gallery-layout';
import { galleryBeats } from './gallery-script';
import { COIL_VAULT } from './coil-layout';
import { coilBeats } from './coil-script';
import { ARCHIVE } from './archive-layout';
import { JACKET_LANE } from './jacket-layout';
import { jacketBeats } from './jacket-script';
import { arrivalCheckpoints } from './ring-checkpoints';
import { heartBeats } from './heart-script';
import { CONFESSION_DONE, HEART, HEART_PASSAGE, MAIN_DECK } from './heart-layout';
import { LAST_CLIMB, RISER, TANK, TANK_FIGHT_CLEAR } from './riser-layout';
import { endingBeats } from './riser-script';

const UNLATCH_AT = 0.8;
const SWING_TIME = 0.7;
const AMBER = 0xffbf80;

export function hydroponicsScript(g: Game): LevelScript {
  let car: LiftCar, workLight: Lamp;
  let quarantine: ReturnType<typeof quarantineBeats>;
  let tower: ReturnType<typeof towerHallBeats>;
  let nursery: ReturnType<typeof nurseryBeats>;
  let pump: ReturnType<typeof pumpHallBeats>;
  let gallery: ReturnType<typeof galleryBeats>;
  let coil: ReturnType<typeof coilBeats>;
  let jacket: ReturnType<typeof jacketBeats>;
  let heart: ReturnType<typeof heartBeats>;
  let ending: ReturnType<typeof endingBeats>;
  const briefing = gardenBriefing(g);
  const announceValves = valveAnnouncements(g, () => g.zone?.id !== GALLERY && pump.quiet() && coil.quiet(), () => g.zone?.id === TOWER_HALL);
  const placeCheckpoint = arrivalCheckpoints(g, () => tower.checkpointAllowed());
  let elapsed = 0, unlatched = false, open = false, goalGiven = false;
  const sparkAim = new THREE.Vector3(), sparkTarget = new THREE.Vector3();
  const atLatch = () => car.local(HATCH_X + 0.38, ROOF_Y + 0.43, HATCH_Z + 0.68);
  return {
    init() {
      g.sleepers.lose(STRIKE_LOSSES, { duration: 0 });
      car = makeSpireCar(g, STRANDED_Y, false);
      car.drawScreen({
        deck: SPIRE.deck, state: 'BRAKE SET', ascending: false, arrived: false, active: true,
        gate: 'LOCKED', brake: 'SET', speed: 0, chevrons: null, pos01: (STRANDED_Y - SPIRE.y0) / (SPIRE.landing - SPIRE.y0),
        ticks: 2, from: 'D2', to: 'D3 HYDROPONICS', blink: 0,
      }, true);
      car.button.emissive.setHex(0xd14328);
      car.lamp.def.color = 0xff6638;
      car.lamp.def.intensity = 4;
      car.lamp.mat?.emissive.setHex(0xff784e);
      const landingLabel = spireLandingLabel();
      g.scene.add(landingLabel);
      const wayfinding = new THREE.Mesh(new THREE.PlaneGeometry(1.96, 0.28), new THREE.MeshBasicMaterial({
        map: plateTexture([[SPIRE.destination, 68, '#d5eadf']], 640, 102, '#142923', '#668776'),
      }));
      wayfinding.position.set(SERVICE_DOOR_X - 0.642, SERVICE_SILL + 2.83, SERVICE_CENTRE_Z);
      wayfinding.rotation.y = SERVICE_YAW;
      const signBacking = new THREE.Mesh(new THREE.BoxGeometry(0.079, 0.30, 2.02), g.mats.hullDark);
      signBacking.position.copy(wayfinding.position).x += 0.041;
      g.scene.add(signBacking, wayfinding);
      const ropes = hangingSpireRopes(g.scene, g.mats.pipe, STRANDED_Y);
      for (const item of [car.car, landingLabel, ...ropes, signBacking, wayfinding]) g.tagZone(item, item.position);
      workLight = g.addLamp({ pos: atLatch().toArray(), color: AMBER, intensity: 10, dist: 5.5 });
      quarantine = quarantineBeats(g);
      nursery = nurseryBeats(g);
      tower = towerHallBeats(g);
      pump = pumpHallBeats(g, briefing);
      gallery = galleryBeats(g);
      coil = coilBeats(g);
      jacket = jacketBeats(g);
      heart = heartBeats(g);
      ending = endingBeats(g);
    },
    start() {
      jacket.start();
      g.spark.position.copy(atLatch());
      g.player.pitch = 0.18;
      audio.play('lift_stop', { pos: car.local(2.44, 2.34, 0), pitch: 0.83, volume: 0.85 });
      g.fx.addTrauma(0.13);
    },
    update(dt) {
      if (!g.started) return;
      const prev = elapsed;
      elapsed += dt;
      if (prev === 0) {
        audio.stopMusic();
        // Stands in for the elevator scene, which reveals the meter in the car (docs/level-2/script.md §1).
        if (!g.flags.has('heat_readout')) {
          const { line, settle } = heatReadoutBeat(g);
          settle();
          g.say(line.who, line.text, { priority: 'story' });
        }
      }
      if (!unlatched && elapsed >= UNLATCH_AT) {
        unlatched = true;
        const latch = car.local(HATCH_X + 0.53, ROOF_Y + 0.05, HATCH_Z + 0.64);
        audio.play('lift_clack', { pos: latch, volume: 0.75, pitch: 1.23 });
        g.fx.sparkBurst(latch, new THREE.Vector3(0.5, 0.65, 0), 7, AMBER, 1.25);
      }
      if (unlatched && !open) {
        car.setHatch(THREE.MathUtils.smootherstep(elapsed, UNLATCH_AT, UNLATCH_AT + SWING_TIME));
        if (elapsed >= UNLATCH_AT + SWING_TIME) {
          open = true;
          g.level.ladders.push(car.serviceLadder());
          audio.play('door_bang', { pos: car.local(HATCH_X - 0.65, ROOF_Y, HATCH_Z + 0.55), pitch: 1.18, volume: 0.48 });
          audio.startMusic();
        }
      }
      if (!goalGiven && open && !g.player.dead && inShaft(g.player.pos) && g.player.pos.y > STRANDED_Y + 0.5) {
        goalGiven = true;
        // Why the whole level climbs toward the Foundry. It starts as you leave the car, to be over before the gun rack.
        g.say('spark', "The Foundry's right above us. Its freight lift has no motor, so HALCYON can't switch it off.", {
          priority: 'story', onStart: () => g.emit(FREIGHT_LIFT_HEARD),
        });
      }
      placeCheckpoint();
      quarantine.update(dt);
      nursery.update(dt);
      tower.update(dt);
      pump.update();
      gallery.update(dt);
      coil.update();
      jacket.update();
      heart.update(dt);
      ending.update(dt);
      announceValves();

      const p = g.player.pos;
      if (!g.player.dead && !tower.isReturn()) {
        briefing.gardenDoor(g.zone?.id === TOWER_HALL && p.y >= TENDING_DECK - 0.3 && Math.abs(p.x - 100) < 3.75 && p.z > -89.15);
      }
      if (!inShaft(p)) {
        workLight.on = false;
        return;
      }
      workLight.on = true;
      if (!open) sparkTarget.copy(atLatch());
      else if (p.y < CAR_ROOF - 0.18) sparkTarget.copy(car.local(HATCH_X + 0.45, ROOF_Y + 0.65, HATCH_Z + 0.27));
      else if (p.y < CAR_ROOF + 0.95 && p.x < -0.55 && p.z < SPIRE.z + HATCH_Z + 0.18) sparkTarget.copy(car.local(0.15, ROOF_Y + 1.03, -2.17));
      else if (p.y < CAR_ROOF + 0.95) sparkTarget.set(2.48, CAR_ROOF + 2.53, SHAFT_RUNG_Z - 0.53);
      else if (p.y < SERVICE_SILL - 0.3) sparkTarget.set(2.36, SERVICE_SILL + 1.18, SHAFT_RUNG_Z - 0.47);
      else sparkTarget.set(4.57, SERVICE_SILL + 1.85, SERVICE_CENTRE_Z - 0.44);
      sparkTarget.y += Math.sin(g.time.now * 3.0) * 0.045;
      g.spark.position.lerp(sparkTarget, 1 - Math.exp(-dt * 4));
      sparkAim.copy(p).y += 1.4;
      g.spark.lookAt(sparkAim);
      workLight.pos.copy(g.spark.position);
    },
    onEmit(id) { return tower.onEmit(id) ?? pump.onEmit(id) ?? coil?.onEmit(id) ?? heart?.onEmit(id) ?? ending?.onEmit(id); },
    hostilitiesHeld() { return heart.sheltered(); },
    dispose() { heart?.dispose(); },
    roster() { return tower.roster() ?? ending.roster(); },
    fractAllowed(id) { return pump.fractAllowed(id); },
    musicCue(zone) {
      if (tower.fighting()) return 'purge';
      if (zone.id === LAST_CLIMB || (zone.id === TANK && g.flags.has(TANK_FIGHT_CLEAR))) return 'aftermath';
      return [TOWER_HALL, TOWER_TRANSFER, HEADER, PUMP_HALL, GALLERY, COIL_VAULT, JACKET_LANE, ARCHIVE, GARDEN_AIRLOCK.zone, HEART_PASSAGE, HEART, RISER, TANK].includes(zone.id) ? 'cold' : 'cryobay';
    },
    checkpointAllowed() { return tower.checkpointAllowed(); },
    onRespawn() {
      nursery.onRespawn();
      tower.onRespawn();
      pump.onRespawn();
      gallery.onRespawn();
      coil.onRespawn();
      heart.onRespawn();
      ending.onRespawn();
    },
    onCard() { tower.onCard(); },
    onWeapon(id) {
      if (id === 'scatter') quarantine.onScatter();
    },
    placeSpark(dt) {
      if (!g.started) {
        g.spark.position.copy(atLatch());
        g.spark.lookAt(g.player.eye());
      }
      return inShaft(g.player.pos) || tower.placeSpark(dt) || gallery.stagingSpark() || heart.placeSpark(dt) || ending.placeSpark(dt);
    },
    objective() {
      const p = g.player.pos;
      if ([RISER, TANK, LAST_CLIMB].includes(g.zone?.id ?? '') || (g.zone?.id === HEART && g.flags.has(CONFESSION_DONE) && p.y > MAIN_DECK + 4)) return ending.objective();
      if ([GARDEN_AIRLOCK.zone, HEART_PASSAGE, HEART].includes(g.zone?.id ?? '')) return heart.objective();
      if (g.flags.has(GARDEN_OPEN) && g.zone?.id !== TOWER_HALL) return 'The garden door is open. Cross the bridge in the Tower Hall.';
      if (g.zone?.id === TOWER_TRANSFER && !tower.isReturn()) return 'Follow the transfer passage into the Tower Hall.';
      if (g.zone?.id === TOWER_HALL || g.zone?.id === TOWER_TRANSFER) {
        if (tower.isReturn() || !g.flags.has(TOWER_EXITS_OPEN)) return tower.objective();
        const { supplyShut, drainOpen } = ringValves(g.flags);
        if (supplyShut) return 'Take the south-west door to the drain valve in the Coil Vault.';
        if (drainOpen) return 'Take the east door to the supply valve in the Pump Hall.';
        return 'Turn both valves: the east door leads to the Pump Hall, the south-west door to the Coil Vault.';
      }
      if (g.zone?.id === PUMP_HALL || g.zone?.id === HEADER) return pump.objective();
      if (g.zone?.id === GALLERY) return gallery.objective();
      if (g.zone?.id === COIL_VAULT) return coil.objective();
      if (g.zone?.id === JACKET_LANE || g.zone?.id === ARCHIVE) return jacket.objective();
      if (g.zone?.id === NURSERY) return nursery.objective();
      const goal = g.flags.has(FREIGHT_LIFT_HEARD) ? "Get up to the Foundry's freight lift. " : '';
      if (p.x >= GATE_X) return `${goal}Cross the isolation shutter into the propagation nursery.`;
      if (g.flags.has(BYPASS)) return `${goal}Cross the trolley gate to the propagation intake.`;
      if (p.x >= TRANSFER_X) return `${goal}Pull the manual release beside the trolley gate.`;
      if (p.x >= LOBBY_ENTRY_X || g.zone?.id === 'quarantine-lobby') return `${goal}Take the freight ramp to the plant transfer shutter.`;
      if (!inShaft(p)) return 'Follow maintenance access to the lift lobby.';
      if (g.player.pos.y < CAR_ROOF - 0.1) return 'Take the escape ladder through the roof hatch.';
      return 'Climb past the sealed landing to the Hydroponics door.';
    },
  };
}
