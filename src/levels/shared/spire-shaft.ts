import * as THREE from 'three';
import { at, cbox, cyl } from '../../render/models';
import { LIGHT } from '../../render/lighting';
import { frostify } from '../../render/materials';
import { WALL_T, type LevelBuilder } from '../../game/level';
import type { Game } from '../../game/game';
import type { HandGearDef } from '../../game/hand-gear';
import { startLever } from './start-lever';
import { LiftCar, PEDESTAL, plateTexture, ROPE_HITCH, ROPE_OFFSETS } from './liftcar';

/** The Deck 2 loading sill and the single landing above it. */
export const SPIRE = {
  x: 0, z: -105, y0: 1.2, landing: 14.8, top: 22.6, south: -102,
  deck: 3, destination: 'HYDROPONICS', growLight: 0x92e9c5,
};

export const SHAFT_ROPE_TOP = SPIRE.top - 1.1;
export const SERVICE_SILL = 19.25;
export const SERVICE_RECESS = [-104.46, -102] as const;

/** Wake Cycle and Hydroponics see the same car at different points along the same well. */
export function makeSpireCar(g: Game, y: number, gateUp: boolean) {
  return new LiftCar(g, SPIRE.x, y, SPIRE.z, 0, { serviceRoof: true, gateUp });
}

/** The start lever on the front of the car's pedestal, at the bottom landing. */
export function spireLever(signal: string): HandGearDef {
  return startLever(signal, { x: SPIRE.x + PEDESTAL.x, y: SPIRE.y0, z: SPIRE.z + PEDESTAL.z, yaw: PEDESTAL.yaw, front: PEDESTAL.front });
}

