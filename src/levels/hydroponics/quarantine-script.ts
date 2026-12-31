import * as THREE from 'three';
import { audio } from '../../audio';
import type { Game } from '../../game/game';
import { RING } from '../../render/materials/ring';
import { cbox } from '../../render/models';
import { T } from '../../tuning';
import { fixturePlate } from './fixtures';
import { Part } from '../kit/paint';
import { box, rod, turn } from '../kit/shape';
import { SERVICE_SILL } from '../shared/spire-shaft';
import { makeInspectionEel } from './inspection-eel';
import {
  BYPASS, GATE_HINGE_Z, GATE_W, GATE_X, LEVER_POS, LOBBY_FLOOR as FLOOR, NURSERY_SILL, NURSERY_X, NURSERY_Z, TRANSFER_X, TRANSFER_Z,
} from './layout';
import { INSPECTION_FLANGE, RACK } from './quarantine';

const GATE_HEIGHT = 2.47;
const GATE_DEPTH = 0.16;
const LEAF_W = GATE_W - 0.12;
const AMBER = 0xffae56;
const GREEN = 0x83ffd0;
const FROST = new THREE.Color(0.8, 0.88, 0.9);
const UP = new THREE.Vector3(0, 1, 0);

/** Stainless frame, bars you can see the Nursery through, a yellow pressed kick panel and a counterweight box at the latch. */
function gateLeaf() {
  const p = new Part(), w = LEAF_W, coat = { slide: true as const, frost: 0.16 }, mid = w / 2;
  for (const h of [0.13, 1.12, 2.35]) p.add('stainless', box(GATE_DEPTH, 0.13, w, 0.012).translate(0, h, mid), coat);
  for (const z of [0.075, w - 0.075]) p.add('galvDark', box(GATE_DEPTH + 0.02, 2.42, 0.14, 0.012).translate(0, 1.23, z), coat);
  for (let i = 0; i < 15; i++) p.add('stainless', rod(0.021, 1.14, 9).translate(0, 1.17, 0.21 + (w - 0.43) * i / 14), { frost: 0.3 });
  p.add('stainless', box(0.05, 0.05, w - 0.28, 0.006).translate(0, 1.74, mid), coat);
  p.add('galvDark', box(0.1, 0.86, w - 0.28, 0.01).translate(0, 0.63, mid), coat);
  for (const face of [-1, 1]) {
    const q = new Part();
    for (let k = 0; k < 3; k++) { const step = (w - 0.34) / 3, x = -(w - 0.34) / 2 + (k + 0.5) * step; q.add('amber', box(step - 0.03, 0.78, 0.02, 0.008, { open: ['-z'] }).translate(x, 0.63, 0.06), { slide: true, frost: 0.12, wear: 1.2 }); for (const y of [0.42, 0.63, 0.84]) q.add('amber', box(step - 0.2, 0.07, 0.02, 0.009, { open: ['-z'] }).translate(x, y, 0.076), { frost: 0.12 }); }
    p.merge(q, 0, 0, mid, face * Math.PI / 2);
  }
  for (const h of [0.24, 1.17, 2.29]) p.add('castDark', turn([[0.1, -0.13], [0.115, -0.12], [0.115, 0.12], [0.1, 0.13], [0, 0.13]], 16).translate(0, h, 0), { frost: 0.2 });
  p.add('castDark', box(0.3, 0.36, 0.17, 0.02).translate(0, 1.12, w - 0.08), { frost: 0.2 });
  return p.bake();
}

export function buildTrolleyGate(g: Game) {
  const gate = new THREE.Group();
  gate.name = 'Counterweighted trolley gate';
  gate.position.set(GATE_X, FLOOR, GATE_HINGE_Z);
  const mesh = new THREE.Mesh(gateLeaf(), g.mats[RING]);
  mesh.castShadow = mesh.receiveShadow = true;
  gate.add(mesh);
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
  fixturePlate(g, [TRANSFER_X - 0.62, FLOOR + 3.7, TRANSFER_Z], -Math.PI / 2, 2.7, 0.48,
    [['PLANT TRANSFER', 80, ink], ['QUARANTINE', 49, teal]], '#518273');
  fixturePlate(g, [RACK[0], FLOOR + 2.38, RACK[2] - 0.025], Math.PI, 1.92, 0.26,
    [['QUARANTINE SECURITY', 61, warm]], '#8d6943');
  fixturePlate(g, [20.21, FLOOR + 2.58, -94.493], 0, 2.16, 0.28,
    [['TRAY INSPECTION  /  PASS-THROUGH', 61, ink]], '#518273');
  fixturePlate(g, [GATE_X - 0.66, FLOOR + 3.02, -90.27], -Math.PI / 2, 2.46, 0.31,
    [['PROPAGATION  →', 70, ink]], '#518273');
  fixturePlate(g, [LEVER_POS[0] - 0.16, FLOOR + 1.91, LEVER_POS[2] + 0.06], -1.16, 0.76, 0.21,
    [['MANUAL RELEASE', 92, warm]], '#ac7341');
  fixturePlate(g, [NURSERY_X - 0.6, NURSERY_SILL + 3.36, NURSERY_Z], -Math.PI / 2, 2.63, 0.43,
    [['PROPAGATION NURSERY', 67, ink], ['ISOLATION SHUTTER', 41, teal]], '#518273');
}

