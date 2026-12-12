// The Spire Lift car: a 5 x 5 m freight cage with a vertical-lift gate, a control pedestal with a status screen, a work
// light and two amber beacons. Level 1 rides it up its shaft (wake-cycle/spirelift.ts); Level 2 opens inside it, parked
// at the Foundry's hoist house. The car owns its kinematic deck, so whatever stands on it moves with it.
import * as THREE from 'three';
import { Kit, cbox, cyl, at, rod, sphere, lathe } from '../../render/models';
import { LIGHT } from '../../render/lighting';
import { RAPIER } from '../../game/physics';
import type { Game, Lamp } from '../../game/game';

export const CAR_HALF = 2.5;                       // car is 5 m x 5 m
export const GATE_W = 3.2, GATE_H = 2.2, GATE_UP = 2.35;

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
  for (const [, size, col] of lines) { x.font = `bold ${size}px "DIN Condensed", "Arial Narrow", sans-serif`; x.fillStyle = col; }
  let y = 0; const total = lines.reduce((a, l) => a + l[1] * 1.1, 0); y = (h - total) / 2;
  for (const [text, size, col] of lines) { x.font = `bold ${size}px "DIN Condensed", "Arial Narrow", sans-serif`; x.fillStyle = col; x.fillText(text, w / 2, y + size * 0.55); y += size * 1.1; }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}

/** what the pedestal screen shows */
export interface CarReadout {
  deck: number; state: string; ascending: boolean; arrived: boolean; active: boolean;
  gate: string; brake: string; speed: number; chevrons: number | null;
  /** 0..1 along the shaft, and how many deck ticks to draw */
  pos01: number; ticks: number; from: string; to: string; blink: number;
}

export class LiftCar {
  car = new THREE.Group();
  gate = new THREE.Group();
  lamp!: Lamp; beacons: Lamp[] = [];
  button!: THREE.MeshStandardMaterial;
  deck: RAPIER.RigidBody;
  y: number;
  private screen: { ctx: CanvasRenderingContext2D; tex: THREE.CanvasTexture; last: string };

  /** (x, y, z): centre of the deck surface. yaw: the gate faces local +z rotated by yaw */
  constructor(private g: Game, public x: number, y: number, public z: number, public yaw = 0, o: { gateUp?: boolean } = {}) {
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
    // three walled sides: kick plate, a waist-high panel, a rounded handrail and open straps above (so you see the shaft go by)
    const side = (axis: 'x' | 'z', s: number, from: number, to: number) => {
      const wall = (a: number, b: number, y0: number, y1: number, d: number) => axis === 'z' ? blk(a, y0, s * HALF - (s > 0 ? d : 0), b, y1, s * HALF + (s < 0 ? d : 0)) : blk(s * HALF - (s > 0 ? d : 0), y0, a, s * HALF + (s < 0 ? d : 0), y1, b);
      k.add(M.steel, wall(from, to, 0, 0.18, 0.05));
      k.add(M.hullDark, wall(from, to, 0.18, 1.02, 0.03));
      const inset = -s * 0.06;
      const rail = axis === 'z' ? rod([from, 1.06, s * HALF + inset], [to, 1.06, s * HALF + inset], 0.03, 10) : rod([s * HALF + inset, 1.06, from], [s * HALF + inset, 1.06, to], 0.03, 10);
      k.add(M.steel, boxUV(rail));
      for (let a = from + 1.0; a < to - 0.3; a += 1.0) k.add(M.steel, axis === 'z' ? blk(a - 0.03, 1.02, s * HALF - 0.02, a + 0.03, 2.36, s * HALF + 0.02) : blk(s * HALF - 0.02, 1.02, a - 0.03, s * HALF + 0.02, 2.36, a + 0.03));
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
    k.add(M.steel, blk(-0.35, 4.95, -0.25, 0.35, 5.1, 0.25)); // rope hitch
    // the car's own work-light: a caged bulkhead slung under the crosshead
    k.add(M.hullDark, blk(-0.35, 4.42, -0.16, 0.35, 4.6, 0.16));
    k.add(lampMat, blk(-0.3, 4.36, -0.12, 0.3, 4.42, 0.12, 0.004));
    for (let i = -2; i <= 2; i++) k.add(M.steel, blk(i * 0.14 - 0.008, 4.34, -0.14, i * 0.14 + 0.008, 4.42, 0.14, 0.002));
    // amber beacons at the crosshead's ends
    for (const sx of [-1, 1]) {
      k.add(M.hullDark, boxUV(at(cyl(0.1, 0.06, 14), sx * 2.1, 4.98, 0)));
      k.add(beaconMat, boxUV(at(lathe([[0.08, 0], [0.08, 0.08], [0.055, 0.14], [0, 0.16]], 14), sx * 2.1, 5.01, 0)));
    }
    // control pedestal by the back corner, angled toward the gate: a status screen, a green RUN button and a red STOP
    const ped = new THREE.Group(); ped.position.set(1.75, 0, -1.85); ped.rotation.y = -0.55;
    const pk = new Kit();
    pk.add(M.hullDark, blk(-0.24, 0, -0.18, 0.24, 1.0, 0.18, 0.02));
    pk.add(M.steel, boxUV(at(cbox(0.56, 0.06, 0.44, 0.015), 0, 1.06, 0.04, 0.5)));
    pk.add(M.steel, blk(-0.28, 0, -0.22, 0.28, 0.06, 0.22));
    pk.add(this.button, boxUV(at(cyl(0.05, 0.04, 16), -0.14, 1.055, 0.15, 0.5)));
    pk.add(stop, boxUV(at(sphere(0.055, 12, 8), 0.15, 1.06, 0.15)));
    pk.add(M.hazard, boxUV(at(cyl(0.075, 0.015, 16), 0.15, 1.04, 0.15, 0.5)));
    pk.into(ped);
    const sc = document.createElement('canvas'); sc.width = 256; sc.height = 160;
    const stex = new THREE.CanvasTexture(sc); stex.colorSpace = THREE.SRGBColorSpace;
    const scr = new THREE.Mesh(new THREE.PlaneGeometry(0.34, 0.21), new THREE.MeshBasicMaterial({ map: stex, toneMapped: false, color: new THREE.Color(0.8, 0.8, 0.8) }));
    scr.position.set(0, 1.15, -0.06); scr.rotation.set(-1.07, 0, 0); // flush on the sloped desk, tipped toward the rider
    ped.add(scr);
    this.screen = { ctx: sc.getContext('2d')!, tex: stex, last: '' };
    // capacity plate on the back wall
    const cap = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 0.34), new THREE.MeshStandardMaterial({ map: plateTexture([['SPIRE LIFT  ·  CAR 1', 46, '#e8b030'], ['RATED LOAD 6 000 KG  ·  NO RIDERS ON CAR TOP', 26, '#b8c0c8']]), roughness: 0.6, metalness: 0.3 }));
    cap.position.set(-0.9, 1.75, -HALF + 0.04);
    this.car.add(ped, cap);
    k.into(this.car);
    for (const m of this.car.children) if (m instanceof THREE.Mesh) { m.castShadow = true; m.receiveShadow = true; }

