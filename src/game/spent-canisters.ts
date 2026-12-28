// The quench gun's empties. Each is a real body: it jumps out of the breech, clatters where it truly lands, rolls, smokes and lies there
// a while. For its first moments it is drawn with the gun, which is always in front of the world, so it never slips behind the barrel.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { audio } from '../audio';
import { bottle, type FlaskMaterials } from '../render/quench-gun';
import { T } from '../tuning';
import type { Game } from './game';
import { G_DEBRIS, RAPIER } from './physics';

const { spent: MOST, spentLife: LIFE } = T.quench.reload, WITH_GUN = 0.13, FADE = 0.8;
const rnd = (a: number, b: number) => a + Math.random() * (b - a);
const _m = new THREE.Matrix4(), _p = new THREE.Vector3(), _q = new THREE.Quaternion(), _s = new THREE.Vector3(), COLD = new THREE.Color(0.7, 0.86, 0.95);

interface Spent { body: RAPIER.RigidBody; age: number; fall: THREE.Vector3; quiet: number; smoke: number; hits: number }

export class SpentCanisters {
  readonly live: Spent[] = [];
  private world: THREE.InstancedMesh;
  private near: THREE.Mesh;

  constructor(private g: Game, flasks: FlaskMaterials) {
    const parts: THREE.BufferGeometry[] = [];
    bottle(flasks.rime, flasks.rime, flasks.rime).traverse((o) => { if (o instanceof THREE.Mesh) parts.push(o.geometry); });
    const shape = mergeGeometries(parts)!;
    this.world = new THREE.InstancedMesh(shape, flasks.rime, MOST + 1);
    this.world.count = 0; this.world.visible = false; this.world.frustumCulled = false; this.world.name = 'Spent canisters';
    this.world.userData.noShadow = this.world.userData.noDebris = true;
    this.near = new THREE.Mesh(shape, flasks.rime);
    this.near.visible = false; this.near.frustumCulled = false;
    g.scene.add(this.world); g.vmCam.add(this.near);
  }

  /** How much wider the world's lens is than the gun's: the same spot on the screen is this much further off the axis in the world. */
  private get lens() {
    const half = (c: THREE.PerspectiveCamera) => Math.tan(THREE.MathUtils.degToRad(c.fov / 2));
    return half(this.g.camera) / half(this.g.vmCam);
  }

  /** Out of the breech. All in view space, as the gun is drawn; `drift` is the player's own speed, in the world. */
  throw(at: THREE.Vector3, turn: THREE.Quaternion, velocity: THREE.Vector3, spin: THREE.Vector3, drift: THREE.Vector3) {
    const { camera, physics } = this.g, k = this.lens, eye = camera.position;
    const p = new THREE.Vector3(at.x * k, at.y * k, at.z).applyQuaternion(camera.quaternion).add(eye);
    if (!physics.los(eye, p)) p.lerpVectors(eye, p, 0.25); // nose to a wall: on your side of it
    const v = velocity.clone().applyQuaternion(camera.quaternion).add(drift), w = spin.clone().applyQuaternion(camera.quaternion), q = camera.quaternion.clone().multiply(turn);
    const body = physics.world.createRigidBody(RAPIER.RigidBodyDesc.dynamic().setTranslation(p.x, p.y, p.z).setRotation(q)
      .setLinvel(v.x, v.y, v.z).setAngvel(w).setLinearDamping(0.12).setAngularDamping(0.9).setCcdEnabled(true));
    physics.world.createCollider(RAPIER.ColliderDesc.roundCylinder(0.056, 0.026, 0.006).setRestitution(0.42).setFriction(0.55).setDensity(3).setCollisionGroups(G_DEBRIS), body);
    this.live.push({ body, age: 0, fall: v, quiet: 0.05, smoke: 0, hits: 0 });
    const over = this.live.length - MOST;
    for (let i = 0; i < over; i++) this.live[i]!.age = Math.max(this.live[i]!.age, LIFE);
    if (this.live.length > MOST + 1) this.drop(0);
  }

  private drop(i: number) { this.g.physics.world.removeRigidBody(this.live[i]!.body); this.live.splice(i, 1); }
  clear() { while (this.live.length) this.drop(0); this.world.visible = this.near.visible = false; }

  update(dt: number) {
    const { fx } = this.g;
    for (let i = this.live.length - 1; i >= 0; i--) {
      const s = this.live[i]!, was = s.age;
      s.age += dt; s.quiet -= dt;
      if (s.age > LIFE + FADE) { this.drop(i); continue; }
      const v = s.body.linvel(), t = s.body.translation();
      _p.set(t.x, t.y, t.z);
      // A knock is any change of speed that falling doesn't explain.
      const knock = was === 0 ? 0 : Math.hypot(v.x - s.fall.x, v.y - s.fall.y + 26 * dt, v.z - s.fall.z);
      s.fall.set(v.x, v.y, v.z);
      if (knock > 0.7 && s.quiet <= 0) {
        s.quiet = 0.045;
        audio.play('quench_spent', { pos: _p, volume: Math.min(1, 0.16 + knock / 9), pitch: 1.07 - Math.min(0.14, knock / 50) + rnd(-0.03, 0.03) });
        if (s.hits++ < 3) fx.shards(_p, 3, fx.iceMat, 0.018, 1.6, 0.05);
      }
      // it smokes as it warms
      s.smoke += dt * 16 * Math.max(0, 1 - s.age / 4);
      for (; s.smoke > 1; s.smoke--) if (s.age > 0.2) fx.smoke.spawn(_p, new THREE.Vector3(rnd(-0.15, 0.15), rnd(0, 0.12), rnd(-0.15, 0.15)), COLD, rnd(0.05, 0.1), rnd(0.5, 1), 0.12, 1.5, 0.14, 0.14);
    }
  }

  /** Once the camera is placed for the frame. */
  draw() {
    const { camera } = this.g;
    let n = 0;
    this.near.visible = false;
    for (const s of this.live) {
      const t = s.body.translation(), r = s.body.rotation();
      _p.set(t.x, t.y, t.z); _q.set(r.x, r.y, r.z, r.w);
      if (s.age < WITH_GUN) {
        const k = this.lens;
        this.near.visible = true;
        this.near.quaternion.copy(camera.quaternion).invert();
        this.near.position.copy(_p).sub(camera.position).applyQuaternion(this.near.quaternion);
        this.near.position.x /= k; this.near.position.y /= k;
        this.near.quaternion.multiply(_q);
        this.near.scale.setScalar(0.82);
        continue;
      }
      // Held things are drawn small. Lying in the world it is its own size.
      const size = (0.82 + 0.3 * THREE.MathUtils.smoothstep(s.age, WITH_GUN, 0.6)) * (1 - THREE.MathUtils.clamp((s.age - LIFE) / FADE, 0, 1));
      this.world.setMatrixAt(n++, _m.compose(_p, _q, _s.setScalar(size)));
    }
    this.world.count = n; this.world.visible = n > 0;
    if (n) this.world.instanceMatrix.needsUpdate = true;
  }
}
