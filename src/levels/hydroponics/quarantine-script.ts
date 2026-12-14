import * as THREE from 'three';
import { audio } from '../../audio';
import type { Game } from '../../game/game';
import { at, cbox, cyl, Kit, rod } from '../../render/models';
import { plateTexture } from '../shared/liftcar';
import { SERVICE_SILL, SPIRE } from '../shared/spire-shaft';
import { makeInspectionEel } from './inspection-eel';
import {
  BYPASS, GATE_HINGE_Z, GATE_W, GATE_X, LEVER_POS, LOBBY_FLOOR as FLOOR, NURSERY_SILL, NURSERY_X, NURSERY_Z, TRANSFER_X, TRANSFER_Z,
} from './layout';
import { RACK } from './quarantine';

const OPEN_TIME = 0.64;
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
  function plate(pos: [number, number, number], yaw: number, w: number, h: number, lines: [string, number, string][], edge: string) {
    const backing = new THREE.Mesh(cbox(w + 0.06, h + 0.06, 0.085, 0.026), g.mats.gunmetal);
    const print = plateTexture(lines, 960, Math.round(960 / w * h), '#172524', edge);
    const label = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({
      map: print, emissiveMap: print, emissive: 0xcfe5d9, emissiveIntensity: 0.46, roughness: 0.72,
    }));
    label.position.z = 0.046;
    backing.position.set(...pos); backing.rotation.y = yaw; backing.add(label);
    g.scene.add(backing);
  }
  const ink = '#d9ead7', warm = '#f7bd79', teal = '#6dd0b9';
  plate([0, FLOOR + 3.57, SPIRE.south + 1.12], 0, 3.36, 0.58, [
    ['THERMAL OPERATIONS SUSPENDED', 47, warm], ['— HALCYON', 35, ink],
  ], '#8c4f36');
  plate([7.77, SERVICE_SILL + 2.48, -97.58], Math.PI / 2, 2.32, 0.42,
    [['FREIGHT RAMP  ↓  DECK 3', 86, ink]], '#518273');
  plate([TRANSFER_X - 0.65, FLOOR + 3.44, TRANSFER_Z], -Math.PI / 2, 2.7, 0.48,
    [['PLANT TRANSFER', 80, ink], ['QUARANTINE', 49, teal]], '#518273');
  plate([RACK[0], FLOOR + 2.38, RACK[2] - 0.025], Math.PI, 1.92, 0.26,
    [['QUARANTINE SECURITY', 61, warm]], '#8d6943');
  plate([20.21, FLOOR + 2.58, -94.493], 0, 2.16, 0.28,
    [['TRAY INSPECTION  /  PASS-THROUGH', 61, ink]], '#518273');
  plate([GATE_X - 0.66, FLOOR + 2.94, -90.27], -Math.PI / 2, 2.46, 0.31,
    [['PROPAGATION  →', 70, ink]], '#518273');
  plate([LEVER_POS[0] - 0.16, FLOOR + 1.91, LEVER_POS[2] + 0.042], -1.16, 0.76, 0.21,
    [['MANUAL RELEASE', 92, warm]], '#ac7341');
  plate([NURSERY_X - 0.65, NURSERY_SILL + 3.52, NURSERY_Z], -Math.PI / 2, 2.63, 0.43,
    [['PROPAGATION NURSERY', 67, ink], ['ISOLATION SHUTTER', 41, teal]], '#518273');
}

export function quarantineBeats(g: Game) {
  const gate = buildTrolleyGate(g);
  const eel = makeInspectionEel(g);
  installSigns(g);
  const latch = new THREE.Vector3(...LEVER_POS);
  let open = 0, watching = false, inspection = 0, eelGone = false, hinted = false;
  return {
    update(dt: number) {
      const p = g.player.pos;
      if (g.flags.has(BYPASS) && open < 1) {
        if (open === 0) audio.play('lift_clack', { pos: latch, pitch: 0.8, volume: 0.76 });
        open = Math.min(1, open + dt / OPEN_TIME);
        gate.pose(open);
        if (open === 1) audio.play('door_bang', { pos: { x: GATE_X + 2.9, y: FLOOR + 1.1, z: GATE_HINGE_Z }, pitch: 1.17, volume: 0.48 });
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
      g.say('spark', 'Scatter-Blaster. Get close. Very close.', { maxWait: 8 });
      g.say('spark', 'Fair warning — it runs hot. Big bang, big heat.', { maxWait: 12, after: 2.6 });
    },
  };
}