    // the gate: a vertical-lift grille of round bars and flat straps, parked up in the header until you're aboard
    const gk = new Kit();
    for (let x = -GATE_W / 2 + 0.06; x <= GATE_W / 2 - 0.05; x += 0.11) gk.add(M.steel, boxUV(at(cyl(0.011, GATE_H, 6), x, GATE_H / 2, 0)));
    for (const y of [0.04, GATE_H * 0.5, GATE_H - 0.04]) gk.add(M.steel, blk(-GATE_W / 2, y - 0.035, -0.015, GATE_W / 2, y + 0.035, 0.015));
    gk.add(M.hazard, blk(-GATE_W / 2, 0, -0.03, GATE_W / 2, 0.1, 0.03, 0.006));
    gk.into(this.gate);
    this.gate.position.set(0, o.gateUp === false ? 0 : GATE_UP, HALF + 0.02);
    this.car.add(this.gate);
    this.car.position.set(x, y, z); this.car.rotation.y = yaw;
    scene.add(this.car);

    // ---------------- lights that ride with the car
    this.lamp = g.addLamp({ pos: [x, y + 4.2, z], color: LIGHT.halogen, intensity: 11, dist: 9, flicker: 'hum', seed: 7 });
    this.lamp.mat = lampMat; this.lamp.matK = lampMat.emissiveIntensity;
    for (const sx of [-1, 1]) {
      const b = g.addLamp({ pos: [x + sx * 2.1, y + 5.3, z], color: 0xffa020, intensity: 8, dist: 7, flicker: 'beacon', seed: sx > 0 ? 0.5 : 0 });
      b.mat = beaconMat; b.matK = beaconMat.emissiveIntensity; b.on = false; this.beacons.push(b);
    }

    // the deck you stand on (kinematic: it carries the collision up the shaft with the car)
    const w = g.physics.world;
    this.deck = w.createRigidBody(RAPIER.RigidBodyDesc.kinematicPositionBased().setTranslation(x, y - 0.1, z));
    w.createCollider(RAPIER.ColliderDesc.cuboid(HALF, 0.1, HALF).setCollisionGroups((1 << 16) | 0xffff), this.deck);
  }

  /** world position of a point given in the car's frame */
  local(lx: number, ly: number, lz: number) { return new THREE.Vector3(lx, ly, lz).applyAxisAngle(new THREE.Vector3(0, 1, 0), this.yaw).add(new THREE.Vector3(this.x, this.y, this.z)); }

  /** move the car, its deck and its lights to height y */
  place(y: number) {
    this.y = y;
    this.car.position.y = y;
    this.deck.setNextKinematicTranslation({ x: this.x, y: y - 0.1, z: this.z });
    this.lamp.pos.set(this.x, y + 4.2, this.z);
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
