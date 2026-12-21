// The mouth of a pipe an Eel lives in. Inside the bore a steel funnel narrows to a throat it can brace on; over the throat
// sits a bolted blank with a beacon. The blank is the warning: something runs along the pipe, the bolts jump, steam jets
// round the rim, the beacon flashes. Then it goes across the room, and the Eel is right behind it.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { audio } from '../../audio';
import type { Eel } from '../../game/eel';
import type { Game } from '../../game/game';
import type { LevelBuilder, V3 } from '../../game/level';
import { at, cbox, cyl, latheZ, rod, torus } from '../../render/models';
import { EEL } from '../../render/robots-hydro';
import { T } from '../../tuning';

const K = T.eelPort;
/** the bore's axis over the floor, and the throat's radius */
export const AXIS = 0.88, THROAT = 0.6;
const rnd = (a: number, b: number) => a + Math.random() * (b - a);
const UP = new THREE.Vector3(0, 1, 0);
const vec = (p: V3) => new THREE.Vector3(...p);
const yawTo = (dir: THREE.Vector3) => Math.atan2(-dir.x, -dir.z);
/** out of the bore and into the room */
export const outOf = ({ tail, lip }: { tail: V3; lip: V3 }) => vec(lip).sub(vec(tail)).setY(0).normalize();

/** The parts that never move. */
export function buildPipePort(b: LevelBuilder, mouth: { tail: V3; lip: V3 }) {
  const dir = outOf(mouth), yaw = yawTo(dir), run = vec(mouth.lip).distanceTo(vec(mouth.tail)), centre = vec(mouth.lip).add(new THREE.Vector3(0, AXIS, 0));
  const put = (mat: string, ...gs: THREE.BufferGeometry[]) => { for (const g of gs) b.geo(mat, g.rotateY(yaw).translate(centre.x, centre.y, centre.z)); };
  // face ring, cone, and the liner running back into the dark (forward is out of the bore)
  put('gunmetal', latheZ([[1.0, -0.12], [1.17, -0.06], [1.17, 0.1], [1.1, 0.15], [0.78, 0.17], [0.74, 0.13], [THROAT + 0.02, 0.13], [THROAT, 0.09], [THROAT, -0.55]], 40));
  put('steel', latheZ([[THROAT, -0.55], [THROAT + 0.012, -0.6], [THROAT + 0.012, -run + 0.1]], 24));
  for (let z = -0.9; z > -run + 0.2; z -= 0.75) put('gunmetal', at(torus(THROAT + 0.004, 0.02, 6, 24), 0, 0, -z));
  for (let i = 0; i < 12; i++) {
    const a = ((i + 0.5) / 12) * Math.PI * 2, x = Math.cos(a), y = Math.sin(a);
    if (y > -0.85) put('steel', at(cyl(0.034, 0.05, 6), x * 0.97, y * 0.97, -0.175, Math.PI / 2));
    if (i % 2) put('gunmetal', at(cbox(0.05, 0.2, 0.14, 0.012), x * 1.07, y * 1.07, -0.12, 0, 0, a - Math.PI / 2));
  }
  // a purge line over the top, with its cock
  put('copper2', rod([-0.62, 0.99, -0.1], [-0.2, 1.24, -0.13], 0.028, 8), rod([-0.2, 1.24, -0.13], [0.55, 1.24, -0.13], 0.028, 8), rod([0.55, 1.24, -0.13], [0.72, 0.92, -0.1], 0.028, 8));
  put('steel', at(cyl(0.05, 0.1, 8), 0.16, 1.24, -0.13, 0, 0, Math.PI / 2), at(cbox(0.03, 0.03, 0.22, 0.008), 0.16, 1.32, -0.13));
}

