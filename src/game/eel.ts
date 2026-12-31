// THE EEL: a pipe-inspection snake robot. It comes out of the plumbing, circles you with its body trailing in curves, then
// rears up like a cobra with its cutter jaws open (the telegraph, and the weak point) and strikes. Out of reach, it spits
// three slow charges instead. Shoot a link past its neck and the tail comes off. Frozen, it locks rigid mid-pose, the ice
// racing along it from where it was hit, and one hard blow breaks it link by link like a string of icicles.
// The motion itself is in eel-body.ts. docs/level-2/robots.md has the brief.
import * as THREE from 'three';
import { audio } from '../audio';
import { localFrost } from '../render/materials/frost-front';
import { ROBOT_SKINS } from '../render/robot-skins';
import { EEL, eelGirth, eelLights, type EelRig } from '../render/robots-hydro';
import { latheZ } from '../render/models';
import { T } from '../tuning';
import { EelBody, GONE, NECK } from './eel-body';
import { Enemy, type DamageInfo, type HitPart } from './enemies';
import type { Game } from './game';
import { G_ENEMY_PART, Q_WORLD, RAPIER } from './physics';

type V = THREE.Vector3;
type Mode = 'emerge' | 'hunt' | 'rear' | 'strike' | 'recover' | 'spit' | 'limp';
const K = T.eel;
const rnd = (a: number, b: number) => a + Math.random() * (b - a);
const clamp = THREE.MathUtils.clamp, smooth = THREE.MathUtils.smoothstep;
const ease = (rate: number, dt: number) => 1 - Math.exp(-rate * dt);
const ICE = new THREE.Color(0x7fd8ff), AMBER = new THREE.Color(0xff8a2a), HOT = new THREE.Color(0xffd9a0), DARK = new THREE.Color(0x020202);
const _w = new THREE.Vector3();
const ORIGIN = new THREE.Vector3(), DOWN = new THREE.Vector3(0, -1, 0);
const _v = new THREE.Vector3(), _c = new THREE.Color(), _m = new THREE.Matrix4();
/** shortest tail that can be shot away: the neck and the link that carries it always stay */
export const FIRST_LOOSE = NECK + 1;

let lightGeo: THREE.BufferGeometry | null = null;

/** the lens's beam: light standing in wet air, brightest at the glass */
function beamMaterial() {
  return new THREE.ShaderMaterial({
    uniforms: { color: { value: new THREE.Color() }, strength: { value: 0 }, time: { value: 0 } },
    vertexShader: /* glsl */ `varying vec3 vN, vV; varying float vL;
      void main(){ vL = uv.y; vec4 mv = modelViewMatrix * vec4(position, 1.); vN = normalize(normalMatrix * normal); vV = normalize(-mv.xyz); gl_Position = projectionMatrix * mv; }`,
    fragmentShader: /* glsl */ `varying vec3 vN, vV; varying float vL; uniform vec3 color; uniform float strength, time;
      void main(){ float edge = pow(abs(dot(normalize(vN), normalize(vV))), 2.2), fall = pow(1. - clamp(vL, 0., 1.), 2.4) * smoothstep(0., .04, vL); // edge samples can read vL past 1
        float dust = .82 + .18 * sin(vL * 31. - time * 5.); gl_FragColor = vec4(color * edge * fall * dust * strength, 1.); }`,
    transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide,
  });
}

let shadeGeo: THREE.BufferGeometry | undefined;
const shadeMat = new THREE.MeshStandardMaterial({ colorWrite: false, depthWrite: false });

export class Eel extends Enemy {
  type = 'eel' as const;
  radius = 0.3; halfH = 0; centerY = 0.33;
  mode: Mode = 'hunt';
  readonly rig: EelRig;
  readonly motion = new EelBody();
  /** the way to a player it can't see or can't reach in a straight line (a room's own navigation) */
  chasePoint?: (from: V) => V | null;

  /** Worked by a scene, on its own body: it goes to `at` and looms there with its jaws open, runs at `at` flat out, or
   *  skids where it is. It attacks no one meanwhile. Null: its own mind. */
  cue: { act: 'loom' | 'charge' | 'skid'; at: V } | null = null;
  private lies = 0; private down = false; private arc = 0; private limpFor = 0;

  private t = 0;
  private course = 0; private swayed = 0; private side = Math.random() < 0.5 ? -1 : 1; private pace = 0;
  private target = new THREE.Vector3(); private dash = 0; private dashed = 0; private dashDir = new THREE.Vector3();
  private struck = 0; private bitten = false; private shots = 0; private rattled = 0;
  private out: { curve: THREE.CurvePath<V> | THREE.CatmullRomCurve3; length: number; s: number; mouth: number; then?: () => void } | null = null;
  private links: RAPIER.Collider[] = [];
  private hits: HitPart[] = Array.from({ length: EEL.links }, (_, i) => ({ c: new THREE.Vector3(), r: 0.29 * eelGirth(i) }));
  private segmentHp: number[] = new Array(EEL.links).fill(K.segmentHp);
  private flash: number[] = new Array(EEL.links).fill(0);
  private lamps: THREE.InstancedMesh;
  /** what the lamps see of it: one plain barrel per link, drawn only into their shadow maps */
  private shade: THREE.InstancedMesh;
  private beam: THREE.Mesh<THREE.ConeGeometry, THREE.ShaderMaterial>;
  private ember: THREE.Mesh<THREE.SphereGeometry, THREE.MeshBasicMaterial>;
  private frostFrom = { value: 0 }; private frostReach = { value: 0 };
  private pulse = 0; private slid = 0; private last = new THREE.Vector3(); private stump = 0;

