// QUENCH GUN canisters and the ice they leave. A canister lobs on an arc and bursts on the first thing it meets. Everything
// near is chilled, and ice spreads over whatever is there: floor, kerb and up the wall. A robot that treads on it chills
// too. No harm and no heat of its own: something else has to do the breaking.
import * as THREE from 'three';
import { Q_SHOT_PLAYER, Q_WORLD, type RayHit } from './physics';
import type { Game } from './game';
import type { Enemy } from './enemies';
import { audio } from '../audio';
import { T } from '../tuning';
import { halo } from './pickups';
import { bottle } from '../render/quench-gun';
import { iceDetail, icePhoto } from '../render/materials/ice-detail';

const rnd = (a: number, b: number) => a + Math.random() * (b - a);
const _v = new THREE.Vector3(), _d = new THREE.Vector3(), _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _s = new THREE.Vector3();
const UP = new THREE.Vector3(0, 1, 0), COLD = new THREE.Color(0xbfeeff);
/** how the ice is cut: arms round the middle, rings along each, ice crystals standing on it, sheets there can be at once */
const ARMS = 36, RINGS = 9, SPIKES = 46, SHEETS = 10;
/** m a creeping edge rides above the surface, and the deepest step it will follow down */
const LIFT = 0.12, STEP = 0.35;
const MELT = 1.4;

interface Spike { at: THREE.Vector3; turn: THREE.Quaternion; r: number; long: number; wide: number }

/** How much of its frost a burst gives a robot `d` metres away. A canister sets itself off beside a robot it passes, and that has
 *  to freeze it like a hit: at 1 m a drone used to get 94 of the 100 it takes, and flew on, white. */
export function burstShare(d: number) {
  const { fuse, radius } = T.quench;
  return d <= fuse ? 1 : 1 - 0.5 * (d - fuse) / (radius - fuse);
}