let capParts: { shell: THREE.BufferGeometry; trim: THREE.BufferGeometry; band: THREE.BufferGeometry } | null = null;
function capGeometry() {
  if (capParts) return capParts;
  const R = THROAT + 0.13, bolts = Array.from({ length: 8 }, (_, i) => { const a = ((i + 0.5) / 8) * Math.PI * 2; return at(cyl(0.032, 0.06, 6), Math.cos(a) * (R - 0.06), Math.sin(a) * (R - 0.06), -0.1, Math.PI / 2); });
  const merge = (gs: THREE.BufferGeometry[]) => mergeGeometries(gs.map((g) => { const n = g.index ? g.toNonIndexed() : g; for (const k of Object.keys(n.attributes)) if (!['position', 'normal', 'uv'].includes(k)) n.deleteAttribute(k); return n; }))!;
  return (capParts = {
    shell: merge([latheZ([[0, 0.11], [0.26, 0.1], [0.42, 0.065], [0.47, 0.03], [R, 0.03], [R, -0.02], [THROAT - 0.02, -0.02], [THROAT - 0.02, -0.08], [0, -0.08]], 32)]),
    trim: merge([...bolts, at(cbox(1.02, 0.1, 0.07, 0.02), 0, 0, -0.13), at(cbox(0.1, 1.02, 0.07, 0.02), 0, 0, -0.12), at(torus(0.2, 0.024, 8, 20), 0, 0, -0.2)]),
    band: merge([latheZ([[R - 0.004, 0.031], [R - 0.004, 0.037], [0.49, 0.037], [0.49, 0.031]], 32)]),
  });
}

export class PipePort {
  readonly centre: THREE.Vector3; readonly out: THREE.Vector3;
  open = false;
  private cap = new THREE.Group(); private beacon: THREE.MeshStandardMaterial; private home: THREE.Quaternion;
  private body?: ReturnType<Game['physics']['addStaticBox']>;
  private warned = Infinity; private knock = 0; private jolt = 0; private leak = 0;

