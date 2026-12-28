// I. The heavy freight platform: the Foundry's way down. An 11 x 11 m checker-plate deck on a girder under-frame, guide
// stiles whose shoes ride the shaft's four yellow columns, a crosshead with the hoist rope sockets, rails on three sides
// (open to the tunnel), a control pedestal, a work light and two amber beacons. A live set piece: at the exit its gate
// drops across the tunnel side, the brake lets go and it sinks down the shaft with you on it, ropes paying out above.
import * as THREE from 'three';
import { setLevelMeshShadows } from '../../render/lampshadows';
import { at, cbox, cyl, rod } from '../../render/models';
import { LIGHT } from '../../render/lighting';
import { Prop } from '../../game/furniture';
import { RAPIER } from '../../game/physics';
import type { Game, Lamp } from '../../game/game';
import { audio } from '../../audio';
import { FREIGHT as FR } from './layout';
import { ibeam } from './props';

/** sheave centres (world x, z), the rope drop from their underside, and the crosshead's height above the deck */
const SHEAVES: [number, number][] = [[24, -162], [29, -162], [24, -154], [29, -154]];
const SHEAVE_Y = 12.7, CROSS_Y = 4.4, GATE_H = 2.3;
/** guide columns in the platform's frame */
const COL_X = 6, COL_Z = 8.4;

function platform(): Prop {
  const p = new Prop(), hx = FR.hx, hz = FR.hz;
  // deck: checker plate on a perimeter channel, hazard nosing round the edges
  p.add('checker', at(cbox(hx * 2, 0.06, hz * 2, 0.01), 0, -0.03, 0));
  p.add('castIron3', at(cbox(hx * 2 + 0.1, 0.34, 0.14, 0.02), 0, -0.23, hz), at(cbox(hx * 2 + 0.1, 0.34, 0.14, 0.02), 0, -0.23, -hz));
  p.add('castIron3', at(cbox(0.14, 0.34, hz * 2, 0.02), hx, -0.23, 0), at(cbox(0.14, 0.34, hz * 2, 0.02), -hx, -0.23, 0));
  p.add('hazard', at(cbox(0.2, 0.012, hz * 2, 0.003), -hx + 0.1, 0.006, 0)); // the open edge you walk on over
  // under-frame: two deep main girders, cross girders, the stiles' bottom beams
  for (const z of [-3.2, 3.2]) p.add('paintYellow2', ibeam([-hx, -0.75, z], [hx, -0.75, z], 0.9, 0.36));
  for (let x = -hx + 0.6; x < hx; x += 2.1) p.add('hullDark', ibeam([x, -0.55, -hz], [x, -0.55, hz], 0.5, 0.22));
  for (const s of [-1, 1]) p.add('paintYellow2', ibeam([s * 5.5, -0.6, -COL_Z], [s * 5.5, -0.6, COL_Z], 0.7, 0.3));
  // stiles at the four guide columns, shoes with wear pads hugging the column faces, top and bottom
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    const x = sx * 5.45, z = sz * COL_Z;
    p.add('paintYellow2', at(cbox(0.32, CROSS_Y + 1.1, 0.42, 0.03), x, (CROSS_Y - 1.1) / 2 + 0.05, z));
    for (const y of [-0.4, CROSS_Y - 0.2]) {
      p.add('castIron3', at(cbox(0.16, 0.5, 0.9, 0.02), sx * (COL_X - 0.33), y, z));
      p.add('castIron3', at(cbox(0.5, 0.5, 0.12, 0.02), sx * (COL_X - 0.05), y, z - 0.37), at(cbox(0.5, 0.5, 0.12, 0.02), sx * (COL_X - 0.05), y, z + 0.37));
      p.add('rubber', at(cbox(0.03, 0.4, 0.4, 0.005), sx * (COL_X - 0.24), y, z));
    }
    // a diagonal brace from the stile to the deck corner
    p.add('hullDark', rod([x, 2.2, z - sz * 0.2], [sx * (FR.hx - 0.4), -0.05, sz * (FR.hz - 0.3)], 0.06, 8));
  }
  // crosshead: side beams over the stiles, two cross beams carrying the rope sockets
  for (const s of [-1, 1]) p.add('paintYellow2', ibeam([s * 5.45, CROSS_Y, -COL_Z - 0.2], [s * 5.45, CROSS_Y, COL_Z + 0.2], 0.6, 0.3));
  for (const z of [-4, 4]) p.add('paintYellow2', ibeam([-5.6, CROSS_Y + 0.1, z], [5.6, CROSS_Y + 0.1, z], 0.8, 0.34));
  for (const [wx, wz] of SHEAVES) {
    const x = wx - FR.cx, z = wz - FR.cz;
    p.add('castIron3', at(cyl(0.22, 0.5, 14), x, CROSS_Y + 0.75, z), at(cbox(0.6, 0.12, 0.6, 0.02), x, CROSS_Y + 0.52, z));
    p.add('steel', at(cyl(0.05, 0.4, 8), x, CROSS_Y + 1.15, z));
  }
  // rails on the three closed sides: posts, top rail, knee rail, toe plate
  const rail = (a: [number, number], c: [number, number]) => {
    const L = Math.hypot(c[0] - a[0], c[1] - a[1]), n = Math.max(1, Math.round(L / 1.5));
    for (let i = 0; i <= n; i++) { const x = a[0] + ((c[0] - a[0]) * i) / n, z = a[1] + ((c[1] - a[1]) * i) / n; p.add('paintYellow2', rod([x, 0, z], [x, 1.1, z], 0.03, 8)); }
    p.add('paintYellow2', rod([a[0], 1.1, a[1]], [c[0], 1.1, c[1]], 0.035, 8), rod([a[0], 0.58, a[1]], [c[0], 0.58, c[1]], 0.022, 6));
    const yaw = Math.atan2(-(c[1] - a[1]), c[0] - a[0]);
    p.add('hazard', at(cbox(L, 0.16, 0.02, 0.004), (a[0] + c[0]) / 2, 0.08, (a[1] + c[1]) / 2, 0, yaw));
  };
  const ix = hx - 0.06, iz = hz - 0.06;
  rail([-ix, -iz], [ix, -iz]); rail([ix, -iz], [ix, iz]); rail([ix, iz], [-ix, iz]);
  // the control pedestal: a cabinet with a sloped panel, a lit readout and a mushroom stop (the run lever on its front is the level's hand gear)
  p.add('hullDark', at(cbox(0.7, 1.05, 0.55, 0.04), 4.6, 0.525, -4.4)); p.add('castIron3', at(cbox(0.76, 0.06, 0.62, 0.02), 4.6, 1.1, -4.42, -0.35));
  p.add('emi_ffa030_1.6', at(cbox(0.36, 0.005, 0.18, 0.002), 4.52, 1.14, -4.42, -0.35));
  p.add('steel', at(cyl(0.045, 0.03, 12), 4.82, 1.16, -4.3)); p.add('emi_ff2b1a_2', at(cyl(0.05, 0.04, 12), 4.38, 1.16, -4.3));
  // the work light under the crosshead
  p.add('hullDark', at(cbox(0.9, 0.12, 0.4, 0.02), 0, CROSS_Y - 0.5, 0)); p.add('emi_ffe0b0_4', at(cbox(0.8, 0.02, 0.3, 0.005), 0, CROSS_Y - 0.57, 0));
  return p;
}