/** one sheet of ice: a fan of arms, each laid over the ground step by step, and up a wall if it meets one */
class IceSheet {
  readonly centre = new THREE.Vector3();
  readonly mesh: THREE.Mesh;
  private spikes: THREE.InstancedMesh;
  private crystals: Spike[] = [];
  private grow = { value: 0 }; private melt = { value: 0 }; private seed = { value: 0 };
  age = Infinity;
  constructor(private g: Game, crystal: THREE.BufferGeometry) {
    const n = 1 + ARMS * RINGS, geo = new THREE.BufferGeometry(), index: number[] = [];
    for (const [name, size] of [['position', 3], ['normal', 3], ['aIce', 3]] as const) geo.setAttribute(name, new THREE.BufferAttribute(new Float32Array(n * size), size).setUsage(THREE.DynamicDrawUsage));
    for (let a = 0; a < ARMS; a++) {
      const b = (a + 1) % ARMS, at = (arm: number, ring: number) => 1 + arm * RINGS + ring;
      index.push(0, at(a, 0), at(b, 0));
      for (let k = 0; k + 1 < RINGS; k++) index.push(at(a, k), at(a, k + 1), at(b, k + 1), at(a, k), at(b, k + 1), at(b, k));
    }
    geo.setIndex(index);
    this.mesh = new THREE.Mesh(geo, this.paint());
    this.mesh.renderOrder = 3; this.mesh.frustumCulled = false; this.mesh.visible = false; this.mesh.name = 'Quench ice';
    this.mesh.userData.noShadow = this.mesh.userData.treatAsOpaque = this.mesh.userData.noDebris = true;
    this.spikes = new THREE.InstancedMesh(crystal, g.fx.iceMat, SPIKES);
    this.spikes.frustumCulled = false; this.spikes.visible = false; this.spikes.userData.noShadow = this.spikes.userData.noDebris = true;
    g.scene.add(this.mesh, this.spikes);
  }
  private paint() {
    const m = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.2, metalness: 0, transparent: true, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 });
    m.name = 'quench-ice';
    m.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, { uGrow: this.grow, uMelt: this.melt, uSeed: this.seed, uIce: { value: iceDetail() }, uFrostPhoto: { value: icePhoto() } });
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 aIce; varying vec3 vIce;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvIce = aIce;');
      s.fragmentShader = s.fragmentShader
        .replace('#include <common>', `#include <common>
          varying vec3 vIce; uniform float uGrow, uMelt, uSeed; uniform sampler2D uIce, uFrostPhoto; float rime;`)
        .replace('#include <color_fragment>', `#include <color_fragment>
          vec2 at = vIce.xy + uSeed * vec2(3.7, 8.3);
          vec4 deep = texture2D(uIce, at * 0.21), fine = texture2D(uIce, at * 0.55 + 0.37);
          float hoar = texture2D(uFrostPhoto, at * 0.62).g;
          // fingers of frost at the rim, long and short, never a circle
          vec2 way = normalize(vIce.xy + 1e-4);
          float finger = texture2D(uIce, way * 0.33 + uSeed).b * 0.62 + texture2D(uIce, way * 1.4 + uSeed * 2.0).b * 0.38;
          float reach = uGrow * (0.66 + 0.5 * finger) * (1.0 - 0.45 * uMelt);
          float inside = 1.0 - smoothstep(reach - 0.16, reach, vIce.z + (hoar - 0.4) * 0.16);
          float vein = 1.0 - smoothstep(0.0, 0.10, deep.r), web = 1.0 - smoothstep(0.0, 0.07, fine.g);
          // thick and clear where it burst, white hoar toward the rim
          rime = clamp(smoothstep(0.35, 1.0, vIce.z / max(reach, 0.01)) * 0.8 + (hoar - 0.35) * 0.7 + (deep.b - 0.5) * 0.35, 0.0, 1.0);
          diffuseColor.rgb = mix(vec3(0.02, 0.13, 0.21), vec3(0.62, 0.77, 0.86), rime) + vec3(0.45, 0.68, 0.80) * (vein * 0.6 + web * 0.16) * (1.0 - rime * 0.6);
          diffuseColor.a = inside * mix(0.72, 0.95, rime) * (1.0 - uMelt * uMelt);`)
        .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mix(0.12, 0.7, rime);')
        .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += vec3(0.10, 0.42, 0.58) * (0.08 + 0.16 * (1.0 - rime));');
    };
    m.customProgramCacheKey = () => 'quench-ice';
    return m;
  }
  /** spread from `p`, a point on a surface facing `n` */
  lay(p: THREE.Vector3, n: THREE.Vector3, radius: number) {
    const geo = this.mesh.geometry, pos = geo.getAttribute('position'), nor = geo.getAttribute('normal'), ice = geo.getAttribute('aIce');
    const across = Math.abs(n.y) < 0.9 ? new THREE.Vector3().crossVectors(UP, n).normalize() : new THREE.Vector3(1, 0, 0).addScaledVector(n, -n.x).normalize(), along = new THREE.Vector3().crossVectors(n, across);
    this.centre.copy(p); this.age = 0; this.seed.value = Math.random(); this.crystals.length = 0;
    const put = (i: number, at: THREE.Vector3, up: THREE.Vector3, r: number, x: number, y: number) => {
      const high = 0.015 + 0.05 * (1 - r) ** 0.5;
      pos.setXYZ(i, at.x + up.x * high, at.y + up.y * high, at.z + up.z * high); nor.setXYZ(i, up.x, up.y, up.z); ice.setXYZ(i, x, y, r);
    };
    put(0, p, n, 0, 0, 0);
    const spots: { at: THREE.Vector3; up: THREE.Vector3; out: THREE.Vector3; r: number }[] = [], stride = radius / RINGS;
    for (let a = 0; a < ARMS; a++) {
      const t = (a / ARMS) * Math.PI * 2, cx = Math.cos(t), cy = Math.sin(t), at = p.clone(), up = n.clone(), out = across.clone().multiplyScalar(cx).addScaledVector(along, cy);
      let on = true;
      for (let k = 0; k < RINGS; k++) {
        const r = (k + 1) / RINGS;
        if (on) on = this.creep(at, up, out, stride);
        put(1 + a * RINGS + k, at, up, on ? r : 1, cx * r * radius, cy * r * radius);
        if (on && r > 0.15 && r < 0.85) spots.push({ at: at.clone(), up: up.clone(), out: out.clone(), r });
      }
    }
    pos.needsUpdate = nor.needsUpdate = ice.needsUpdate = true;
    // crystals in clumps, leaning away from the burst
    for (let i = 0; i < SPIKES && spots.length; i++) {
      const s = spots[Math.floor(Math.random() * spots.length)]!, lean = s.up.clone().addScaledVector(s.out, rnd(0.1, 0.9)).add(_v.set(rnd(-0.3, 0.3), rnd(-0.3, 0.3), rnd(-0.3, 0.3))).normalize(), long = rnd(0.12, 0.3) * (Math.random() < 0.2 ? 1.9 : 1);
      this.crystals.push({ at: s.at.clone().addScaledVector(s.up, -0.02), turn: new THREE.Quaternion().setFromUnitVectors(UP, lean), r: s.r, long, wide: long * rnd(0.16, 0.26) });
    }
    this.spikes.count = this.crystals.length; this.mesh.visible = this.spikes.visible = true;
    this.shape();
  }
  /** one step along a surface: over it, up what stands in the way, or false at an edge */
  private creep(at: THREE.Vector3, up: THREE.Vector3, out: THREE.Vector3, stride: number) {
    const ph = this.g.physics, from = at.clone().addScaledVector(up, LIFT), still = (h: RayHit | null) => h && (h.collider.parent()?.isFixed() ?? true) ? h : null;
    const wall = ph.ray(from, out, stride, Q_WORLD);
    if (wall && !still(wall)) return false; // a door: it will move
    const hit = wall ?? still(ph.ray(from.addScaledVector(out, stride), up.clone().negate(), LIFT + STEP, Q_WORLD));
    if (!hit) return false;
    if (wall) out.copy(up); // the way on is up the wall
    at.copy(hit.point); up.copy(hit.normal);
    out.addScaledVector(up, -out.dot(up));
    if (out.lengthSq() < 1e-4) return false;
    out.normalize();
    return true;
  }
  private shape() {
    const g = this.grow.value, melt = this.melt.value;
    for (const [i, c] of this.crystals.entries()) {
      const k = THREE.MathUtils.clamp((g * 1.15 - c.r) * 5, 0, 1) * (1 - melt);
      this.spikes.setMatrixAt(i, _m.compose(c.at, c.turn, _s.set(c.wide * k, c.long * k, c.wide * k)));
    }
    this.spikes.instanceMatrix.needsUpdate = true;
  }
  update(dt: number) {
    if (this.age === Infinity) return;
    this.age += dt;
    const { hold } = T.quench, grown = 1 - (1 - Math.min(1, this.age / 0.32)) ** 3, melt = THREE.MathUtils.clamp((this.age - hold) / MELT, 0, 1);
    if (grown !== this.grow.value || melt !== this.melt.value) { this.grow.value = grown; this.melt.value = melt; this.shape(); }
    if (melt >= 1) this.clear();
  }
  get cold() { return this.age < T.quench.hold; }
  clear() { this.age = Infinity; this.mesh.visible = this.spikes.visible = false; }
}