export function quarantineBeats(g: Game) {
  const gate = buildTrolleyGate(g);
  g.tagZone(gate.root, gate.root.position);
  const eel = makeInspectionEel(g);
  installSigns(g);
  const hinge = { x: GATE_X, y: FLOOR + 1.12, z: GATE_HINGE_Z };
  const stop = { ...hinge, x: GATE_X + LEAF_W };
  let open = 0, watching = false, inspection = 0, eelGone = false, hinted = false, searching = 0, nextKnock = 0;
  return {
    update(dt: number) {
      const p = g.player.pos;
      // a jointed body can't be culled by its bounds, and most of the level is nowhere near it
      if (!watching) eel.root.visible = Math.hypot(p.x - eel.head.position.x, p.z - eel.head.position.z) < 45;
      if (g.flags.has(BYPASS) && open < 1) {
        if (open === 0) audio.play('trolley_gate_swing', { pos: hinge });
        open = Math.min(1, open + dt / T.quarantine.gateOpenTime);
        gate.pose(open);
        if (open === 1) audio.play('trolley_gate_stop', { pos: stop });
      }
      if (!watching && p.x > TRANSFER_X + 0.54 && p.x < GATE_X) {
        watching = true;
        audio.play('crawler_skitter', { follow: () => eel.head.position, pitch: 0.71, volume: 0.74 });
      }
      if (watching && !eelGone) {
        const before = inspection;
        inspection += dt;
        eelGone = !eel.update(inspection);
        if (before < 1.47 && inspection >= 1.47) audio.play('hauler_track', { follow: () => eel.head.position, pitch: 1.22, volume: 0.68 });
        // The main shakes as it goes down it, and the last of it knocks somewhere behind the wall.
        const deep = eel.inside;
        if (deep > 0 && deep < 1.15 && inspection >= nextKnock) {
          nextKnock = inspection + 0.24;
          const joint = new THREE.Vector3(...INSPECTION_FLANGE).add(new THREE.Vector3(0.5, 0, 0));
          audio.play('pipe_rattle', { pos: joint, volume: 0.34 + 0.2 * Math.min(1, deep), pitch: 1.18 - 0.2 * deep });
          for (let i = 0; i < 9; i++) {
            const a = Math.random() * Math.PI * 2, out = new THREE.Vector3(0, Math.cos(a), Math.sin(a));
            g.fx.smoke.spawn(joint.clone().addScaledVector(out, 0.62), out.multiplyScalar(0.35 + Math.random() * 0.5), FROST, 0.03 + Math.random() * 0.07, 0.4 + Math.random() * 0.5, 2.4, 0.6, 0.35, 0.55);
          }
        }
        if (eelGone) audio.play('lift_clack', { pos: { x: 26.2, y: FLOOR, z: INSPECTION_FLANGE[2] }, volume: 0.4, pitch: 0.8 });
      }
      // The lever is lit and signed. SPARK only steps in for a player who is still looking for it.
      const atGate = () => g.player.pos.x > 22 && g.player.pos.x < GATE_X && !g.flags.has(BYPASS);
      searching = atGate() && !g.player.dead && !g.dialogue.current ? searching + dt : 0;
      if (!hinted && searching > T.quarantine.leverNudge) {
        hinted = true;
        g.say('spark', 'Pull the yellow lever. It releases the trolley gate.', { valid: atGate, finish: true });
      }
    },
    onScatter() {
      g.say('spark', 'Scatter-Blaster. Get very close. And it runs hot. Big bang, big heat.', { maxWait: 10, finish: true });
    },
  };
}
