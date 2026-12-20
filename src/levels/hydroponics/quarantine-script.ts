import * as THREE from 'three';
import { audio } from '../../audio';
import type { Game } from '../../game/game';
import { at, cbox, cyl, Kit, rod } from '../../render/models';
import { T } from '../../tuning';
import { fixturePlate } from './fixtures';
import { SERVICE_SILL } from '../shared/spire-shaft';
import { makeInspectionEel } from './inspection-eel';
import {
  BYPASS, FREIGHT_LIFT_HEARD, GATE_HINGE_Z, GATE_W, GATE_X, LEVER_POS, LOBBY_ENTRY_X, LOBBY_FLOOR as FLOOR, NURSERY_SILL, NURSERY_X, NURSERY_Z, TRANSFER_X, TRANSFER_Z,
} from './layout';
import { RACK } from './quarantine';

const GATE_HEIGHT = 2.47;
const GATE_DEPTH = 0.16;
const LEAF_W = GATE_W - 0.12;
const AMBER = 0xffae56;
const GREEN = 0x83ffd0;
const UP = new THREE.Vector3(0, 1, 0);

export function buildTrolleyGate(g: Game) {
  const gate = new THREE.Group();
  gate.name = 'Counterweighted trolley gate';
  gate.position.set(GATE_X, FLOOR, GATE_HINGE_Z);
  const { mats } = g;
  const leaf = new Kit();
  for (const h of [0.13, 1.12, 2.35]) {
    leaf.add(h === 1.12 ? mats.copper2 : mats.steel, at(cbox(GATE_DEPTH, 0.145, LEAF_W, 0.029), 0, h, LEAF_W / 2));
  }
  for (const z of [0.075, LEAF_W - 0.075]) {
    leaf.add(mats.gunmetal, at(cbox(GATE_DEPTH + 0.022, 2.42, 0.15, 0.031), 0, 1.23, z));
  }
  for (let i = 0; i < 14; i++) {
    const z = 0.21 + (LEAF_W - 0.43) * i / 13;
    leaf.add(mats.steel, rod([0, 1.15, z], [0, 2.28, z], 0.025, 8));
  }
  leaf.add(mats.gunmetal, at(cbox(0.12, 0.69, LEAF_W - 0.28, 0.067), 0, 0.56, LEAF_W / 2));
  for (const face of [-1, 1]) {
    leaf.add(mats.deckPaint, at(cbox(0.025, 0.59, LEAF_W - 0.46, 0.042), face * 0.071, 0.56, LEAF_W / 2));
    leaf.add(mats.hazard, at(cbox(0.018, 0.092, LEAF_W - 0.27, 0.015), face * 0.094, 0.22, LEAF_W / 2));
  }
  for (const h of [0.24, 1.17, 2.29]) leaf.add(mats.steel, at(cyl(0.112, 0.26, 16), 0, h, 0));
  leaf.add(mats.hullDark, at(cbox(0.34, 0.38, 0.18, 0.051), 0, 1.12, LEAF_W - 0.08));
  leaf.into(gate);
  const lamp = new THREE.MeshStandardMaterial({ color: 0x232723, emissive: AMBER, emissiveIntensity: 2.35 });
  const indicator = new THREE.Mesh(cbox(0.021, 0.062, 0.25, 0.016), lamp);
  indicator.position.set(-0.12, 1.12, LEAF_W - 0.27);
  gate.add(indicator);
  g.scene.add(gate);
  // The collider rides the leaf until it reaches its pocket, including during death and checkpoint recovery.
  const center = new THREE.Vector3(0, GATE_HEIGHT / 2, LEAF_W / 2), rotation = new THREE.Quaternion();
  const collider = g.physics.addStaticBox(center.clone().add(gate.position), new THREE.Vector3(GATE_DEPTH / 2, GATE_HEIGHT / 2, LEAF_W / 2));
  return {
    root: gate,
    pose(open: number) {
      const angle = THREE.MathUtils.smootherstep(open, 0, 1) * Math.PI / 2;
      gate.rotation.y = angle;
      rotation.setFromAxisAngle(UP, angle);
      collider.setTranslation(center.clone().applyQuaternion(rotation).add(gate.position));
      collider.setRotation(rotation);
      lamp.emissive.setHex(open > 0.8 ? GREEN : AMBER);
    },
  };
}