interface Canister { mesh: THREE.Object3D; pos: THREE.Vector3; vel: THREE.Vector3; age: number; live: boolean; trail: number }

export class Quench {
  private flying: Canister[] = [];
  private casing = new THREE.MeshStandardMaterial({ color: 0x485165, metalness: 0.65, roughness: 0.4 });
  private fuse = new THREE.MeshStandardMaterial({ color: 0xc48940, metalness: 0.7, roughness: 0.37 });
  private core = new THREE.MeshBasicMaterial({ color: COLD.clone().multiplyScalar(4), toneMapped: false });
  readonly sheets: IceSheet[];
  private next = 0;
  constructor(private g: Game) {
    const crystal = new THREE.ConeGeometry(1, 1, 5, 1).translate(0, 0.5, 0);
    this.sheets = Array.from({ length: SHEETS }, () => new IceSheet(g, crystal)); // built hidden, so their shaders are ready before the first shot
  }
  fire(from: THREE.Vector3, vel: THREE.Vector3) {
    let c = this.flying.find((x) => !x.live);
    if (!c) {
      const mesh = bottle(this.casing, this.core, this.fuse);
      mesh.scale.setScalar(2);
      mesh.add(halo(0xbfeeff, 0.28, 1.2, 0.48));
      mesh.userData.noShadow = true;
      c = { mesh, pos: new THREE.Vector3(), vel: new THREE.Vector3(), age: 0, live: false, trail: 0 };
      this.flying.push(c); this.g.scene.add(mesh);
    }
    c.pos.copy(from); c.vel.copy(vel); c.age = c.trail = 0; c.live = c.mesh.visible = true; c.mesh.position.copy(from);
    c.mesh.quaternion.setFromUnitVectors(UP, _d.copy(vel).normalize());
  }
  update(dt: number) {
    const g = this.g, K = T.quench;
    for (const c of this.flying) {
      if (!c.live) continue;
      c.age += dt; c.vel.y -= K.gravity * dt;
      const step = c.vel.length() * dt, hit = g.physics.ray(c.pos, _d.copy(c.vel).normalize(), step + 0.1, Q_SHOT_PLAYER, g.player.collider);
      const passing = this.passing(c.pos, _d, hit ? hit.dist : step);
      if (passing || hit || c.age > 5) {
        c.live = c.mesh.visible = false;
        if (passing) this.burst(passing, null, null);
        else if (hit) { const owner = g.physics.owners.get(hit.collider.handle); this.burst(hit.point.clone().addScaledVector(hit.normal, 0.25), hit, g.isEnemy(owner) ? owner as Enemy : null); }
        continue;
      }
      c.pos.addScaledVector(c.vel, dt); c.mesh.position.copy(c.pos);
      c.mesh.quaternion.setFromUnitVectors(UP, _d).multiply(_q.setFromAxisAngle(_v.set(1, 0, 0), c.age * 9));
      if (c.age < 0.07) continue; // no trail in your face: this close one puff is the size of the gun
      for (c.trail += dt; c.trail > 0.012; c.trail -= 0.012) {
        g.fx.glow.spawn(c.pos, _v.set(rnd(-0.3, 0.3), rnd(-0.2, 0.3), rnd(-0.3, 0.3)), COLD, rnd(0.08, 0.16), rnd(0.25, 0.45), 0, 0.5, -0.2, 0.8);
        if (Math.random() < 0.5) g.fx.smoke.spawn(c.pos, _v.set(rnd(-0.2, 0.2), rnd(-0.4, 0), rnd(-0.2, 0.2)), COLD, 0.12, rnd(0.5, 0.9), 0.4, 1.4, 0.7, 0.3);
      }
    }
    for (const s of this.sheets) {
      s.update(dt);
      if (!s.cold) continue;
      for (const e of g.enemies) if (this.treads(e, s.centre)) {
        if (e.holdsQuench) e.frostHold = K.cling; // too big for a sheet of ice to finish the job: it only keeps the cold in
        else this.chill(e, K.tread * dt);
      }
    }
  }
  /** where in this stretch of its flight it comes closest to a robot, if that is close enough to set it off */
  private passing(from: THREE.Vector3, dir: THREE.Vector3, step: number) {
    for (const e of this.g.enemies) {
      if (e.dead || e.suspended || (e.frozen > 0 && !e.holdsQuench)) continue;
      const { c, r } = e.nearestPart(from), along = c.clone().sub(from).dot(dir);
      if (along < 0 || along > step) continue; // still closing in: it may yet hit
      const at = from.clone().addScaledVector(dir, along);
      if (at.distanceTo(c) < r + T.quench.fuse) return at;
    }
    return null;
  }
  /** is some part of it down on the ice? */
  private treads(e: Enemy, at: THREE.Vector3) {
    if (e.dead || e.suspended || e.frozen > 0 || e.pos.distanceTo(at) > T.quench.radius + e.radius + 3) return false;
    const { c, r } = e.nearestPart(at);
    return Math.hypot(c.x - at.x, c.z - at.z) < T.quench.radius * 0.8 + r && Math.abs(c.y - r - at.y) < 0.6;
  }
  private chill(e: Enemy, amount: number) { e.applyFrost(amount); e.frostHold = T.quench.cling; }
  /** `on`: the surface it met, if any. `struck`: the robot it hit square on */
  private burst(p: THREE.Vector3, on: RayHit | null, struck: Enemy | null) {
    const g = this.g, K = T.quench;
    for (const e of g.enemies) {
      if (e.dead || e.suspended) continue;
      const { c, r } = e.nearestPart(p), d = Math.max(0, c.distanceTo(p) - r);
      if (e !== struck && (d > K.radius || !g.physics.los(p, c))) continue;
      e.quenchHit(K.frost * burstShare(e === struck || e.holdsQuench ? 0 : d));
      e.frostHold = K.cling;
      g.hud.hitmarker('hit');
    }
    // on a robot, or beside one, the ice falls to the floor below
    const ground = on && !struck ? on : g.physics.ray(p, _v.set(0, -1, 0), 5, Q_WORLD);
    if (ground && (ground.collider.parent()?.isFixed() ?? true)) { this.sheets[this.next]!.lay(ground.point, ground.normal, K.radius); this.next = (this.next + 1) % SHEETS; }
    // a puff and a flash, thin enough to see your next shot through
    for (let i = 0; i < 16; i++) g.fx.smoke.spawn(p, _v.set(rnd(-1, 1), rnd(-0.2, 1), rnd(-1, 1)).multiplyScalar(rnd(2, 5)), COLD, 0.3, rnd(0.35, 0.8), -0.2, 2.4, 1, 0.16);
    for (let i = 0; i < 40; i++) g.fx.glow.spawn(p, _v.set(rnd(-1, 1), rnd(-1, 1), rnd(-1, 1)).normalize().multiplyScalar(rnd(3, 9)), COLD, rnd(0.04, 0.11), rnd(0.4, 1), 3, 1.4);
    g.fx.flash(p, 0x7fe8ff, 55, 11, 0.3); g.fx.addTrauma(0.14);
    g.fx.shards(p, 10, g.fx.iceMat, 0.1, 6, 0.4);
    // The fuse vents in the air. The freezing front runs along the surface below it.
    const n = ground?.normal ?? UP, a = new THREE.Vector3(Math.abs(n.y) < 0.9 ? 0 : 1, Math.abs(n.y) < 0.9 ? 1 : 0, 0).cross(n).normalize();
    const b = new THREE.Vector3().crossVectors(n, a);
    const centre = ground ? ground.point.clone().addScaledVector(n, 0.09) : p;
    for (let i = 0; i < 40; i++) {
      const t = (i / 40) * Math.PI * 2;
      const jet = _v.copy(a).multiplyScalar(Math.cos(t)).addScaledVector(b, Math.sin(t)).multiplyScalar(rnd(8, 11));
      jet.addScaledVector(n, i % 5 ? 0.25 : 3.8);
      g.fx.smoke.spawn(centre, jet, COLD, 0.25, rnd(0.3, 0.55), 0, 2.6, 1.1, 0.16);
    }
    audio.play('quench_rupture', { pos: p });
    g.alertNear(p, 20);
  }
  clear() { for (const c of this.flying) c.live = c.mesh.visible = false; for (const s of this.sheets) s.clear(); }
}