/** the tunnel-side gate: a tubular frame with a mesh infill that drops from the crosshead to close the open edge */
function gate(): Prop {
  const p = new Prop(), hz = FR.hz - 0.1;
  p.add('paintYellow2', rod([0, 0.05, -hz], [0, 0.05, hz], 0.04, 8), rod([0, GATE_H, -hz], [0, GATE_H, hz], 0.04, 8));
  for (const z of [-hz, hz]) p.add('paintYellow2', rod([0, 0.05, z], [0, GATE_H, z], 0.04, 8));
  for (let z = -hz + 0.25; z < hz; z += 0.25) p.add('steel', rod([0, 0.08, z], [0, GATE_H - 0.03, z], 0.008, 4));
  for (let y = 0.3; y < GATE_H; y += 0.25) p.add('steel', rod([0, y, -hz], [0, y, hz], 0.008, 4));
  p.add('hazard', at(cbox(0.03, 0.2, hz * 2, 0.004), 0, 1.1, 0));
  return p;
}

export class FreightLift {
  readonly root = new THREE.Group();
  private gateObj: THREE.Group;
  private ropes: THREE.Mesh[] = [];
  private body: RAPIER.RigidBody;
  private gateCollider: RAPIER.Collider | null = null;
  private lamps: { l: Lamp; y: number }[] = [];
  /** depth below the landing (positive = down) and seconds since the run began (-1 = parked) */
  drop = 0; private t = -1;