  constructor(g: Game) {
    const skin = ROBOT_SKINS.eel.materials();
    super(g, K.hp, skin.paint, skin.frame);
    this.threat = 0.5; this.dropValue = 3.5;
    // its enamel and its markings carry it. The lattice only shimmers on hits
    this.armorMat.userData.uEAmt.value = 0.2; this.darkMat.userData.uEAmt.value = 0.12;
    for (const m of [this.armorMat, this.darkMat]) {
      localFrost(m, 'eel', 'uniform float uFrostFrom, uFrostReach;', 'smoothstep(0.0, 0.55, uFrostReach - abs(position.z - uFrostFrom))',
        { uFrostFrom: this.frostFrom, uFrostReach: this.frostReach });
    }
    this.rig = ROBOT_SKINS.eel.build(this.root, this.rm);
    lightGeo ??= eelLights();
    this.lamps = new THREE.InstancedMesh(lightGeo, new THREE.MeshBasicMaterial({ toneMapped: false }), EEL.links);
    this.lamps.name = 'eel-lamps'; this.lamps.frustumCulled = false;
    this.lamps.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.lamps.setColorAt(0, AMBER);
    const cone = new THREE.ConeGeometry(0.95, 4.2, 26, 1, true); // uv.y is 1 at its point
    cone.translate(0, -2.1, 0).rotateX(Math.PI / 2);
    const uv = cone.getAttribute('uv'); for (let i = 0; i < uv.count; i++) uv.setY(i, 1 - uv.getY(i));
    this.beam = new THREE.Mesh(cone, beamMaterial());
    this.ember = new THREE.Mesh(new THREE.SphereGeometry(0.11, 14, 10), new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }));
    this.rig.lens.add(this.beam, this.ember);
    this.root.traverse((o) => {
      const m = o as THREE.Mesh;
      if (!m.isMesh) return;
      m.castShadow = false; m.receiveShadow = m.userData.shadowSet = true; // the stand-in below casts for it
      if (m.material !== this.armorMat) m.userData.noShadow = true; // and of its wreckage, only the plates do
    });
    shadeGeo ??= latheZ([[0, -0.21], [0.2, -0.2], [0.235, 0], [0.2, 0.2], [0, 0.21]], 9);
    this.shade = new THREE.InstancedMesh(shadeGeo, shadeMat, EEL.links);
    this.shade.name = 'eel-shade'; this.shade.frustumCulled = false; this.shade.castShadow = true;
    this.shade.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.shade.userData.noDebris = true;
    this.root.add(this.lamps, this.shade);
    for (const o of [this.lamps, this.beam, this.ember]) o.userData.noShadow = o.userData.noDebris = true;
  }

  // ------------------------------------------------------------------ its body in the world
  spawn(p: V) {
    super.spawn(p);
    this.root.traverse((o) => { if ((o as THREE.Mesh).material === this.armorMat) o.castShadow = false; });
    // it steers by one ball at the head, which nothing else feels. Shots meet the links themselves
    this.collider.setSensor(true);
    this.collider.setCollisionGroups(0);
    this.g.physics.owners.delete(this.collider.handle);
    for (let i = 0; i < EEL.links; i++) {
      const c = this.g.physics.world.createCollider(RAPIER.ColliderDesc.ball(this.hits[i]!.r).setCollisionGroups(G_ENEMY_PART));
      this.g.physics.owners.set(c.handle, this);
      this.links.push(c);
    }
    this.coil();
  }
  /** lie in a loose spiral round where it stands */
  private coil() {
    const c = _v.copy(this.pos).setY(this.pos.y + EEL.ride), line: V[] = [];
    const nose = new THREE.Vector3(-Math.sin(this.yaw), 0, -Math.cos(this.yaw)), start = Math.atan2(nose.z, nose.x);
    for (let k = 0; k <= 60; k++) {
      const u = k / 60, a = start - Math.PI / 2 - (1 - u) * 5.6, r = 0.95 + 0.5 * (1 - u);
      line.push(new THREE.Vector3(c.x + Math.cos(a) * r, c.y, c.z + Math.sin(a) * r));
    }
    const shift = c.clone().sub(line[60]!);
    for (const p of line) p.add(shift);
    this.motion.trail.seed(line);
    this.course = this.yaw;
    this.last.copy(this.pos);
    this.solve(0, 0);
  }
  /** wait inside a pipe, then come out along `path` (points on the body's axis, from deep inside to the floor).
   *  `lip` is where the bore ends, and its nose waits `behind` metres short of that */
  lurk(path: V[], lip: V, behind: number) {
    const curve = new THREE.CatmullRomCurve3(path, false, 'centripetal');
    curve.arcLengthDivisions = 260;
    const length = curve.getLength();
    let mouth = 0, least = Infinity;
    for (let s = 0; s <= length; s += 0.05) { const d = curve.getPointAt(s / length).distanceToSquared(lip); if (d < least) { least = d; mouth = s; } }
    const start = Math.max(0, mouth - behind);
    this.stowed = true;
    this.out = { curve, length, s: start, mouth };
    this.mode = 'emerge';
    const line: V[] = [], back = curve.getTangentAt(0).multiplyScalar(-1);
    const tail = path[0]!.clone().addScaledVector(back, EEL.links * EEL.pitch + 1);
    line.push(tail);
    for (let s = 0; s <= start; s += 0.1) line.push(curve.getPointAt(s / length));
    line.push(curve.getPointAt(start / length));
    this.motion.trail.seed(line);
    this.motion.braced = (i) => this.out !== null && this.out.s - i * EEL.pitch < this.out.mouth - 0.25;
    this.place(curve.getPointAt(start / length));
    this.solve(0, 0);
  }
  /** `then` runs once its nose is on the floor and it has its own mind back */
  emerge(then?: () => void) {
    if (!this.out) return;
    this.out.then = then;
    this.stowed = false;
    this.alerted = true;
    this.cooldown = rnd(0.7, 1.2);
  }
  /** Worked by a scene, with no mind and no body: it lies along the line `motion.trail` was seeded with and follows `head`.
   *  Points are in its root's own space */
  puppet(dt: number, head: V) {
    const moved = this.last.distanceTo(head);
    this.last.copy(head);
    this.energy.uETime.value += dt;
    this.motion.advance(head);
    this.motion.solve(dt);
    this.motion.pose(this.rig, ORIGIN, 0, dt, moved);
    this.glow(dt);
  }
  /** The floor has gone from under it. It drops limp, and lies stunned for `lies` seconds: jaws open, no guard up. */
  drop(lies: number) {
    if (this.dead || this.out || this.mode === 'limp') return;
    const run = this.forward().multiplyScalar(this.frozen > 0 ? 0 : this.pace);
    this.go('limp'); this.releaseToken();
    this.cue = null; this.lies = lies; this.down = false;
    this.motion.loosen(run);
    audio.play('eel_flinch', { follow: this.mid, pitch: 0.8 });
  }
  get stunned() { return this.mode === 'limp'; }
  private fallen(dt: number) {
    const { motion: m, g } = this, iced = this.frozen > 0;
    if (iced && this.down) return;
    const floor = (p: V) => g.physics.ray(_w.copy(p).setY(p.y + 0.3), DOWN, 9, Q_WORLD)?.point.y ?? -Infinity;
    const hits = m.limp(dt, K.fallGravity, floor, iced);
    this.pos.copy(m.at[0]!); this.pos.y -= EEL.ride * 0.84;
    this.body.setNextKinematicTranslation({ x: this.pos.x, y: this.pos.y + this.centerY, z: this.pos.z });
    this.root.position.copy(this.pos);
    for (const [i, hard] of hits) {
      if (hard < 4 || i >= m.count) continue;
      const at = m.at[i]!;
      if (!this.down) {
        this.down = true; this.t = 0;
        audio.play('eel_crash', { pos: at }); g.fx.addTrauma(0.22 * Math.max(0.25, 1 - at.distanceTo(g.player.pos) / 30));
        // solid ice does not survive a three-metre drop
        if (iced) { this.damage({ amount: this.maxHp, point: at.clone(), dir: new THREE.Vector3(0, -1, 0), kind: 'blast' }); return; }
      } else if (i % 3 === 0) audio.play('eel_sever', { pos: at, volume: 0.35, pitch: 0.8 + 0.05 * i });
      g.fx.sparkBurst(at, { x: 0, y: 1, z: 0 }, 7, 0xffc070, 6);
    }
  }
  private come(to: V) { return Math.hypot(to.x - this.pos.x, to.z - this.pos.z); }
  /** its part in a scene */
  private perform(dt: number, { act, at }: NonNullable<Eel['cue']>) {
    const m = this.motion, far = this.come(at), there = act === 'skid' || far < (act === 'charge' ? 0.5 : 0.9);
    const up = act === 'loom' ? there : act === 'charge' && there;
    m.rear += ((up ? 0.94 + 0.06 * Math.sin(this.t * 2.6) : act === 'skid' ? 0.3 : 0) - m.rear) * ease(up ? 7 : 9, dt);
    m.reach += (0 - m.reach) * ease(9, dt);
    m.load += ((up ? 0.4 + 0.4 * Math.sin(this.t * 1.9) : 0) - m.load) * ease(6, dt);
    m.jaw += ((up ? 0.72 + 0.2 * Math.sin(this.t * 3.7) : act === 'charge' ? 0.6 : 0.9) - m.jaw) * ease(9, dt);
    m.cutter += ((up || act === 'charge' ? 0.9 : 0) - m.cutter) * ease(6, dt);
    if (there) {
      this.pace *= 1 - ease(act === 'skid' ? 3.4 : 9, dt);
      this.advance(dt, this.yaw, this.pace);
      if (up && Math.random() < dt * 14) this.spit(0.4);
      if (up && this.t > 2.5) { this.t = 0; audio.play('eel_rear', { follow: this.mid }); }
      return;
    }
    let turn = Math.atan2(this.pos.x - at.x, this.pos.z - at.z) - this.course;
    turn = Math.atan2(Math.sin(turn), Math.cos(turn));
    this.course += clamp(turn, -K.turn * dt, K.turn * dt);
    this.pace += ((act === 'charge' ? K.chargeSpeed : K.speed * 0.8) * (1 - 0.35 * Math.min(1, Math.abs(turn))) - this.pace) * ease(7, dt);
    this.yaw = this.course + K.sway * (act === 'charge' ? 0.55 : 0.4) * Math.min(1, far / 2) * Math.sin((this.swayed / K.wave) * Math.PI * 2);
    const went = this.advance(dt, this.yaw, this.pace);
    this.swayed += Math.max(went, this.pace * dt * 0.3);
    this.noise(went);
    if (act === 'loom') this.t = Math.max(this.t, 2.3); // it screams as it comes up
  }
  get inPipe() { return this.out !== null; }
  private place(axis: V) {
    this.pos.copy(axis); this.pos.y -= EEL.ride;
    this.last.copy(this.pos);
    const at = { x: axis.x, y: this.pos.y + this.centerY, z: axis.z };
    this.body.setTranslation(at, true); this.body.setNextKinematicTranslation(at);
  }
  onWarp() {
    this.out = null; this.cue = null; this.stowed = false; this.mode = 'hunt'; this.t = 0; this.releaseToken();
    Object.assign(this.motion, { rear: 0, reach: 0, jaw: 0, load: 0, cutter: 0 });
    this.coil();
  }
  destroy() {
    super.destroy();
    for (const c of this.links) { this.g.physics.owners.delete(c.handle); this.g.physics.world.removeCollider(c, false); }
    this.links = [];
  }

  get chest() { return this.motion.at[0]!.clone(); }
  get parts() { return this.hits; }
  sightPoints() { const a = this.motion.at; return [a[0]!, a[3]!, a[Math.min(6, this.motion.count - 1)]!, a[this.motion.count - 1]!].map((p) => p.clone()); }
  /** the length of it still attached */
  get length() { return this.motion.count; }

  // ------------------------------------------------------------------ hits
  private linkAt(p: V) {
    let best = 0, least = Infinity;
    for (let i = 0; i < this.motion.count; i++) { const d = this.motion.at[i]!.distanceToSquared(p); if (d < least) { best = i; least = d; } }
    return best;
  }
  damage(d: DamageInfo) {
    if (this.dead) return;
    this.frostFrom.value = this.linkAt(d.point) * EEL.pitch;
    super.damage(d);
  }
  modifyDamage(d: DamageInfo) {
    const i = this.linkAt(d.point);
    this.flash[i] = 1;
    let amount = d.amount;
    if (i === 0 && this.motion.jaw > 0.45) amount *= K.mawWeak;
    if (this.mode === 'rear' || this.mode === 'spit') {
      this.rattled += amount;
      if (this.rattled >= K.breakStagger) this.flinch();
    }
    if (i >= FIRST_LOOSE) {
      this.segmentHp[i]! -= d.amount;
      if (this.segmentHp[i]! <= 0 && this.hp - amount > 0) this.sever(i, d);
    }
    return amount;
  }
  /** the strike is knocked out of it */
  private flinch() {
    this.go('recover'); this.t = K.recover * 0.35;
    this.motion.whip();
    this.g.fx.sparkBurst(this.chest, this.forward(), 26, 0xffc070, 8);
    audio.play('eel_flinch', { follow: this.mid });
  }
  /** everything from link i back comes off */
  private sever(i: number, d: DamageInfo) {
    const g = this.g, from = this.motion.count, at = this.motion.at[i]!.clone();
    g.fx.breakApart(this.root, at.clone().addScaledVector(d.dir, -0.5), 5.5, undefined, (b) => b.userData.link >= i);
    for (let k = i; k < from; k++) {
      const c = this.links[k]!;
      g.physics.owners.delete(c.handle); c.setCollisionGroups(0);
    }
    this.motion.count = i;
    this.hits = this.hits.slice(0, i);
    this.motion.whip();
    this.stump = 2.6;
    g.fx.sparkBurst(at, { x: 0, y: 0.7, z: 0 }, 46, 0xffc878, 11);
    g.fx.flash(at, 0xffb060, 60, 8, 0.2);
    g.fx.addTrauma(0.12);
    audio.play('eel_sever', { pos: at });
  }
  onFreeze() {
    this.frostReach.value = Math.max(this.frostReach.value, 0.6);
    this.releaseToken();
  }
  /** the ice runs along it and the cold comes off each link as it passes, so the front is what you see */
  protected freezeCloud() {
    const from = Math.round(this.frostFrom.value / EEL.pitch), g = this.g;
    for (let i = 0; i < this.motion.count; i++) g.after((Math.abs(i * EEL.pitch - this.frostFrom.value) + 0.2) / K.frostFront, () => {
      if (this.dead) return;
      const at = this.motion.at[i]!;
      for (let k = 0; k < 6; k++) g.fx.smoke.spawn(at, new THREE.Vector3(rnd(-1, 1), rnd(-0.3, 0.9), rnd(-1, 1)), new THREE.Color(0.6, 0.76, 0.84), rnd(0.12, 0.28), rnd(0.5, 1.1), 0.5, 2.4, 0.5, 0.16);
      for (let k = 0; k < 4; k++) g.fx.glow.spawn(at, new THREE.Vector3(rnd(-1.4, 1.4), rnd(0, 1.8), rnd(-1.4, 1.4)), ICE, rnd(0.02, 0.05), rnd(0.4, 0.9), 2, 1.5);
      if (i % 2 === 0) audio.play('ice_link', { pos: at, volume: 0.35, pitch: 0.7 + 0.04 * Math.abs(i - from) });
    });
  }
  applyFrost(amount: number) {
    // coolant reaches the nearest part of it first
    if (this.frost < 1 && this.frozen <= 0) this.frostFrom.value = this.linkAt(this.g.player.pos) * EEL.pitch;
    super.applyFrost(amount);
  }
  /** link by link, outward from the blow */
  shatter(d: DamageInfo, cryo: boolean) {
    const g = this.g, hit = this.linkAt(d.point), count = this.motion.count;
    const order = Array.from({ length: count }, (_, i) => i).sort((a, b) => Math.abs(a - hit) - Math.abs(b - hit));
    const root = this.root, links = this.rig.links;
    this.lamps.visible = this.shade.visible = this.beam.visible = this.ember.visible = false;
    order.forEach((i, n) => {
      const gone = () => {
        const at = this.motion.at[i]!, away = at.clone().addScaledVector(d.dir, cryo ? -0.5 : -0.35).setY(at.y - 0.3);
        g.fx.breakApart(root, away, cryo ? 6.5 : 7.5, cryo ? g.fx.iceMat : undefined, (b) => b.userData.link === i);
        links[i]!.scale.setScalar(GONE);
        if (cryo) {
          g.fx.shards(at, i === 0 ? 16 : 9, g.fx.iceMat, 0.12, 8, 0.45);
          for (let k = 0; k < 9; k++) g.fx.smoke.spawn(at, new THREE.Vector3(rnd(-1.6, 1.6), rnd(0, 1.5), rnd(-1.6, 1.6)), new THREE.Color(0.75, 0.88, 0.95), rnd(0.18, 0.4), rnd(0.5, 1.1), 0.3, 2.2, 0.5, 0.16);
          for (let k = 0; k < 7; k++) g.fx.glow.spawn(at, new THREE.Vector3(rnd(-3, 3), rnd(0, 4), rnd(-3, 3)), ICE, rnd(0.05, 0.12), rnd(0.4, 0.9), 3, 1);
          if (n % 2 === 0) audio.play('ice_link', { pos: at, pitch: 0.86 + n * 0.055, volume: 0.9 });
          if (n % 3 === 0) g.fx.flash(at, 0xbfeaff, 46, 7, 0.16);
        } else {
          g.fx.sparkBurst(at, { x: 0, y: 0.8, z: 0 }, 12, 0xffc070, 9);
          for (let k = 0; k < 4; k++) g.fx.glow.spawn(at, new THREE.Vector3(rnd(-3, 3), rnd(0, 4), rnd(-3, 3)), AMBER, rnd(0.25, 0.55), rnd(0.12, 0.3), 1, 3);
          for (let k = 0; k < 3; k++) g.fx.smoke.spawn(at, new THREE.Vector3(rnd(-1, 1), rnd(0.4, 2), rnd(-1, 1)), new THREE.Color(0.14, 0.14, 0.14), rnd(0.4, 0.8), rnd(1.2, 2.4), -0.4, 1.4, 1, 0.45);
          if (n % 3 === 0) { audio.play('eel_sever', { pos: at, pitch: 0.9 + n * 0.05, volume: 0.6 }); g.fx.flash(at, 0xff9a40, 70, 8, 0.16); }
        }
        if (n === count - 1) root.removeFromParent();
      };
      if (n === 0) gone(); else g.after(n * (cryo ? K.shatterGap : K.wreckGap), gone);
    });
    return true;
  }

  // ------------------------------------------------------------------ each frame
  move(delta: V) {
    // iced through, it is one rigid piece on the floor, or wedged in its pipe
    if (this.frozen > 0) return { moved: new THREE.Vector3(), grounded: true };
    return super.move(delta);
  }
  update(dt: number, ceasefire = false) {
    const iced = this.frozen > 0;
    super.update(dt, ceasefire);
    if (this.dead) return;
    const moved = _v.copy(this.pos).sub(this.last).length();
    this.last.copy(this.pos);
    // frost creeps out from where it was hit, and floods the whole body once it locks
    const reach = this.frozen > 0 ? 99 : this.frost > 1 ? 0.5 + this.frost / 60 : 0;
    this.frostReach.value += clamp(reach - this.frostReach.value, -6 * dt, (this.frozen > 0 ? K.frostFront : 5) * dt);
    if (this.frostReach.value > EEL.links * EEL.pitch + 1) this.frostReach.value = EEL.links * EEL.pitch + 1;
    if (iced && this.frozen <= 0) this.thaw();
    this.limpFor = dt;
    this.solve(this.frozen > 0 ? 0 : dt, this.frozen > 0 || this.mode === 'limp' ? 0 : moved);
    if (this.dead) return;
    this.glow(dt);
  }
  private thaw() {
    this.motion.whip();
    this.g.fx.shards(this.motion.at[NECK]!, 14, this.g.fx.iceMat, 0.08, 4, 1.4);
    if (this.mode !== 'emerge' && this.mode !== 'limp') { this.go('recover'); this.t = K.recover * 0.5; }
  }
  standDown() {
    super.standDown();
    if (this.mode === 'rear' || this.mode === 'strike' || this.mode === 'spit') this.go('recover');
  }
  private solve(dt: number, moved: number) {
    const m = this.motion;
    if (this.mode === 'limp') { this.fallen(this.limpFor); if (this.dead) return; }
    else if (this.frozen <= 0) {
      if (this.mode === 'emerge' && this.out) m.advance(this.out.curve.getPointAt(Math.min(1, this.out.s / this.out.length)));
      else m.advance(_v.copy(this.pos).setY(this.pos.y + EEL.ride));
      m.solve(dt);
    }
    m.pose(this.rig, this.pos, this.yaw, dt, moved);
    for (let i = 0; i < m.count; i++) {
      this.hits[i]!.c.copy(m.at[i]!);
      this.links[i]?.setTranslation(m.at[i]!);
    }
  }

  private go(mode: Mode) { this.mode = mode; this.t = 0; this.rattled = 0; if (mode === 'recover') this.releaseToken(); }

  idle(dt: number) { this.motion.jaw = 0.12 * this.readiness * (0.5 + 0.5 * Math.sin(this.g.time.now * 9)); void dt; }

  think(dt: number) {
    this.t += dt; this.cooldown -= dt;
    this.stagger = Math.max(0, this.stagger - dt);
    const m = this.motion, pl = this.g.player, chest = _v.copy(pl.pos).setY(pl.pos.y + 1.15).clone();
    const calm = ease(5, dt);
    this.watch(dt);
    const set = this.mode === 'rear' && this.t > K.commitAt;
    if (set && this.t - dt <= K.commitAt) this.commit(chest);
    if (this.mode !== 'strike') m.aim.lerp(set ? this.target : chest, ease(set ? 24 : 14, dt));
    if (this.mode === 'emerge') { this.slideOut(dt); return; }
    if (this.mode === 'limp') { this.lie(dt); return; }
    const dist = Math.hypot(chest.x - this.pos.x, chest.z - this.pos.z), level = Math.abs(pl.pos.y - this.pos.y) < 1.5;
    switch (this.mode) {
      case 'hunt': {
        if (this.cue) { this.perform(dt, this.cue); break; }
        m.rear += (0 - m.rear) * calm; m.reach += (0 - m.reach) * ease(9, dt); m.load += (0 - m.load) * calm;
        m.jaw += ((this.alerted ? 0.1 + 0.05 * Math.sin(this.t * 7) : 0) - m.jaw) * ease(8, dt);
        m.cutter += (0 - m.cutter) * calm;
        if (!this.alerted) { this.pace *= 1 - calm; this.move(_v.set(0, -8 * dt, 0).clone()); break; }
        const sees = dist < K.spitMax && this.canSee();
        this.slither(dt, chest, dist, sees && level);
        if (this.cooldown > 0 || !sees || this.stagger > 0) break;
        // it rears only at someone it can still reach by the time it lets go. One who is outrunning it gets spat at
        const later = this.foresee(chest, K.rearTime + K.strikeTime * 0.6, _w), gone = Math.hypot(later.x - this.pos.x, later.z - this.pos.z) > K.strikeReach + 2.6;
        if (level && !gone && dist > K.strikeMin && dist < K.strikeMax && this.wantToken()) this.windUp('rear');
        else if (dist > (gone ? K.strikeMin : K.spitMin) && dist < K.spitMax && (!level || this.t > (gone ? 1.8 : 3.2)) && this.wantToken()) this.windUp('spit');
        break;
      }
      case 'rear': {
        this.brake(dt);
        m.rear += (1 - m.rear) * ease(11, dt);
        m.load = smooth(this.t, 0.18, K.rearTime);
        m.jaw += (smooth(this.t, 0.12, 0.42) - m.jaw) * ease(20, dt);
        m.cutter = smooth(this.t, 0.2, 0.6);
        if (this.t > 0.25 && Math.random() < dt * 40) this.spit(0.5);
        if (this.t >= K.rearTime) this.strike();
        break;
      }
      case 'strike': this.lunge(dt); break;
      case 'recover': {
        this.brake(dt);
        const k = this.t / (this.dash < 0 ? K.stunned : K.recover);
        m.reach += (0 - m.reach) * ease(5.5, dt); m.rear += ((k < 0.62 ? 0.5 : 0) - m.rear) * ease(6, dt); m.load += (0 - m.load) * ease(12, dt);
        // jaws hang open: this is the moment to put a shot down its throat
        m.jaw += ((k < 0.62 ? 0.85 + 0.12 * Math.sin(this.t * 21) : 0.1) - m.jaw) * ease(12, dt);
        m.cutter += (0 - m.cutter) * ease(2.2, dt);
        if (this.dash < 0 && Math.random() < dt * 14) this.spit(1);
        if (k >= 1) { this.dash = 0; this.cooldown = rnd(K.cooldown[0]!, K.cooldown[1]!); this.course = this.yaw; this.go('hunt'); }
        break;
      }
      case 'spit': {
        this.brake(dt);
        m.rear += (0.86 - m.rear) * ease(9, dt);
        m.jaw += (smooth(this.t, 0.1, 0.4) * 0.92 - m.jaw) * ease(18, dt);
        m.load = smooth(this.t, 0.15, K.spitTime) * 0.7;
        const due = K.spitTime + this.shots * K.spitGap;
        if (this.shots < K.spitShots && this.t >= due) {
          const from = this.rig.lens.getWorldPosition(new THREE.Vector3());
          this.fireOrb(from, K.spitSpeed, K.spitDamage, 0xffa640, 0.2);
          this.g.fx.flash(from, 0xffa640, 34, 7, 0.1);
          this.g.fx.sparkBurst(from, _v.copy(m.aim).sub(from).normalize().clone(), 10, 0xffd090, 8);
          audio.play('eel_spit', { pos: from, pitch: 1 + this.shots * 0.07 });
          m.load = 0; this.shots++;
        }
        if (this.t > due + 0.35 && this.shots >= K.spitShots) { this.cooldown = rnd(K.cooldown[0]!, K.cooldown[1]!) + 0.5; this.releaseToken(); this.course = this.yaw; this.go('hunt'); }
        break;
      }
    }
    if (this.stump > 0) { this.stump -= dt; if (Math.random() < dt * 22) this.g.fx.sparkBurst(m.at[m.count - 1]!, { x: 0, y: 0.6, z: 0 }, 5, 0x9fd8ff, 5); }
  }

  private lie(dt: number) {
    const m = this.motion, left = this.lies - this.t;
    if (!this.down) this.t = 0;
    for (const k of ['rear', 'reach', 'load'] as const) m[k] *= 1 - ease(12, dt);
    // Out cold, jaws hanging; then a twitch or two, and the cutter coughs before it is back.
    m.jaw += ((left > 0.5 ? 0.9 + 0.08 * Math.sin(this.t * 17) * Math.max(0, Math.sin(this.t * 2.3)) : 0.3) - m.jaw) * ease(10, dt);
    m.cutter += ((left < 0.8 ? 0.4 : 0) - m.cutter) * ease(3, dt);
    if (this.down && Math.random() < dt * 11) this.g.fx.sparkBurst(m.at[Math.floor(Math.random() * m.count)]!, { x: 0, y: 1, z: 0 }, 5, 0x9fd8ff, 5);
    // Shorting out, it lights the floor round it: you can find it from the edge above, down among the ice.
    if (this.down && (this.arc -= dt) <= 0) {
      this.arc = rnd(0.16, 0.6);
      const at = m.at[Math.floor(Math.random() * m.count)]!.clone().setY(this.pos.y + 0.7);
      this.g.fx.flash(at, 0xffb060, 46, 7, 0.22); this.g.fx.sparkBurst(at, { x: 0, y: 1, z: 0 }, 16, 0xffd090, 7);
      if (Math.random() < 0.5) audio.play('arc_crackle', { pos: at, volume: 0.7 });
    }
    if (left > 0) return;
    m.gather((p) => this.g.physics.ray(_w.copy(p).setY(p.y + 0.4), DOWN, 3, Q_WORLD)?.point.y ?? p.y - EEL.ride);
    this.place(_v.copy(m.at[0]!).setY((this.g.physics.ray(_w.copy(m.at[0]!).setY(m.at[0]!.y + 0.4), DOWN, 3, Q_WORLD)?.point.y ?? this.pos.y) + EEL.ride));
    _v.copy(m.at[0]!).sub(m.at[1]!);
    this.yaw = this.course = Math.atan2(-_v.x, -_v.z);
    m.whip(); this.pace = 0; this.dash = 0;
    audio.play('eel_flinch', { follow: this.mid, pitch: 1.2 });
    this.go('recover'); this.t = K.recover * 0.45;
  }

  private windUp(mode: 'rear' | 'spit') {
    this.go(mode); this.shots = 0;
    audio.play(mode === 'rear' ? 'eel_rear' : 'eel_charge', { follow: this.mid });
  }
  private brake(dt: number) {
    this.pace *= 1 - ease(9, dt);
    this.advance(dt, this.yaw, this.pace);
  }
  /** one step along `yaw`, falling with the floor. Returns how far it really went */
  private advance(dt: number, yaw: number, speed: number) {
    const from = this.pos.y, r = this.move(new THREE.Vector3(-Math.sin(yaw) * speed * dt, -Math.min(9 * dt, 0.2), -Math.cos(yaw) * speed * dt));
    // the controller now and then lets so small a ball through the floor for a step, and the nose dips out of sight
    if (r.moved.y < -0.02) {
      const top = _v.copy(this.pos).setY(from + 0.3), under = this.g.physics.ray(top, DOWN, 0.3 - r.moved.y, Q_WORLD);
      const floor = under ? under.point.y : -Infinity;
      if (this.pos.y < floor) {
        this.pos.y = floor + 0.01;
        this.body.setNextKinematicTranslation({ x: this.pos.x, y: this.pos.y + this.centerY, z: this.pos.z });
      }
    }
    return Math.hypot(r.moved.x, r.moved.z);
  }

  /** Circle the player at a few metres, or follow the room's way to them. The heading swings from side to side as it goes,
   *  and the body behind draws the same S on the floor. */
  private slither(dt: number, target: V, dist: number, direct: boolean) {
    const to = new THREE.Vector3(target.x - this.pos.x, 0, target.z - this.pos.z);
    let speed: number = K.speed;
    if (direct && dist < 11) {
      // ring round them, spiralling in or out to the range it likes
      const n = to.clone().normalize(), { vel } = this.g.player, across = vel.z * n.x - vel.x * n.z;
      // run round it and it turns to run alongside you: passing the other way, its lunge would only fall short
      this.met -= dt;
      if (this.met <= 0 && Math.abs(across) > 5 && Math.sign(across) !== this.side) { this.side = -this.side; this.met = 1.4; }
      const off = clamp((dist - K.orbit) / 2.4, -1, 1);
      to.set(-n.z * this.side, 0, n.x * this.side).multiplyScalar(1 - Math.abs(off) * 0.72).addScaledVector(n, off);
      speed = THREE.MathUtils.lerp(K.orbitSpeed, K.speed, Math.max(0, off));
    } else {
      const way = this.chasePoint?.(this.pos);
      if (way) to.set(way.x - this.pos.x, 0, way.z - this.pos.z);
    }
    for (const e of this.g.enemies) if (e !== (this as Enemy) && e.type === 'eel' && !e.dead) {
      const d = e.pos.distanceTo(this.pos);
      if (d < 2.6 && d > 0.01) to.addScaledVector(_v.copy(this.pos).sub(e.pos).setY(0).normalize(), (2.6 - d) * 0.9);
    }
    const free = this.steerRound(to, speed, dt);
    let turn = Math.atan2(-free.x, -free.z) - this.course;
    turn = Math.atan2(Math.sin(turn), Math.cos(turn));
    this.course += clamp(turn, -K.turn * dt, K.turn * dt);
    // hard turns straighten the sway out, so the joints never fold past what they can take
    const sway = K.sway * (1 - 0.6 * Math.min(1, Math.abs(turn)));
    this.pace += (speed * (this.stagger > 0 ? 0.35 : 1) * (1 - 0.35 * Math.min(1, Math.abs(turn))) - this.pace) * ease(7, dt);
    this.yaw = this.course + sway * Math.sin((this.swayed / K.wave) * Math.PI * 2);
    const went = this.advance(dt, this.yaw, this.pace);
    this.swayed += Math.max(went, this.pace * dt * 0.3);
    if (direct && went < this.pace * dt * 0.25) { this.slid += dt; if (this.slid > 0.3) { this.side = -this.side; this.slid = 0; } } else this.slid = 0;
    this.noise(went);
  }
  private heard = 0;
  private noise(went: number) {
    this.heard += went;
    if (this.heard < 2.4) return;
    this.heard = 0;
    audio.play('eel_slither', { pos: this.motion.at[4]!, volume: 0.7 });
  }

  /** how fast the way you run is turning, rad/s: what a steady circle-strafe gives away */
  private met = 0; private bend = 0; private heading = 0;
  private watch(dt: number) {
    const v = this.g.player.vel, h = Math.atan2(v.x, v.z);
    let turned = Math.atan2(Math.sin(h - this.heading), Math.cos(h - this.heading)) / dt;
    this.heading = h;
    if (Math.hypot(v.x, v.z) < 2 || Math.abs(turned) > 7) { this.bend = 0; return; } // stopped, or doubled back: nothing to go on
    this.bend += (turned - this.bend) * ease(9, dt);
  }
  /** It picks its spot, and won't change it. The first strike goes nearly where you are. After that it has learned, and
   *  swings its head ahead of you, along the curve you are running: change direction. */
  private commit(chest: V) {
    this.foresee(chest, K.lead[this.struck++ ? 1 : 0]!, this.target);
  }
  /** where you will be in `s` seconds if you carry on as you are */
  private foresee(chest: V, s: number, out: V) {
    const { x, z } = this.g.player.vel, w = this.bend, straight = Math.abs(w) < 0.05;
    const on = straight ? s : Math.sin(w * s) / w, over = straight ? 0 : (1 - Math.cos(w * s)) / w;
    return out.set(chest.x + x * on + z * over, chest.y, chest.z + z * on - x * over);
  }
  private strike() {
    const flat = new THREE.Vector3(this.target.x - this.pos.x, 0, this.target.z - this.pos.z);
    this.go('strike'); this.bitten = false; this.dashed = 0;
    this.dash = clamp(flat.length() + 0.9, 1.4, K.strikeReach);
    this.dashDir.copy(flat.lengthSq() > 0.01 ? flat.normalize() : this.forward());
    // aim past them, so a dodge leaves it overreached
    this.motion.aim.copy(this.target).addScaledVector(this.dashDir, 2.2);
    this.motion.load = 0;
    audio.play('eel_strike', { follow: this.mid });
    this.g.fx.addTrauma(0.05);
  }
  private lunge(dt: number) {
    const m = this.motion, k = Math.min(1, this.t / K.strikeTime);
    m.reach += (1 - m.reach) * ease(34, dt); m.rear += (0.25 - m.rear) * ease(12, dt);
    m.jaw = k < 0.7 ? 1 : 1 - smooth(k, 0.7, 0.95) * 0.9; // snaps shut on you, or on air
    m.cutter = 1;
    const want = this.dash * (1 - (1 - k) ** 2.2) - this.dashed, yaw = Math.atan2(-this.dashDir.x, -this.dashDir.z);
    this.yaw = yaw; this.course = yaw;
    const from = m.at[0]!.clone(), went = this.advance(dt, yaw, want / Math.max(dt, 1e-4));
    this.dashed += want;
    const pl = this.g.player;
    if (!this.bitten && this.t > 0.04) {
      // the jaws sweep a line this frame: test you against all of it
      const lo = pl.pos.y + 0.35, hi = pl.pos.y + 1.6, body = new THREE.Vector3(pl.pos.x, clamp(from.y, lo, hi), pl.pos.z);
      const tip = from.clone().addScaledVector(this.dashDir, want + 0.35);
      const line = new THREE.Line3(from, tip), near = line.closestPointToPoint(body, true, new THREE.Vector3());
      if (near.distanceTo(body) < K.strikeRadius && this.g.physics.los(near, body)) {
        this.bitten = true;
        pl.damage(K.strikeDamage, from);
        pl.impulse(this.dashDir.clone().multiplyScalar(K.knock).setY(3.2));
        this.g.fx.sparkBurst(near, this.dashDir.clone().negate(), 24, 0xffd090, 8);
        audio.play('eel_bite', { pos: near });
        this.t = Math.max(this.t, K.strikeTime * 0.72);
      }
    }
    if (Math.random() < dt * 60) this.g.fx.smoke.spawn(this.pos, new THREE.Vector3(rnd(-0.6, 0.6), rnd(0.2, 0.7), rnd(-0.6, 0.6)), new THREE.Color(0.42, 0.44, 0.43), 0.25, 0.7, 0, 2, 0.9, 0.2);
    if (want > 0.03 && went < want * 0.3 && k < 0.8 && this.t > 0.05 && !this.bitten) {
      // teeth first into something solid
      this.dash = -1; this.motion.whip();
      this.g.fx.sparkBurst(m.at[0]!, this.dashDir.clone().negate(), 44, 0xffc070, 11);
      this.g.fx.flash(m.at[0]!, 0xffb060, 60, 8, 0.15); this.g.fx.addTrauma(0.18);
      audio.play('bulwark_slam', { pos: m.at[0]!, pitch: 1.35, volume: 0.7 });
      this.go('recover');
      return;
    }
    if (k >= 1) { this.motion.whip(); this.go('recover'); this.pace = 2; }
  }
  /** sparks off the spinning cutter */
  private spit(k: number) {
    const at = this.rig.lens.getWorldPosition(new THREE.Vector3());
    this.g.fx.sparkBurst(at, { x: rnd(-1, 1), y: rnd(-0.2, 1), z: rnd(-1, 1) }, Math.round(4 + 6 * k), 0xffb860, 4 + 3 * k);
  }

  private slideOut(dt: number) {
    const out = this.out!, m = this.motion;
    // it noses out, takes a look, then pours through
    const nose = out.s - out.mouth, look = smooth(nose, -0.2, 0.7) * (1 - smooth(nose, 1.1, 2.2));
    out.s = Math.min(out.length, out.s + K.emergeSpeed * (1 - 0.45 * look) * dt);
    m.jaw += (look * 0.95 - m.jaw) * ease(12, dt);
    m.cutter = look;
    const p = out.curve.getPointAt(out.s / out.length), tan = out.curve.getTangentAt(out.s / out.length);
    this.pos.copy(p); this.pos.y -= EEL.ride;
    this.body.setNextKinematicTranslation({ x: p.x, y: this.pos.y + this.centerY, z: p.z });
    this.yaw = this.course = Math.atan2(-tan.x, -tan.z);
    this.pace = K.emergeSpeed;
    this.noise(K.emergeSpeed * dt);
    if (out.s < out.length) return;
    const then = out.then;
    this.out = null; this.go('hunt'); then?.();
  }

  // ------------------------------------------------------------------ light
  /** Its strips carry its mood along its length: slow blue while it has no idea, amber running nose-ward as it hunts, and a
   *  rush of white from the tail into the jaws as it loads a strike. */
  private glow(dt: number) {
    const m = this.motion, dead = this.frozen > 0, now = this.g.time.now;
    const charge = this.cue && this.mode === 'hunt' ? 0.35 : this.mode === 'rear' ? smooth(this.t, 0, K.rearTime) : this.mode === 'spit' ? smooth(this.t, 0, K.spitTime) * 0.8 : 0;
    this.pulse += dt * (this.alerted ? 5 + 16 * charge : 2.2);
    for (let i = 0; i < EEL.links; i++) {
      this.flash[i] = Math.max(0, this.flash[i]! - dt * 7);
      const s = i > 0 && i < m.count - 0 && i < EEL.links - 1 ? eelGirth(i) : 0, link = this.rig.links[i]!;
      _m.compose(link.position, link.quaternion, _v.set(s, s, s ? 1 : 0));
      this.lamps.setMatrixAt(i, _m);
      this.shade.setMatrixAt(i, _m.compose(link.position, link.quaternion, _v.setScalar(i < m.count ? eelGirth(i) : GONE)));
      const wave = 0.5 + 0.5 * Math.cos(this.pulse + i * (0.85 - 0.25 * charge));
      if (dead) _c.copy(ICE).multiplyScalar(0.1 + 0.08 * Math.sin(now * 2 + i));
      else _c.copy(this.eyeMat.emissive).lerp(HOT, charge * wave).multiplyScalar(0.5 + 2.2 * wave ** 3 + 5 * charge * wave ** 2);
      if (this.mode === 'limp' && !dead) _c.multiplyScalar(Math.random() < 0.12 ? 1.6 : 0.16); // its strips stutter
      if (this.stowed) _c.multiplyScalar(0.2 + 0.8 * this.readiness);
      this.lamps.setColorAt(i, _c.lerp(HOT, this.flash[i]!).multiplyScalar(1 + 5 * this.flash[i]!));
    }
    this.lamps.instanceMatrix.needsUpdate = this.shade.instanceMatrix.needsUpdate = true;
    this.lamps.instanceColor!.needsUpdate = true;
    const b = this.beam.material.uniforms, open = smooth(m.jaw, 0.05, 0.6);
    b.time!.value = now;
    (b.color!.value as THREE.Color).copy(dead ? DARK : this.eyeMat.emissive);
    b.strength!.value = dead ? 0 : (0.05 + 0.55 * open) * (1 - 0.6 * charge);
    this.beam.scale.set(0.35 + 0.65 * open, 0.35 + 0.65 * open, 1);
    this.eyeMat.emissiveIntensity = dead ? 0.25 : 4 + 9 * charge + 3 * open;
    const e = dead ? 0 : charge ** 2;
    this.ember.material.color.copy(HOT).multiplyScalar(e * 5);
    this.ember.scale.setScalar(0.4 + e * (1.5 + 0.25 * Math.sin(now * 60)));
  }
}
