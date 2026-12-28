// The Spire Lift car. Its deck, glazing, grille and service roof ride on the same kinematic body.
import * as THREE from 'three';
import { Kit, cbox, cyl, at, rod, sphere, lathe } from '../../render/models';
import { fitText } from '../../render/sign-font';
import { spentButton } from './start-button';
import { ladderGeometry } from '../../render/ladder';
import { makeLadder } from '../../game/climb';
import { LIGHT } from '../../render/lighting';
import { G_WORLD, RAPIER } from '../../game/physics';
import type { Game, Lamp } from '../../game/game';
import type { V3 } from '../../game/level';

export const CAR_HALF = 2.5;                       // car is 5 m x 5 m
export const GATE_W = 3.2, GATE_H = 2.2, GATE_UP = 2.35;
export const ROPE_HITCH = 5.1;
export const ROPE_OFFSETS = [[-0.18, -0.06], [-0.06, 0.06], [0.06, -0.06], [0.18, 0.06]] as const;
export const ROOF_Y = 2.64;
export const HATCH_X = -1.66, HATCH_Z = -1.53;
const HATCH_LEFT = HATCH_X - 0.70, HATCH_RIGHT = HATCH_X + 0.70, HATCH_FRONT = HATCH_Z + 1.36;
const HATCH_ANGLE = Math.PI * 0.60;
const GATE_Z = CAR_HALF + 0.02;
const Y_AXIS = new THREE.Vector3(0, 1, 0);
const Z_AXIS = new THREE.Vector3(0, 0, 1);

export const CAR_PANES = ([-1, 1] as const).flatMap((side) => ([
  { pos: [side * 2.476, 1.71, -1.19] as V3, yaw: side * Math.PI / 2 },
  { pos: [side * 2.476, 1.71, 1.19] as V3, yaw: side * Math.PI / 2 },
  { pos: [side * 1.19, 1.71, -2.476] as V3, yaw: Math.PI },
]));
export const CAR_PANE_SIZE: [number, number] = [2.30, 1.32];