  constructor(private g: Game, readonly mouth: { tail: V3; lip: V3 }, zoneAt?: V3) {
    this.out = outOf(mouth);
    this.centre = vec(mouth.lip).add(new THREE.Vector3(0, AXIS, 0));
    const { shell, trim, band } = capGeometry(), kit = g.kit;
    this.beacon = new THREE.MeshStandardMaterial({ color: 0x1c0d04, emissive: 0xff7a1c, emissiveIntensity: 0.25, toneMapped: false });
    const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.075, 14, 10), this.beacon); lamp.position.set(0, 0.36, -0.12);
    const ochre = new THREE.MeshStandardMaterial({ color: 0xb8741f, roughness: 0.55, metalness: 0.35 });
    this.cap.add(new THREE.Mesh(shell, kit.mat('gunmetal')), new THREE.Mesh(trim, kit.mat('steel')), new THREE.Mesh(band, ochre), lamp);
    this.cap.position.copy(this.centre).addScaledVector(this.out, 0.17);
    this.cap.quaternion.copy(this.home = new THREE.Quaternion().setFromAxisAngle(UP, yawTo(this.out)));
    this.cap.traverse((o) => { o.castShadow = o.receiveShadow = true; });
    g.scene.add(this.cap);
    if (zoneAt) g.tagZone(this.cap, vec(zoneAt));
    this.body = g.physics.addStaticBox(this.cap.position.clone(), new THREE.Vector3(1, 0.95, 0.09), this.home);
    // the bore is no way out for anyone: solid from just inside the throat
    g.physics.addStaticBox(this.centre.clone().addScaledVector(this.out, -1.6), new THREE.Vector3(1, 0.95, 0.4), this.home);
  }

  /** Put an Eel in the pipe, nose just behind the blank. `floor`: where it goes from the lip, on the room's floor. */
  lurk(eel: Eel, floor: THREE.Vector3[]) {
    const { centre, out } = this, run = this.centre.distanceTo(vec(this.mouth.tail).setY(this.centre.y));
    const on = (d: number, y = 0) => centre.clone().addScaledVector(out, d).add(new THREE.Vector3(0, y, 0));
    const ground = this.mouth.lip[1] + EEL.ride - centre.y;
    // it comes up from under the floor at the far end, so its tail is never in the next room
    const path = [on(-run + 0.1, -6), on(-run + 0.1, -2.2), on(-run + 0.45, -0.5), on(-run + 1.2), on(-1), on(0.1), on(0.75, ground * 0.42), on(1.45, ground * 0.93), on(2.1, ground), ...floor.map((p) => p.clone().setY(p.y + EEL.ride))];
    eel.lurk(path, on(0.1), 0.75);
  }

  /** `then` runs as the blank goes */
  warn(then: () => void) {
    this.arm();
    this.g.after(K.warn, () => { this.burst(); then(); });
  }
  /** start the warning. Something else decides when it goes */
  arm() { this.warned = this.g.time.now; }
  /** already gone, long ago */
  clear() {
    this.open = true; this.warned = Infinity;
    if (this.body) this.g.physics.world.removeCollider(this.body, false);
    this.body = undefined;
    this.cap.removeFromParent();
  }
  burst() {
    const { g, centre, out } = this;
    this.warned = Infinity;
    const first = !this.open;
    if (first) {
      this.open = true;
      if (this.body) g.physics.world.removeCollider(this.body, false);
      this.body = undefined;
      this.cap.position.addScaledVector(out, 0.3);
      this.beacon.emissiveIntensity = 0;
      const side = new THREE.Vector3(-out.z, 0, out.x);
      g.fx.addDebris(this.cap, new THREE.Vector3(1.35, 1.35, 0.14), out.clone().multiplyScalar(11).addScaledVector(side, rnd(-3, 3)).setY(4.6), 20, new THREE.Vector3(rnd(-7, 7), rnd(-3, 3), rnd(-7, 7)));
      g.fx.sparkBurst(centre, out, 60, 0xffc890, 12);
      g.fx.flash(centre.clone().addScaledVector(out, 0.8), 0xffb070, 110, 11, 0.22);
    }
    audio.play(first ? 'pipe_burst' : 'pipe_rattle', { pos: centre });
    g.fx.addTrauma(first ? 0.34 : 0.12);
    // a ring of vapour snaps outward and is gone before the head comes through it
    const side = new THREE.Vector3(-out.z, 0, out.x);
    for (let i = 0; i < 40; i++) {
      const a = (i / 40) * Math.PI * 2, r = side.clone().multiplyScalar(Math.cos(a)).setY(Math.sin(a));
      g.fx.smoke.spawn(centre.clone().addScaledVector(r, THROAT * 0.9).addScaledVector(out, 0.25), r.clone().multiplyScalar(rnd(4, 7)).addScaledVector(out, rnd(0.5, 3)), new THREE.Color(0.55, 0.65, 0.65), rnd(0.1, 0.26), rnd(0.3, 0.75), -0.1, 2.6, 0.9, 0.2);
    }
  }
  /** how far the warning has run, 0..1 */
  get alarm() { return this.warned === Infinity ? 0 : Math.min(1, (this.g.time.now - this.warned) / K.warn); }

  update(dt: number) {
    if (this.open || this.warned === Infinity) return;
    const { g, centre, out } = this, k = this.alarm;
    this.knock -= dt;
    if (this.knock <= 0) {
      this.knock = THREE.MathUtils.lerp(0.42, 0.16, k); this.jolt = 1;
      audio.play('pipe_rattle', { pos: centre, volume: 0.55 + 0.45 * k, pitch: 0.9 + 0.3 * k });
      g.fx.addTrauma(0.02 + 0.05 * k);
      for (let i = 0; i < 8; i++) { const a = rnd(0, 6.28); g.fx.sparkBurst(centre.clone().add(new THREE.Vector3(-out.z * Math.cos(a), Math.sin(a), out.x * Math.cos(a)).multiplyScalar(0.7)).addScaledVector(out, 0.2), out, 2, 0xffc890, 4); }
    }
    this.jolt *= Math.exp(-dt * 13);
    this.cap.position.copy(centre).addScaledVector(out, 0.17 + 0.07 * this.jolt * (0.4 + k));
    this.cap.quaternion.copy(this.home).multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(rnd(-1, 1) * 0.06 * this.jolt, rnd(-1, 1) * 0.06 * this.jolt, rnd(-1, 1) * 0.05 * this.jolt)));
    this.beacon.emissiveIntensity = Math.sin((g.time.now - this.warned) * (11 + 12 * k)) > 0 ? 9 : 0.4;
    // steam finds the gaps
    this.leak += dt * (20 + 70 * k);
    for (; this.leak > 1; this.leak--) {
      const a = Math.floor(rnd(0, 8)) / 8 * Math.PI * 2, r = new THREE.Vector3(-out.z * Math.cos(a), Math.sin(a), out.x * Math.cos(a));
      g.fx.smoke.spawn(centre.clone().addScaledVector(r, 0.72).addScaledVector(out, 0.16), r.clone().multiplyScalar(rnd(2.5, 5) * (0.5 + k)).addScaledVector(out, rnd(0.4, 1.6)), new THREE.Color(0.75, 0.82, 0.82), rnd(0.05, 0.12), rnd(0.25, 0.6), -0.2, 2.4, 1.1, 0.4);
    }
  }
}