  constructor(private g: Game) {
    this.root.add(platform().object(g.mats));
    this.gateObj = gate().object(g.mats); this.gateObj.position.set(-FR.hx + 0.05, CROSS_Y - GATE_H - 0.1, 0); this.root.add(this.gateObj);
    this.root.position.set(FR.cx, FR.y, FR.cz);
    g.scene.add(this.root); g.tagZone(this.root, new THREE.Vector3(FR.cx, 2, FR.cz));
    // hoist ropes from the sheaves down to the crosshead sockets: unit cylinders hung from their top, stretched as it sinks
    const ropeGeo = cyl(0.045, 1, 8).translate(0, -0.5, 0);
    for (const [x, z] of SHEAVES) for (const dz of [-0.12, 0.12]) {
      const m = new THREE.Mesh(ropeGeo, g.mats.steel); m.position.set(x, SHEAVE_Y, z + dz); setLevelMeshShadows(m, false);
      g.scene.add(m); g.tagZone(m, new THREE.Vector3(x, 8, z)); this.ropes.push(m);
    }
    // the deck you stand on and the three railed sides ride a kinematic body
    const w = g.physics.world, G = (1 << 16) | 0xffff;
    this.body = w.createRigidBody(RAPIER.RigidBodyDesc.kinematicPositionBased().setTranslation(FR.cx, FR.y, FR.cz));
    const box = (c: [number, number, number], h: [number, number, number]) => w.createCollider(RAPIER.ColliderDesc.cuboid(...h).setTranslation(...c).setCollisionGroups(G), this.body);
    box([0, -0.15, 0], [FR.hx, 0.15, FR.hz]); box([4.6, 0.55, -4.4], [0.38, 0.55, 0.3]);
    box([0, 0.6, -FR.hz + 0.06], [FR.hx, 0.6, 0.05]); box([0, 0.6, FR.hz - 0.06], [FR.hx, 0.6, 0.05]); box([FR.hx - 0.06, 0.6, 0], [0.05, 0.6, FR.hz]);
    this.lamps.push({ l: g.addLamp({ pos: [FR.cx, FR.y + CROSS_Y - 0.7, FR.cz], color: LIGHT.halogen, intensity: 10, dist: 10, flicker: 'hum', seed: 4 }), y: CROSS_Y - 0.7 });
    for (const s of [-1, 1]) {
      const b = g.addLamp({ pos: [FR.cx + s * 5.45, FR.y + CROSS_Y + 0.5, FR.cz - 4], color: 0xffa020, intensity: 7, dist: 7, flicker: 'beacon', seed: s > 0 ? 0.5 : 0 });
      b.on = false; this.lamps.push({ l: b, y: CROSS_Y + 0.5 });
    }
    this.place();
    g.handGear.carry('exit', this.root);
  }

  /** start the run: the gate drops, the brake releases, down it goes */
  go() {
    if (this.t >= 0) return;
    this.t = 0;
    audio.play('lift_gate', { pos: new THREE.Vector3(FR.cx - FR.hx, 1.5, FR.cz) });
    for (const { l } of this.lamps.slice(1)) l.on = true;
  }

  update(dt: number) {
    if (this.t < 0) return;
    const prev = this.t; this.t += dt;
    // 0-1 s: the gate comes down; at 1 s it shuts (and becomes a wall), the brake bangs off, the platform sinks
    const k = Math.min(1, this.t / 1);
    this.gateObj.position.y = CROSS_Y - GATE_H - 0.1 - (CROSS_Y - GATE_H - 0.1) * k * k;
    if (prev < 1 && this.t >= 1) {
      this.gateCollider = this.g.physics.world.createCollider(RAPIER.ColliderDesc.cuboid(0.05, GATE_H / 2, FR.hz).setTranslation(-FR.hx + 0.05, GATE_H / 2, 0).setCollisionGroups((1 << 16) | 0xffff), this.body);
      audio.play('lift_stop', { pos: new THREE.Vector3(FR.cx, 1, FR.cz) }); this.g.fx.addTrauma(0.35);
    }
    if (this.t > 1) { const s = this.t - 1; this.drop = 0.55 * s * s + Math.max(0, s - 1.6) * 0.8; }
    this.place();
  }

  private place() {
    const y = FR.y - this.drop;
    this.root.position.y = y;
    this.body.setNextKinematicTranslation({ x: FR.cx, y, z: FR.cz });
    for (const r of this.ropes) r.scale.y = Math.max(0.1, SHEAVE_Y - (y + CROSS_Y + 1.3));
    for (const { l, y: ly } of this.lamps) l.pos.y = y + ly;
  }
}