/** planar UVs in the car's own space (1 uv = 2 m), so tiled materials read at the same scale as the station's */
export function boxUV(g: THREE.BufferGeometry): THREE.BufferGeometry {
  const p = g.getAttribute('position'), n = g.getAttribute('normal'), uv = g.getAttribute('uv') as THREE.BufferAttribute;
  for (let i = 0; i < p.count; i++) {
    const ax = Math.abs(n.getX(i)), ay = Math.abs(n.getY(i)), az = Math.abs(n.getZ(i));
    if (ay >= ax && ay >= az) uv.setXY(i, p.getX(i) * 0.5, p.getZ(i) * 0.5);
    else if (ax >= az) uv.setXY(i, p.getZ(i) * 0.5, p.getY(i) * 0.5);
    else uv.setXY(i, p.getX(i) * 0.5, p.getY(i) * 0.5);
  }
  return g;
}
/** chamfered box from min/max corners, UV'd in car space */
export const blk = (x0: number, y0: number, z0: number, x1: number, y1: number, z1: number, c = 0.01) =>
  boxUV(at(cbox(x1 - x0, y1 - y0, z1 - z0, c), (x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2));

export function plateTexture(lines: [string, number, string][], w = 512, h = 160, bg = '#101214', edge = '#d8a020'): THREE.CanvasTexture {
  const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d')!;
  x.fillStyle = bg; x.fillRect(0, 0, w, h);
  x.strokeStyle = edge; x.lineWidth = 6; x.strokeRect(5, 5, w - 10, h - 10);
  x.textAlign = 'center'; x.textBaseline = 'middle';
  let y = 0; const total = lines.reduce((a, l) => a + l[1] * 1.1, 0); y = (h - total) / 2;
  for (const [text, size, col] of lines) { fitText(x, text, 'bold SIZE "DIN Condensed", "Arial Narrow", sans-serif', size, w - 36); x.fillStyle = col; x.fillText(text, w / 2, y + size * 0.55); y += size * 1.1; }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}

/** The control pedestal in the car's frame, and the green button's seat on its sloped desk. */
export const PEDESTAL = { x: 1.75, z: -1.85, yaw: -0.55 };
export const START_SEAT = { at: [-0.14, 1.031, 0.157], tilt: Math.PI / 2 - 0.5 } as const;

/** what the pedestal screen shows */
export interface CarReadout {
  deck: number; state: string; ascending: boolean; arrived: boolean; active: boolean;
  gate: string; brake: string; speed: number; chevrons: number | null;
  /** 0..1 along the shaft, and how many deck ticks to draw */
  pos01: number; ticks: number; from: string; to: string; blink: number;
}

export class LiftCar {
  car = new THREE.Group();
  private gate = new THREE.Group();
  lamp!: Lamp; beacons: Lamp[] = [];
  button!: THREE.MeshStandardMaterial;
  deck: RAPIER.RigidBody;
  y: number;
  private screen: { ctx: CanvasRenderingContext2D; tex: THREE.CanvasTexture; last: string };
  private lampHeight: number;
  private gateCollider?: RAPIER.Collider;
  private hatch?: THREE.Group;
  private hatchCollider?: RAPIER.Collider;
  private hatchLatch?: THREE.MeshStandardMaterial;

  /** (x, y, z): centre of the deck surface. yaw: the gate faces local +z rotated by yaw */
  constructor(private g: Game, public x: number, y: number, public z: number, public yaw = 0, o: { gateUp?: boolean; serviceRoof?: boolean } = {}) {
    const M = g.mats, scene = g.scene;
    this.y = y;
    const lampMat = new THREE.MeshStandardMaterial({ color: 0x111111, emissive: LIGHT.halogen, emissiveIntensity: 4, roughness: 0.4 });
    const beaconMat = new THREE.MeshStandardMaterial({ color: 0x221100, emissive: 0xffa020, emissiveIntensity: 5, roughness: 0.3 });
    this.button = new THREE.MeshStandardMaterial({ color: 0x0a2a10, emissive: 0x30ff70, emissiveIntensity: 1.6, roughness: 0.35 });
    const stop = new THREE.MeshStandardMaterial({ color: 0x3a0606, emissive: 0xff2020, emissiveIntensity: 0.5, roughness: 0.35 });
    const HALF = CAR_HALF;

    // ---------------- the car
    const k = new Kit();
    // deck: tread plate on a channel frame, under-beams, hazard-striped threshold at the entrance (+z)
    k.add(M.grate, blk(-HALF, -0.06, -HALF, HALF, 0, HALF, 0.004));
    k.add(M.hullDark, blk(-HALF, -0.3, -HALF, HALF, -0.06, -HALF + 0.12), blk(-HALF, -0.3, HALF - 0.12, HALF, -0.06, HALF), blk(-HALF, -0.3, -HALF, -HALF + 0.12, -0.06, HALF), blk(HALF - 0.12, -0.3, -HALF, HALF, -0.06, HALF));
    for (const x of [-1.25, 0, 1.25]) k.add(M.hullDark, blk(x - 0.07, -0.42, -HALF, x + 0.07, -0.06, HALF));
    k.add(M.hazard, blk(-HALF, 0, HALF - 0.32, HALF, 0.012, HALF, 0.002));
    // corner posts and the cage's header ring at 2.4 m
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) k.add(M.steel, blk(sx * HALF - 0.07, 0, sz * HALF - 0.07, sx * HALF + 0.07, 4.6, sz * HALF + 0.07));
    k.add(M.steel, blk(-HALF, 2.36, -HALF, HALF, 2.46, -HALF + 0.08), blk(-HALF, 2.36, HALF - 0.08, HALF, 2.46, HALF), blk(-HALF, 2.36, -HALF, -HALF + 0.08, 2.46, HALF), blk(HALF - 0.08, 2.36, -HALF, HALF, 2.46, HALF));
    // Kick plates and handrails below the upper glazing or the original open straps.
    const side = (axis: 'x' | 'z', s: number, from: number, to: number) => {
      const wall = (a: number, b: number, y0: number, y1: number, d: number) => axis === 'z' ? blk(a, y0, s * HALF - (s > 0 ? d : 0), b, y1, s * HALF + (s < 0 ? d : 0)) : blk(s * HALF - (s > 0 ? d : 0), y0, a, s * HALF + (s < 0 ? d : 0), y1, b);
      k.add(M.steel, wall(from, to, 0, 0.18, 0.05));
      k.add(M.hullDark, wall(from, to, 0.18, 1.02, 0.03));
      const inset = -s * 0.06;
      const rail = axis === 'z' ? rod([from, 1.06, s * HALF + inset], [to, 1.06, s * HALF + inset], 0.03, 10) : rod([s * HALF + inset, 1.06, from], [s * HALF + inset, 1.06, to], 0.03, 10);
      k.add(M.steel, boxUV(rail));
      if (!o.serviceRoof) for (let a = from + 1.0; a < to - 0.3; a += 1.0) k.add(M.steel, axis === 'z' ? blk(a - 0.03, 1.02, s * HALF - 0.02, a + 0.03, 2.36, s * HALF + 0.02) : blk(s * HALF - 0.02, 1.02, a - 0.03, s * HALF + 0.02, 2.36, a + 0.03));
    };
    side('z', -1, -HALF, HALF); side('x', -1, -HALF, HALF); side('x', 1, -HALF, HALF);
    side('z', 1, -HALF, -GATE_W / 2 - 0.05); side('z', 1, GATE_W / 2 + 0.05, HALF);
    // gate channels either side of the entrance, up to the header
    for (const sx of [-1, 1]) k.add(M.hullDark, blk(sx * (GATE_W / 2 + 0.02) - 0.05, 0, HALF - 0.1, sx * (GATE_W / 2 + 0.02) + 0.05, 4.6, HALF + 0.06));
    // the sling: stiles up each side to a crosshead, with roller guide shoes riding the shaft rails
    for (const sx of [-1, 1]) {
      k.add(M.hullDark, blk(sx * HALF - 0.1, -0.42, -0.14, sx * HALF + 0.1, 4.6, 0.14));
      for (const y of [-0.3, 4.45]) {
        k.add(M.steel, blk(sx * HALF, y - 0.1, -0.18, sx * 2.66, y + 0.1, 0.18));
        for (const z of [-0.11, 0.11]) k.add(M.robotDark, boxUV(at(cyl(0.07, 0.05, 14), sx * 2.72, y, z, Math.PI / 2)));
        k.add(M.robotDark, boxUV(at(cyl(0.07, 0.05, 14), sx * 2.66, y, 0, 0, 0, Math.PI / 2)));
      }
    }
    k.add(M.hullDark, blk(-HALF - 0.1, 4.6, -0.2, HALF + 0.1, 4.95, 0.2, 0.02));
    k.add(M.steel, blk(-0.35, 4.95, -0.25, 0.35, ROPE_HITCH, 0.25));
    // Put the bulkhead below the roof on enclosed cars, clear of the hatch's ascent lane.
    const lightY = o.serviceRoof ? 2.4 : 4.42, lightX = o.serviceRoof ? -0.65 : 0;
    k.add(M.hullDark, blk(lightX - 0.35, lightY, -0.16, lightX + 0.35, lightY + 0.18, 0.16));
    k.add(lampMat, blk(lightX - 0.30, lightY - 0.06, -0.12, lightX + 0.30, lightY, 0.12, 0.004));
    for (let i = -2; i <= 2; i++) k.add(M.steel, blk(lightX + i * 0.14 - 0.008, lightY - 0.08, -0.14, lightX + i * 0.14 + 0.008, lightY, 0.14, 0.002));
    // amber beacons at the crosshead's ends
    for (const sx of [-1, 1]) {
      k.add(M.hullDark, boxUV(at(cyl(0.1, 0.06, 14), sx * 2.1, 4.98, 0)));
      k.add(beaconMat, boxUV(at(lathe([[0.08, 0], [0.08, 0.08], [0.055, 0.14], [0, 0.16]], 14), sx * 2.1, 5.01, 0)));
    }
    // control pedestal by the back corner, angled toward the gate: a status screen, a green RUN button and a red STOP
    const ped = new THREE.Group(); ped.position.set(PEDESTAL.x, 0, PEDESTAL.z); ped.rotation.y = PEDESTAL.yaw;
    const pk = new Kit();
    pk.add(M.hullDark, blk(-0.24, 0, -0.18, 0.24, 1.0, 0.18, 0.02));
    pk.add(M.steel, boxUV(at(cbox(0.56, 0.06, 0.44, 0.015), 0, 1.06, 0.04, 0.5)));
    pk.add(M.steel, blk(-0.28, 0, -0.22, 0.28, 0.06, 0.22));
    if (o.gateUp === false) ped.add(spentButton(this.button, M.steel, START_SEAT)); // a car still waiting has the live one (start-button.ts)
    pk.add(stop, boxUV(at(sphere(0.055, 12, 8), 0.15, 1.06, 0.15)));
    pk.add(M.hazard, boxUV(at(cyl(0.075, 0.015, 16), 0.15, 1.04, 0.15, 0.5)));
    pk.into(ped);
    const sc = document.createElement('canvas'); sc.width = 256; sc.height = 160;
    const stex = new THREE.CanvasTexture(sc); stex.colorSpace = THREE.SRGBColorSpace;
    const scr = new THREE.Mesh(new THREE.PlaneGeometry(0.34, 0.21), new THREE.MeshBasicMaterial({ map: stex, toneMapped: false, color: new THREE.Color(0.8, 0.8, 0.8) }));
    scr.position.set(0, 1.13, -0.024); scr.rotation.set(-1.07, 0, 0); // flush on the sloped desk, tipped toward the rider
    ped.add(scr);
    this.screen = { ctx: sc.getContext('2d')!, tex: stex, last: '' };
    // capacity plate on the back wall
    const cap = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 0.34), new THREE.MeshStandardMaterial({ map: plateTexture([['SPIRE LIFT  ·  CAR 1', 46, '#e8b030'], ['RATED LOAD 6 000 KG  ·  NO RIDERS ON CAR TOP', 26, '#b8c0c8']]), roughness: 0.6, metalness: 0.3 }));
    if (o.serviceRoof) {
      // The plate sits within the right rear bay and proud of the window frame.
      k.add(M.hullDark, blk(0.60, 1.55, -2.48, 1.78, 1.95, -2.414, 0.015));
      cap.position.set(1.19, 1.75, -2.409);
    } else cap.position.set(-0.9, 1.75, -HALF + 0.04);
    this.car.add(ped, cap);
    k.into(this.car);
    for (const m of this.car.children) if (m instanceof THREE.Mesh) { m.castShadow = true; m.receiveShadow = true; }

    // the gate: a vertical-lift grille of round bars and flat straps, parked up in the header until you're aboard
    const gk = new Kit();
    for (let x = -GATE_W / 2 + 0.06; x <= GATE_W / 2 - 0.05; x += 0.11) gk.add(M.steel, boxUV(at(cyl(0.011, GATE_H, 6), x, GATE_H / 2, 0)));
    for (const y of [0.04, GATE_H * 0.5, GATE_H - 0.04]) gk.add(M.steel, blk(-GATE_W / 2, y - 0.035, -0.015, GATE_W / 2, y + 0.035, 0.015));
    gk.add(M.hazard, blk(-GATE_W / 2, 0, -0.03, GATE_W / 2, 0.1, 0.03, 0.006));
    for (const mesh of gk.into(this.gate)) mesh.castShadow = mesh.receiveShadow = true;
    this.gate.position.set(0, o.gateUp === false ? 0 : GATE_UP, GATE_Z);
    this.car.add(this.gate);
    this.car.position.set(x, y, z); this.car.rotation.y = yaw;
    scene.add(this.car);

    // ---------------- lights that ride with the car
    this.lampHeight = lightY - 0.22;
    this.lamp = g.addLamp({ pos: [x, y + this.lampHeight, z], color: LIGHT.halogen, intensity: 11, dist: 9, flicker: 'hum', seed: 7 });
    this.lamp.mat = lampMat; this.lamp.matK = lampMat.emissiveIntensity;
    for (const sx of [-1, 1]) {
      const b = g.addLamp({ pos: [x + sx * 2.1, y + 5.3, z], color: 0xffa020, intensity: 8, dist: 7, flicker: 'beacon', seed: sx > 0 ? 0.5 : 0 });
      b.mat = beaconMat; b.matK = beaconMat.emissiveIntensity; b.on = false; this.beacons.push(b);
    }

    this.deck = g.physics.world.createRigidBody(RAPIER.RigidBodyDesc.kinematicPositionBased()
      .setTranslation(x, y, z).setRotation(new THREE.Quaternion().setFromAxisAngle(Y_AXIS, yaw)));
    this.solid(-HALF, -0.2, -HALF, HALF, 0, HALF);
    if (o.serviceRoof) this.buildServiceRoof();
  }

  private solid(x0: number, y0: number, z0: number, x1: number, y1: number, z1: number) {
    return this.g.physics.world.createCollider(
      RAPIER.ColliderDesc.cuboid((x1 - x0) / 2, (y1 - y0) / 2, (z1 - z0) / 2)
        .setTranslation((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2).setCollisionGroups(G_WORLD), this.deck);
  }

  private buildServiceRoof() {
    const M = this.g.mats, k = new Kit();
    const y0 = ROOF_Y - 0.18, front = CAR_HALF - 0.04;
    const slab = (x0: number, z0: number, x1: number, z1: number) => {
      k.add(M.hull, blk(x0, y0, z0, x1, ROOF_Y, z1, 0.018));
      this.solid(x0, y0, z0, x1, ROOF_Y, z1);
    };
    slab(-CAR_HALF, -CAR_HALF, CAR_HALF, HATCH_Z);
    slab(-CAR_HALF, HATCH_Z, HATCH_LEFT, HATCH_FRONT);
    slab(HATCH_RIGHT, HATCH_Z, CAR_HALF, HATCH_FRONT);
    slab(-CAR_HALF, HATCH_FRONT, CAR_HALF, front);
    // Ceiling stiffeners outside the hatch bore. The gate still parks alongside the front roof edge.
    for (const z of [-2.12, -1.16, -0.18, 2.13]) {
      const x = z + 0.07 > HATCH_Z && z - 0.07 < HATCH_FRONT ? HATCH_RIGHT : -2.41;
      k.add(M.hullDark, blk(x, y0 - 0.065, z - 0.07, 2.41, y0, z + 0.07, 0.02));
    }
    for (const x of [-0.48, 0.58]) k.add(M.grate, blk(x - 0.38, ROOF_Y + 0.004, -2.36, x + 0.38, ROOF_Y + 0.013, 2.31, 0.003));
    k.add(M.grate, blk(-2.42, ROOF_Y + 0.004, -2.43, -0.92, ROOF_Y + 0.013, -1.66, 0.003));
    this.solid(-2.60, 4.60, -0.20, 2.60, 4.95, 0.20);
    for (const [x0, z0, x1, z1] of [
      [HATCH_LEFT - 0.09, HATCH_Z - 0.09, HATCH_RIGHT + 0.09, HATCH_Z],
      [HATCH_LEFT - 0.09, HATCH_FRONT, HATCH_RIGHT + 0.09, HATCH_FRONT + 0.09],
      [HATCH_LEFT - 0.09, HATCH_Z, HATCH_LEFT, HATCH_FRONT],
      [HATCH_RIGHT, HATCH_Z, HATCH_RIGHT + 0.09, HATCH_FRONT],
    ]) k.add(M.hazard, blk(x0, y0 - 0.026, z0, x1, y0 - 0.002, z1, 0.006),
      blk(x0, ROOF_Y + 0.002, z0, x1, ROOF_Y + 0.015, z1, 0.004));

    // Laminated panes between rubber seals and structural mullions.
    const [width, height] = CAR_PANE_SIZE;
    const glass = M.glass.clone(); glass.side = THREE.DoubleSide;
    for (const { pos, yaw } of CAR_PANES) {
      const pane = new THREE.Mesh(new THREE.PlaneGeometry(width, height), glass);
      pane.position.set(...pos); pane.rotation.y = yaw;
      this.car.add(pane);
      const frame = (x0: number, a: number, x1: number, b: number) =>
        blk(x0, a, -0.035, x1, b, 0.035, 0.008).rotateY(yaw).translate(...pos);
      for (const sign of [-1, 1]) {
        const edge = sign * width / 2;
        k.add(M.steel, frame(edge - 0.04, -height / 2 - 0.028, edge + 0.04, height / 2 + 0.028));
        const cap = sign * height / 2;
        k.add(M.rubber, frame(-width / 2, cap - 0.024, width / 2, cap + 0.024));
      }
    }
    for (const side of [-1, 1]) {
      const x = side * 2.48;
      this.solid(x - 0.035, 0, -CAR_HALF, x + 0.035, ROOF_Y, CAR_HALF);
      const a = Math.min(side * (GATE_W / 2), side * CAR_HALF), b = Math.max(side * (GATE_W / 2), side * CAR_HALF);
      k.add(M.hullDark, blk(a, 1.09, 2.45, b, ROOF_Y, 2.50));
      k.add(M.steel, blk(a + 0.085, 1.28, 2.41, b - 0.085, 2.26, 2.45, 0.04));
      this.solid(a, 0, 2.45, b, ROOF_Y, 2.5);
    }
    this.solid(-CAR_HALF, 0, -2.515, CAR_HALF, ROOF_Y, -2.445);
    this.gateCollider = this.solid(-GATE_W / 2, this.gate.position.y, GATE_Z - 0.035, GATE_W / 2, this.gate.position.y + GATE_H, GATE_Z + 0.035);
    // Mount the rungs to the rear corner service bulkhead. The roof above it supports the step off the ladder.
    const bulkhead = HATCH_Z - 0.14, inside = HATCH_RIGHT + 0.035;
    k.add(M.hullDark, blk(-2.45, 0.035, -2.44, inside, y0, bulkhead - 0.026, 0.042));
    k.add(M.hull, blk(HATCH_LEFT + 0.07, 0.18, bulkhead - 0.026, inside - 0.09, y0 - 0.11, bulkhead, 0.019));
    k.add(M.steel, blk(-2.45, 0.035, bulkhead - 0.045, inside, 0.14, bulkhead + 0.01, 0.012));
    this.solid(-2.45, 0, -2.445, inside, y0, bulkhead);
    ladderGeometry(ROOF_Y, false, (mat, geo) => k.add(M[mat], geo.translate(HATCH_X, 0, HATCH_Z)));
    for (const mesh of k.into(this.car)) mesh.castShadow = mesh.receiveShadow = true;

    const lid = new Kit(), w = HATCH_RIGHT - HATCH_LEFT, d = HATCH_FRONT - HATCH_Z;
    this.hatch = new THREE.Group();
    this.hatch.position.set(HATCH_LEFT, ROOF_Y - 0.08, HATCH_Z);
    this.car.add(this.hatch);
    lid.add(M.steel, blk(0.016, -0.075, 0.018, 0.092, 0.08, d - 0.018),
      blk(w - 0.09, -0.075, 0.018, w - 0.016, 0.08, d - 0.018),
      blk(0.092, -0.075, 0.018, w - 0.09, 0.08, 0.084),
      blk(0.092, -0.075, d - 0.084, w - 0.09, 0.08, d - 0.018));
    for (let z = 0.14; z < d - 0.10; z += 0.115) lid.add(M.steel, blk(0.09, -0.039, z - 0.021, w - 0.085, 0.027, z + 0.021, 0.008));
    for (const z of [0.23, d - 0.23]) lid.add(M.steel, boxUV(at(cyl(0.078, 0.18, 12), 0.028, 0.036, z, Math.PI / 2)));
    lid.add(M.hazard, blk(w - 0.23, -0.094, 0.37, w - 0.06, -0.07, 0.86, 0.012));
    lid.add(M.hullDark, blk(w - 0.23, -0.124, 0.55, w - 0.035, -0.087, 0.77, 0.01));
    this.hatchLatch = new THREE.MeshStandardMaterial({ color: 0x36120a, emissive: 0xff5c1c, emissiveIntensity: 2 });
    lid.add(this.hatchLatch, blk(w - 0.19, -0.131, 0.62, w - 0.107, -0.124, 0.665, 0.003));
    for (const mesh of lid.into(this.hatch)) mesh.castShadow = mesh.receiveShadow = true;
    this.hatchCollider = this.solid(HATCH_LEFT + 0.012, ROOF_Y - 0.155, HATCH_Z + 0.012,
      HATCH_RIGHT - 0.012, ROOF_Y, HATCH_FRONT - 0.012);
  }

  /** Mount the climbing volume after the car has stopped. The rungs always ride with the car. */
  serviceLadder() {
    return makeLadder(this.local(HATCH_X, 0, HATCH_Z).toArray(), this.local(HATCH_X, ROOF_Y, HATCH_Z).toArray(), this.yaw);
  }

  setHatch(progress: number) {
    if (!this.hatch || !this.hatchCollider || !this.hatchLatch) return;
    const angle = HATCH_ANGLE * THREE.MathUtils.clamp(progress, 0, 1);
    this.hatch.rotation.z = angle;
    const rotation = new THREE.Quaternion().setFromAxisAngle(Z_AXIS, angle);
    const center = new THREE.Vector3((HATCH_RIGHT - HATCH_LEFT) / 2, 0.0025, (HATCH_FRONT - HATCH_Z) / 2);
    this.hatchCollider.setTranslationWrtParent(center.applyQuaternion(rotation).add(this.hatch.position));
    this.hatchCollider.setRotationWrtParent(rotation);
    this.hatchLatch.emissive.setHex(progress > 0 ? 0x80ffaa : 0xff5c1c);
  }

  setGate(height: number) {
    this.gate.position.y = height;
    this.gateCollider?.setTranslationWrtParent({ x: 0, y: height + GATE_H / 2, z: GATE_Z });
  }

  /** world position of a point given in the car's frame */
  local(lx: number, ly: number, lz: number) { return new THREE.Vector3(lx, ly, lz).applyAxisAngle(Y_AXIS, this.yaw).add(new THREE.Vector3(this.x, this.y, this.z)); }

  /** move the car, its deck and its lights to height y */
  place(y: number) {
    this.y = y;
    this.car.position.y = y;
    this.deck.setNextKinematicTranslation({ x: this.x, y, z: this.z });
    this.lamp.pos.set(this.x, y + this.lampHeight, this.z);
    this.beacons.forEach((b, i) => b.pos.copy(this.local(i ? 2.1 : -2.1, 5.3, 0)));
  }
  gatePos() { return this.local(0, 1.2, CAR_HALF); }

  /** the pedestal's status screen: deck readout, direction, gate and brake state, speed */
  drawScreen(r: CarReadout, force: boolean) {
    const key = `${r.deck}|${r.state}|${r.speed.toFixed(1)}|${r.blink}`;
    if (!force && key === this.screen.last) return;
    this.screen.last = key;
    const x = this.screen.ctx, W = 256, H = 160;
    x.fillStyle = '#050806'; x.fillRect(0, 0, W, H);
    x.fillStyle = 'rgba(80,255,140,0.05)'; for (let i = 0; i < H; i += 3) x.fillRect(0, i, W, 1);
    const amber = '#ffb030', green = '#5cff9a', dim = '#2c5a3c';
    x.font = 'bold 18px "DIN Condensed", "Arial Narrow", sans-serif'; x.fillStyle = dim; x.textBaseline = 'top';
    x.fillText('SPIRE LIFT · CAR 1', 10, 8);
    x.font = 'bold 72px "DIN Condensed", "Arial Narrow", sans-serif'; x.fillStyle = r.active && !r.arrived ? amber : green;
    x.fillText(String(r.deck).padStart(2, '0'), 12, 30);
    // direction chevrons
    if (r.chevrons !== null) {
      const ph = r.chevrons;
      for (let i = 0; i < 3; i++) { const yy = 96 - ((i + ph) / 3) * 60; x.fillStyle = `rgba(255,176,48,${0.25 + 0.75 * (1 - (i + ph) / 3)})`; x.beginPath(); x.moveTo(110, yy + 14); x.lineTo(126, yy); x.lineTo(142, yy + 14); x.lineTo(136, yy + 14); x.lineTo(126, yy + 6); x.lineTo(116, yy + 14); x.fill(); }
    }
    x.font = 'bold 16px "DIN Condensed", "Arial Narrow", sans-serif';
    x.fillStyle = r.ascending ? amber : green; x.fillText(r.state, 160, 34, W - 170);
    x.fillStyle = dim; x.fillText('GATE', 160, 60); x.fillText('BRAKE', 160, 80); x.fillText('SPEED', 160, 100);
    x.fillStyle = green;
    x.fillText(r.gate, 206, 60);
    x.fillText(r.brake, 206, 80);
    x.fillText(`${r.speed.toFixed(1)} m/s`, 206, 100);
    // shaft position bar: decks as ticks, the car as a marker
    const bx = 12, bw = W - 24, by = 136;
    x.fillStyle = dim; x.fillRect(bx, by, bw, 3);
    for (let i = 0; i < r.ticks; i++) { const px = bx + (i / (r.ticks - 1)) * bw; x.fillRect(px - 1, by - 5, 2, 13); }
    const fx = bx + r.pos01 * bw; x.fillStyle = amber; x.fillRect(fx - 4, by - 7, 8, 17);
    x.font = 'bold 12px "DIN Condensed", "Arial Narrow", sans-serif'; x.fillStyle = dim; x.fillText(r.from, bx - 4, by + 12);
    x.textAlign = 'right'; x.fillText(r.to, bx + bw + 4, by + 12); x.textAlign = 'left';
    this.screen.tex.needsUpdate = true;
  }
}