/** Original lift well dimensions, guides and Deck 3 shutter, shared across the campaign handoff. */
export function buildSpireShaft(b: LevelBuilder, carRoof?: number) {
  const stopped = carRoof !== undefined;
  const shutter = stopped ? b.derive('spireShutter', 'gunmetal', m => frostify(m, { value: 0.68 })) : 'gunmetal';
  const { y0, top, landing, south, growLight } = SPIRE, T = WALL_T;
  // the car rests on the pit sill: this collider is what you stand on before the car is built / under it at the bottom
  b.physics_box([0, y0 - 0.25, -105], [3, 0.25, 3]);
  // east / west walls (full height)
  b.box([-3 - T, y0 - T, -108 - T], [-3, top + T, -102 + T], 'concrete');
  if (stopped) {
    b.box([3, y0 - T, -108 - T], [3 + T, SERVICE_SILL, -102 + T], 'concrete');
    b.box([3, SERVICE_SILL, -108 - T], [3 + T, top + T, SERVICE_RECESS[0]], 'concrete');
    b.box([3, SERVICE_SILL, SERVICE_RECESS[1]], [3 + T, top + T, -102 + T], 'concrete');
    b.box([-1.5, y0, south + 0.14], [1.5, y0 + 3.5, south + T], 'hullDark');
  } else b.box([3, y0 - T, -108 - T], [3 + T, top + T, -102 + T], 'concrete');
  // north wall with the counterweight recess down its middle
  b.box([-3, y0 - T, -108 - T], [-1.4, top + T, -108], 'concrete'); b.box([1.4, y0 - T, -108 - T], [3, top + T, -108], 'concrete');
  b.box([-1.4, y0 - T, -109.4], [1.4, top + T, -108.9], 'concrete');
  b.box([-1.9, y0 - T, -109.4], [-1.4, top + T, -108.5], 'concrete'); b.box([1.4, y0 - T, -109.4], [1.9, top + T, -108.5], 'concrete');
  for (const x of [-1.15, 1.15]) b.box([x - 0.06, y0, -108.9], [x + 0.06, top, -108.75], 'steel', false); // counterweight guides
  // One lift entrance and one recessed plant-deck shutter, with a continuous shear wall between them.
  b.box([-3, y0 - T, south], [-1.5, top + T, south + T], 'concrete'); b.box([1.5, y0 - T, south], [3, top + T, south + T], 'concrete');
  b.box([-1.5, y0 + 3.5, south], [1.5, landing, south + T], 'concrete');
  b.box([-1.5, landing + 3.5, south], [1.5, top + T, south + T], 'concrete');
  // the cap: hoist beams, the sheave, and the motor room slab
  b.box([-3, top, -108], [3, top + T, -102], 'concrete');
  for (const z of [-106.2, -103.8]) b.box([-3, top - 0.45, z - 0.15], [3, top, z + 0.15], 'hullDark', false);
  b.geo('steel', at(cyl(0.9, 0.3, 28), 0, top - 1.1, -105, 0, 0, Math.PI / 2)); b.geo('hullDark', at(cyl(0.18, 1.2, 12), 0, top - 1.1, -105, 0, 0, Math.PI / 2));
  // entrance sill: hazard edge where the car meets the landing
  b.box([-1.5, y0 - 0.2, -102.5], [1.5, y0, -101.5], 'steel'); b.box([-1.5, y0, -102.12], [1.5, y0 + 0.006, -101.88], 'hazard', false);
  // T-section guide rails on the side walls with brackets every 2 m (these whip past as the car climbs)
  for (const sx of [-1, 1]) {
    const xw = sx * 3, xi = sx * 2.78;
    b.box([Math.min(xw, sx * 2.93), y0, -105.2], [Math.max(xw, sx * 2.93), top, -104.8], 'steel', false);
    b.box([Math.min(sx * 2.93, xi), y0, -105.04], [Math.max(sx * 2.93, xi), top, -104.96], 'steel', false);
    for (let y = y0 + 1; y < top - 0.5; y += 2) b.box([Math.min(xw, sx * 2.88), y - 0.07, -105.38], [Math.max(xw, sx * 2.88), y + 0.07, -104.62], 'hullDark', false);
  }
  // horizontal seams: a steel band at every pour line
  for (let y = y0 + 3.5; y < top; y += 3.5) {
    for (const sx of [-1, 1]) b.box([Math.min(sx * 3, sx * 2.97), y - 0.06, -108], [Math.max(sx * 3, sx * 2.97), y + 0.06, -102], 'hullDark', false);
    b.box([-3, y - 0.06, -108], [-1.4, y + 0.06, -107.97], 'hullDark', false); b.box([1.4, y - 0.06, -108], [3, y + 0.06, -107.97], 'hullDark', false);
  }
  // Maintenance ladder on the east wall and conduit on the west.
  const rungTop = carRoof ?? top;
  b.box([2.8, y0, -103.45], [3, rungTop, -103.4], 'steel', false); b.box([2.8, y0, -102.9], [3, rungTop, -102.85], 'steel', false);
  for (let y = y0 + 0.3; y < rungTop; y += 0.3) b.geo('steel', at(cyl(0.016, 0.6, 6), 2.83, y, -103.15, Math.PI / 2));
  b.geo('pipe', at(cyl(0.045, top - y0, 8), -2.92, (y0 + top) / 2, -103));
  for (let y = y0 + 4; y < top; y += 5) b.box([-3, y - 0.18, -103.18], [-2.8, y + 0.18, -102.82], 'hullDark', false);
  for (let y = y0 + 6, i = 0; y < top - 1; y += 6, i++) {
    const sx = i % 2 ? 1 : -1;
    b.box([Math.min(sx * 3, sx * 2.9), y - 0.1, -107.7], [Math.max(sx * 3, sx * 2.9), y + 0.1, -107.4], 'steel', false);
    b.strip([Math.min(sx * 2.9, sx * 2.86), y - 0.06, -107.64], [Math.max(sx * 2.9, sx * 2.86), y + 0.06, -107.46], LIGHT.sodium, 2.2);
  }
  // The plant deck's pressure shutter sits behind its dock sill, with separate guide channels and a wet-service manifold.
  b.box([-1.5, landing - 0.26, south - 0.44], [1.5, landing, south + 0.53], 'grate');
  b.box([-1.5, landing, south + 0.41], [1.5, landing + 3.5, south + 0.63], 'hullDark');
  b.box([-1.46, landing + 0.026, south - 0.43], [1.46, landing + 0.042, south - 0.25], 'hazard', false);
  for (const side of [-1, 1]) {
    const a = side * 1.52, j = side * 1.79;
    b.geo('gunmetal', at(cbox(0.34, 3.68, 0.50, 0.065), a, landing + 1.73, south + 0.05));
    b.geo('steel', at(cbox(0.20, 3.23, 0.22, 0.032), j, landing + 1.67, south - 0.12));
    b.strip([j - 0.026, landing + 0.28, south - 0.25], [j + 0.026, landing + 3.17, south - 0.23], growLight, 2.45);
    for (let i = 0; i < 5; i++) {
      const y = landing + 0.45 + i * 0.56, x = side * 0.75;
      b.geo(i % 2 && !stopped ? 'steel' : shutter, at(cbox(1.39, 0.15, 0.12, 0.023), x, y, south + 0.34, 0, 0, side * 0.10));
    }
    const x = side * 2.42;
    b.pipe([x, landing - 3.0, south - 0.17], [x, landing + 4.2, south - 0.17], 0.072, 'paintTeal');
    b.geo('steel', at(cyl(0.115, 0.31, 12), x, landing + 0.45, south - 0.17));
    b.geo('gunmetal', at(cbox(0.48, 0.55, 0.34, 0.045), x, landing + 2.55, south - 0.03));
  }
  b.geo('gunmetal', at(cbox(3.68, 0.43, 0.50, 0.075), 0, landing + 3.51, south - 0.10));
  b.geo('hullDark', at(cbox(3.60, 0.72, 0.27, 0.048), 0, landing - 0.62, south - 0.10));
  b.strip([-1.45, landing - 0.98, south - 0.253], [1.45, landing - 0.94, south - 0.235], growLight, 1.8);
  // A working car passes this lamp, so it hangs between the plates and the gate: the bars' shadows sweep the cabin, and none of it
  // reaches you before it's time.
  if (stopped) b.lamp([0, landing - 0.8, south - 0.77], growLight, 8, 12, { flicker: 'hum', seed: 3 });
  else b.lamp([0, landing - 1.08, south - 0.4], growLight, 11, 4.4, { flicker: 'hum', seed: 3 });
}

export function spireLandingLabel() {
  const label = new THREE.Mesh(new THREE.PlaneGeometry(3.22, 0.55), new THREE.MeshBasicMaterial({
    map: plateTexture([[`DECK ${SPIRE.deck}`, 52, '#a9eacb'], [SPIRE.destination, 58, '#e7fff0']], 768, 144, '#10231f', '#5b997f'),
    toneMapped: false,
  }));
  label.position.set(SPIRE.x, SPIRE.landing - 0.58, SPIRE.south - 0.256);
  label.rotation.y = Math.PI;
  return label;
}

export function hangingSpireRopes(scene: THREE.Scene, material: THREE.Material, carY: number) {
  const unit = new THREE.CylinderGeometry(0.014, 0.014, 1, 6);
  unit.translate(0, 0.5, 0);
  return ROPE_OFFSETS.map(([x, z]) => {
    const rope = new THREE.Mesh(unit, material);
    rope.position.set(SPIRE.x + x, carY + ROPE_HITCH, SPIRE.z + z);
    rope.scale.y = Math.max(0.01, SHAFT_ROPE_TOP - rope.position.y);
    scene.add(rope);
    return rope;
  });
}