function installSigns(g: Game) {
  const ink = '#d9ead7', warm = '#f7bd79', teal = '#6dd0b9';
  fixturePlate(g, [7.77, SERVICE_SILL + 2.48, -97.58], Math.PI / 2, 2.32, 0.42,
    [['FREIGHT RAMP  ↓  DECK 3', 86, ink]], '#518273');
  fixturePlate(g, [TRANSFER_X - 0.65, FLOOR + 3.44, TRANSFER_Z], -Math.PI / 2, 2.7, 0.48,
    [['PLANT TRANSFER', 80, ink], ['QUARANTINE', 49, teal]], '#518273');
  fixturePlate(g, [RACK[0], FLOOR + 2.38, RACK[2] - 0.025], Math.PI, 1.92, 0.26,
    [['QUARANTINE SECURITY', 61, warm]], '#8d6943');
  fixturePlate(g, [20.21, FLOOR + 2.58, -94.493], 0, 2.16, 0.28,
    [['TRAY INSPECTION  /  PASS-THROUGH', 61, ink]], '#518273');
  fixturePlate(g, [GATE_X - 0.66, FLOOR + 2.94, -90.27], -Math.PI / 2, 2.46, 0.31,
    [['PROPAGATION  →', 70, ink]], '#518273');
  fixturePlate(g, [LEVER_POS[0] - 0.16, FLOOR + 1.91, LEVER_POS[2] + 0.042], -1.16, 0.76, 0.21,
    [['MANUAL RELEASE', 92, warm]], '#ac7341');
  fixturePlate(g, [NURSERY_X - 0.65, NURSERY_SILL + 3.52, NURSERY_Z], -Math.PI / 2, 2.63, 0.43,
    [['PROPAGATION NURSERY', 67, ink], ['ISOLATION SHUTTER', 41, teal]], '#518273');
}

export function quarantineBeats(g: Game) {
  const gate = buildTrolleyGate(g);
  g.tagZone(gate.root, gate.root.position);
  const eel = makeInspectionEel(g);
  installSigns(g);
  const hinge = { x: GATE_X, y: FLOOR + 1.12, z: GATE_HINGE_Z };
  const stop = { ...hinge, x: GATE_X + LEAF_W };
  let open = 0, watching = false, inspection = 0, eelGone = false, hinted = false, goalGiven = false;
  return {
    update(dt: number) {
      const p = g.player.pos;
      if (!goalGiven && !g.player.dead && p.x > LOBBY_ENTRY_X && p.y > SERVICE_SILL - 0.3 && g.zone?.id === 'quarantine-lobby') {
        goalGiven = true;
        // Why the whole level climbs toward the Foundry, so it always gets its turn.
        g.say('spark', "HALCYON runs everything with a motor. But the Foundry's freight lift runs on a counterweight. No motor, nothing to switch off. And the Foundry's right above us.", {
          priority: 'story', onStart: () => g.emit(FREIGHT_LIFT_HEARD),
        });
      }
      if (g.flags.has(BYPASS) && open < 1) {
        if (open === 0) audio.play('trolley_gate_swing', { pos: hinge });
        open = Math.min(1, open + dt / T.quarantine.gateOpenTime);
        gate.pose(open);
        if (open === 1) audio.play('trolley_gate_stop', { pos: stop });
      }
      if (!watching && p.x > TRANSFER_X + 0.54 && p.x < GATE_X) {
        watching = true;
        audio.play('crawler_skitter', { pos: eel.head.position, pitch: 0.71, volume: 0.74 });
      }
      if (watching && !eelGone) {
        const before = inspection;
        inspection += dt;
        eelGone = !eel.update(inspection);
        if (before < 1.47 && inspection >= 1.47) audio.play('hauler_track', { pos: eel.head.position, pitch: 1.22, volume: 0.68 });
        if (eelGone) audio.play('lift_clack', { pos: { x: 24.07, y: FLOOR + 1.32, z: -95.62 }, volume: 0.45 });
      }
      if (!hinted && p.x > 23.35 && p.x < GATE_X && !g.flags.has(BYPASS)) {
        hinted = true;
        g.say('spark', 'Pull the yellow lever. It releases the trolley gate.', {
          valid: () => g.player.pos.x > 22 && g.player.pos.x < GATE_X && !g.flags.has(BYPASS),
        });
      }
    },
    onScatter() {
      // It can wait behind the goal, but not run on over the nursery's lesson.
      g.say('spark', 'Scatter-Blaster. Get close. Very close.', { maxWait: 14, valid: () => g.player.pos.x < NURSERY_X });
    },
  };
}
