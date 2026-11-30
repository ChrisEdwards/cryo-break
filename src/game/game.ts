import * as THREE from 'three';
import { buildSpark, buildDoorLeaf, buildCanister, buildLampHousing } from '../render/props';
import { buildScreen, type Screen } from '../render/screens';
import { flickerLevel, buildBeam, buildMotes } from '../render/lighting';
import { PodWindow } from '../render/podwindow';
import { ViewLight } from '../render/viewlight';
import { T, type Difficulty } from '../tuning';
import { Physics, RAPIER, Q_WORLD, G_ENEMY_BLOCK } from './physics';
import { FX } from './fx';
import { Player, Input } from './player';
import { Weapons, type WeaponId } from './weapons';
import { Projectiles } from './projectiles';
import { doorFunnel } from './assist';
import { KEYS, keyLabel } from './keys';
import { healthPickup, ammoPickup, cardPickup, halo } from './pickups';
import { Enemy, Wasp, Bulwark, Strider, Prime, RobotKit, type DamageInfo, type EnemyType } from './enemies';
import { LevelBuilder, buildLevel1, type LevelData, type Zone, type V3, type Card } from './level';
import { SpireLift } from './spirelift';
import { Dialogue, type LineOpts, type Speaker } from './dialogue';
import { audio } from '../audio';
import { voice } from '../audio/voice';
import type { Hud } from '../ui/hud';
import type { Post } from '../render/post';

const v3 = (a: V3) => new THREE.Vector3(a[0], a[1], a[2]);
const rnd = (a: number, b: number) => a + Math.random() * (b - a);
const inBox = (p: THREE.Vector3, min: V3, max: V3, pad = 0) => p.x >= min[0] - pad && p.x <= max[0] + pad && p.y >= min[1] - pad && p.y <= max[1] + pad && p.z >= min[2] - pad && p.z <= max[2] + pad;

interface Door { def: LevelData['doors'][0]; mesh: THREE.Group; body: RAPIER.RigidBody; open: number; base: THREE.Vector3; warned: number; lamp: THREE.MeshStandardMaterial; denied: number; block: RAPIER.Collider; blockHalf: THREE.Vector3 }
interface Fract { def: LevelData['fracts'][0]; mesh: THREE.Mesh; collider: RAPIER.Collider; hp: number; broken: boolean }
interface Canister { mesh: THREE.Group; collider: RAPIER.Collider | null; pos: THREE.Vector3; vent: number; dead: boolean; spin: number }
interface Pickup { rise?: number; kind: string; mesh: THREE.Object3D; pos: THREE.Vector3; amount: number; lockedUntil?: string; flag?: string; taken: boolean; drop: boolean; vel?: THREE.Vector3; age: number; baseY: number }
export interface Lamp { def: LevelData['lamps'][0]; pos: THREE.Vector3; on: boolean; mesh?: THREE.Mesh; level: number; mat?: THREE.MeshStandardMaterial; matK: number; beam?: THREE.Mesh; motes?: THREE.Points }
type Slot = { lamp: Lamp | null; w: number; leaving: boolean };
/** stages: robots pre-placed in the room at load (visible before the fight); empty for scripted waves that arrive mid-event (lockdown) */
interface WaveRun { def: LevelData['waves'][0]; idx: number; alive: Set<Enemy>; delay: number; done: boolean; stages: Enemy[][]; stall: number }

export type { Speaker };

export class Game {
  scene = new THREE.Scene();
  camera = new THREE.PerspectiveCamera(T.player.fov, innerWidth / innerHeight, 0.03, 400);
  vmScene = new THREE.Scene();
  vmCam = new THREE.PerspectiveCamera(62, innerWidth / innerHeight, 0.01, 10);
  vmLight = new THREE.PointLight(0xffffff, 0, 3, 2);
  viewLight!: ViewLight;
  private lightSources: (THREE.PointLight | THREE.SpotLight)[] = [];
  physics = new Physics();
  fx!: FX; kit!: RobotKit; player!: Player; weapons!: Weapons; projectiles!: Projectiles; enemyCC!: RAPIER.KinematicCharacterController;
  input: Input; hud: Hud; post!: Post;
  mats!: Record<string, THREE.Material>;
  level!: LevelData;
  enemies: Enemy[] = [];
  difficulty: Difficulty = 'veteran';
  get diff() { return T.difficulty[this.difficulty]; }
  settings = { sensitivity: T.player.sensitivity, fov: T.player.fov, shake: 1, invertY: false, bob: 1, doorAssist: true, pace: 1 };
  time = { now: 0, real: 0, scale: 1, slowmo: 0, hitstop: 0 };
  stats = { kills: 0, cryo: 0, secrets: new Set<string>(), bestChain: 0, damageTaken: 0, shots: 0, start: 0, end: 0, deaths: 0 };
  flags = new Set<string>();
  cards = new Set<Card>();
  chain = 0; chainT = 0; overclock = 0;
  inputEnabled = false;
  started = false;
  finished = false;
  doors: Door[] = []; fracts: Fract[] = []; canisters: Canister[] = []; pickups: Pickup[] = []; lamps: Lamp[] = []; waves: WaveRun[] = [];
  lightPool: THREE.PointLight[] = [];
  /** cone lights for high-bays and floods: fewer, and they cast shadows */
  spotPool: THREE.SpotLight[] = [];
  /** which lamp each pooled light is showing, and its fade weight */
  private slots: Slot[] = [];
  private spotSlots: Slot[] = [];
  private builder!: LevelBuilder;
  screens: Screen[] = [];
  zone: Zone | null = null; checkpoint = { pos: new THREE.Vector3(), yaw: 0 };
  spark!: THREE.Group; sparkEye!: THREE.MeshStandardMaterial;
  coreArray!: THREE.Group;
  musicIntensity = 0;
  private lampTimer = 0;
  private deathT = 0;
  private lockdownT = -1;
  lift!: SpireLift;
  /** who says what, when, and whether it is still worth saying (see dialogue.ts) */
  dialogue = new Dialogue({
    start: (l) => {
      this.hud.subtitle(l); this.hud.logLine(l.who, l.text);
      audio.play(l.who === 'spark' ? 'spark_chirp' : 'halcyon_voice', { volume: 0.6 });
      return voice.speak(l.who, l.text);
    },
    end: (_l, cut) => { if (cut) voice.stop(); this.hud.subtitle(null); },
    voiceBusy: () => voice.busy,
  });
  /** zone ambience: sky/ground fill and exposure ease toward the current zone's (bright med-deck, warm atrium...) */
  private hemi = new THREE.HemisphereLight(0x8fa6c0, 0x1a1612, 0.35);
  private ambTarget = { sky: new THREE.Color(0x8fa6c0), ground: new THREE.Color(0x1a1612), k: 0.35, exposure: 1 };
  private exposure = 1;
  private fogColor = new THREE.Color(0x0c1824); private fogTarget = new THREE.Color(0x0c1824); private fogDensity = 0.03;
  onFinish?: () => void;

  constructor(input: Input, hud: Hud) { this.input = input; this.hud = hud; }

  async init(renderer: THREE.WebGLRenderer, mats: Record<string, THREE.Material>, env: THREE.Texture, post: Post) {
    this.mats = mats; this.post = post;
    this.scene.add(this.camera);
    // the weapons are lit by the room you're standing in (see ViewLight), not a fixed studio rig
    this.vmScene.add(this.vmCam, this.vmLight);
    this.vmScene.environment = env;
    this.viewLight = new ViewLight(this.vmScene);
    this.vmLight.position.set(0.1, -0.05, -0.6);
    this.scene.environment = env; this.scene.environmentIntensity = 0.35;
    this.scene.background = new THREE.Color(0x020305);
    this.scene.fog = new THREE.FogExp2(this.fogColor, this.fogDensity);
    this.scene.add(this.hemi);
    this.fx = new FX(this.scene, this.physics);
    this.kit = new RobotKit(mats);
    this.enemyCC = this.physics.world.createCharacterController(0.03);
    this.enemyCC.setUp({ x: 0, y: 1, z: 0 }); this.enemyCC.enableAutostep(0.5, 0.2, false); this.enemyCC.enableSnapToGround(0.4);
    this.enemyCC.setMaxSlopeClimbAngle((50 * Math.PI) / 180);
    // level
    const b = new LevelBuilder(this.physics);
    buildLevel1(b);
    this.level = b.data;
    this.scene.add(b.build(mats));
    this.builder = b;
    for (let i = 0; i < 10; i++) { const l = new THREE.PointLight(0xffffff, 0, 10, 2); this.scene.add(l); this.lightPool.push(l); }
    for (let i = 0; i < 4; i++) {
      const l = new THREE.SpotLight(0xffffff, 0, 20, 0.5, 0.55, 2);
      l.castShadow = renderer.shadowMap.enabled; l.shadow.mapSize.set(512, 512); l.shadow.bias = -0.0004; l.shadow.normalBias = 0.03; l.shadow.camera.near = 0.3;
      this.scene.add(l, l.target); this.spotPool.push(l);
    }
    this.slots = this.lightPool.map(() => ({ lamp: null, w: 0, leaving: false }));
    this.spotSlots = this.spotPool.map(() => ({ lamp: null, w: 0, leaving: false }));
    for (const def of this.level.lamps) this.addLamp(def);
    for (const def of this.level.screens) { const sc = buildScreen(def); this.scene.add(sc.root); this.screens.push(sc); }
    for (const d of this.level.doors) this.addDoor(d);
    for (const f of this.level.fracts) this.addFract(f);
    for (const c of this.level.canisters) this.addCanister(v3(c));
    this.projectiles = new Projectiles(this);
    this.weapons = new Weapons(this, mats);
    for (const p of this.level.pickups) this.addPickup(p.kind, v3(p.pos), p.amount ?? 0, false, p.lockedUntil, p.flag);
    // environment sound: fluorescent buzz follows each lamp's flicker; sparks and steam leaks are seen as well as heard
    audio.setEmitters(this.level.sounds, (i) => this.lamps[i]?.level ?? 1, (kind, p) => {
      const pos = new THREE.Vector3(p.x, p.y, p.z);
      if (kind === 'spark') { this.fx.sparkBurst(pos, { x: 0, y: -1, z: 0 } as THREE.Vector3, 14 + Math.floor(Math.random() * 20), 0xffd8a0, 4); this.fx.flash(pos, 0xbfd8ff, 12, 4, 0.08); }
      if (kind === 'steam') for (let i = 0; i < 16; i++) this.fx.smoke.spawn(pos, new THREE.Vector3(rnd(-0.6, 0.6), rnd(-0.4, 0.8), rnd(-0.6, 0.6)).multiplyScalar(2.5), new THREE.Color(0.75, 0.8, 0.85), rnd(0.25, 0.5), rnd(1.2, 2.2), 0.1, 1.5, 1.2, 0.18);
    });
    for (const w of this.level.waves) this.waves.push({ def: w, idx: -1, alive: new Set(), delay: 0, done: false, stages: [], stall: 0 });
    this.buildCoreArray();
    this.lift = new SpireLift(this);
    this.buildSpark();
    this.player = new Player(this);
    this.player.init(v3(this.level.start), this.level.startYaw);
    this.checkpoint.pos.copy(v3(this.level.zones[0].checkpoint)); this.checkpoint.yaw = 0;
    // robots are already standing in their rooms: nothing appears out of thin air when you walk in
    for (const w of this.waves) if (w.def.trigger !== 'lockdown_go') {
      w.stages = w.def.waves.map((stage, i) => stage.map((sp) => {
        const e = this.spawnEnemy(sp.type, v3(sp.pos), false, undefined, false);
        e.hold = i > 0; (e as Enemy & { wave?: WaveRun }).wave = w;
        return e;
      }));
    }
    void renderer;
  }

  // ------------------------------------------------------------------ level entities
  addLamp(def: LevelData['lamps'][0]): Lamp {
    const lamp: Lamp = { def, pos: v3(def.pos), on: true, level: 1, matK: 0 };
    if (def.fx) { lamp.mat = this.builder.emissive.get(def.fx); lamp.matK = lamp.mat?.emissiveIntensity ?? 0; }
    if (def.spot?.beam) {
      const dir = v3(def.spot.dir).normalize();
      lamp.beam = buildBeam(lamp.pos, dir, def.spot.angle * 0.8, def.spot.len, def.color, def.spot.beam); this.scene.add(lamp.beam);
      if (def.spot.motes) { lamp.motes = buildMotes(lamp.pos, dir, def.spot.angle * 0.8, def.spot.len, def.color); this.scene.add(lamp.motes); }
    }
    if (def.shootable) {
      const mesh = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.75, 0.25, 20), new THREE.MeshStandardMaterial({ color: 0x222, emissive: def.color, emissiveIntensity: 6, toneMapped: false }));
      mesh.position.copy(lamp.pos); mesh.add(buildLampHousing(this.mats)); this.scene.add(mesh); lamp.mesh = mesh;
      const col = this.physics.addStaticBox(lamp.pos, new THREE.Vector3(0.6, 0.15, 0.6));
      this.physics.owners.set(col.handle, { onHit: () => this.breakLamp(lamp, col) });
    }
    this.lamps.push(lamp);
    return lamp;
  }
  breakLamp(l: Lamp, col: RAPIER.Collider | null) {
    if (!l.on) return;
    l.on = false;
    audio.play('light_pop', { pos: l.pos }); audio.play('glass_shatter', { pos: l.pos, volume: 0.5 });
    this.fx.sparkBurst(l.pos, { x: 0, y: -1, z: 0 } as THREE.Vector3, 60, 0xfff0d0, 6);
    this.fx.shards(l.pos, 10, this.fx.glassMat, 0.06, 3);
    (l.mesh!.material as THREE.MeshStandardMaterial).emissiveIntensity = 0;
    if (col) this.physics.owners.delete(col.handle);
    this.lampTimer = 0;
  }
  addDoor(def: LevelData['doors'][0]) {
    const s = v3(def.size), base = v3(def.pos);
    const mesh = new THREE.Group();
    const w = def.axis === 'x' ? s.x : s.z, t = def.axis === 'x' ? s.z : s.x;
    const leaf = buildDoorLeaf(this.mats, w, s.y, t, def.window ?? false); mesh.add(leaf);
    if (def.axis === 'z') leaf.rotation.y = Math.PI / 2;
    // keycard doors are PAINTED in their key's colour (Doom-style: readable from across a room). No lettering on the
    // door itself: walk up to it and the HUD tells you which card it wants.
    if (def.card) {
      const k = KEYS[def.card];
      const paint = new THREE.MeshStandardMaterial({ color: k.color, roughness: 0.45, metalness: 0.3, emissive: k.color, emissiveIntensity: 0.35 });
      for (const y of [-1.0, 1.25]) { const band = new THREE.Mesh(new THREE.BoxGeometry(w * 0.92, 0.55, t + 0.03), paint); band.position.y = y; leaf.add(band); }
    }
    // status lamps above the door on both faces: green = opens for you, red = locked (pulses when you're refused)
    const lamp = new THREE.MeshStandardMaterial({ color: 0x050505, emissive: 0x30ff70, emissiveIntensity: 2.2, toneMapped: false });
    for (const side of [1, -1]) { const l = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.12, 0.08), lamp); l.position.set(0, s.y / 2 + 0.42, side * 0.66); if (def.axis === 'z') { l.rotation.y = Math.PI / 2; l.position.set(side * 0.66, s.y / 2 + 0.42, 0); } mesh.add(l); }
    mesh.position.copy(base); this.scene.add(mesh);
    lamp.userData.fixed = true;
    const body = this.physics.world.createRigidBody(RAPIER.RigidBodyDesc.kinematicPositionBased().setTranslation(base.x, base.y, base.z));
    this.physics.world.createCollider(RAPIER.ColliderDesc.cuboid(s.x / 2, s.y / 2, s.z / 2).setCollisionGroups((1 << 16) | 0xffff), body);
    // Robot models reach well past their colliders (drone rotor arms 0.85 m vs a 0.45 m ball), so a 0.3 m door let them
    // press their centre close enough to poke through it. A closed door also projects this keep-out slab that only
    // robots collide with: 1 m deep each side, door-wide plus the jambs.
    const blockHalf = def.axis === 'x' ? new THREE.Vector3(s.x / 2 + 0.3, s.y / 2 + 0.3, 1.0) : new THREE.Vector3(1.0, s.y / 2 + 0.3, s.z / 2 + 0.3);
    const block = this.physics.world.createCollider(RAPIER.ColliderDesc.cuboid(blockHalf.x, blockHalf.y, blockHalf.z).setTranslation(base.x, base.y, base.z).setCollisionGroups(G_ENEMY_BLOCK));
    this.doors.push({ def, mesh, body, open: 0, base, warned: 0, lamp, denied: 0, block, blockHalf });
  }
  doorAllowed(d: Door) {
    if (this.flags.has('lockdown_active') && ['dB', 'dCD', 'dCE', 'dCG'].includes(d.def.id)) return false;
    if (d.def.card && !this.cards.has(d.def.card)) return false;
    if (d.def.lockedUntil && !this.flags.has(d.def.lockedUntil)) return false;
    if (this.lift.active && d.def.id === 'dCG') return false;
    return true;
  }
  addFract(def: LevelData['fracts'][0]) {
    const min = v3(def.min), max = v3(def.max), s = max.clone().sub(min), c = min.clone().add(max).multiplyScalar(0.5);
    const mat = def.kind === 'glass' ? this.mats.glass : def.kind === 'ice' ? this.mats.ice : def.kind === 'panel' ? this.mats.hull : this.mats.hullDark;
    let mesh: THREE.Mesh = new THREE.Mesh(new THREE.BoxGeometry(s.x, s.y, s.z), mat);
    if (def.id === 'podGlass') {
      // the frosted window of your own pod, seen from inside: you have to break out through it
      this.podWindow = new PodWindow(new THREE.Vector3(c.x, c.y, max.z), s.x, s.y);
      mesh = this.podWindow.mesh;
    } else mesh.position.copy(c);
    this.scene.add(mesh);
    const collider = this.physics.addStaticBox(c, s.clone().multiplyScalar(0.5));
    const f: Fract = { def, mesh, collider, hp: def.hp, broken: false };
    this.physics.owners.set(collider.handle, { onHit: (d: DamageInfo) => this.hitFract(f, d) });
    this.fracts.push(f);
  }
  hitFract(f: Fract, d: DamageInfo) {
    if (f.broken) return;
    const dmg = f.def.id === 'podGlass' ? 1 : d.amount;
    f.hp -= dmg;
    if (f.def.id === 'podGlass') {
      audio.play('impact_glass', { volume: 0.9 }); this.fx.addTrauma(0.2);
      this.hud.setFrost(Math.max(0, f.hp / f.def.hp) * 0.25);
      this.podWindow?.hit(d.point, f.def.hp - f.hp);
      this.fx.sparkBurst(d.point, { x: 0, y: 0, z: 1 } as THREE.Vector3, 8, 0xcfefff, 3);
    }
    if (f.hp > 0) { if (f.def.kind !== 'glass') audio.play('impact_metal', { pos: d.point, volume: 0.5 }); return; }
    f.broken = true;
    const c = f.mesh.position.clone(), s = new THREE.Box3().setFromObject(f.mesh).getSize(new THREE.Vector3());
    f.mesh.removeFromParent();
    this.physics.owners.delete(f.collider.handle); this.physics.world.removeCollider(f.collider, false);
    const vol = s.x * s.y * s.z;
    if (f.def.kind === 'glass') {
      audio.play('glass_shatter', { pos: c });
      const n = Math.min(40, 14 + Math.floor(s.x * s.y * 6));
      for (let i = 0; i < n; i++) this.fx.shards(c.clone().add(new THREE.Vector3(rnd(-s.x / 2, s.x / 2), rnd(-s.y / 2, s.y / 2), rnd(-s.z / 2, s.z / 2))), 1, this.fx.glassMat, rnd(0.06, 0.16), 4, 0.1);
    } else if (f.def.kind === 'ice') {
      audio.play('cryo_break', { pos: c, volume: 0.7 });
      this.fx.shards(c, 30, this.fx.iceMat, 0.16, 6, Math.max(s.x, s.y) / 2); this.fx.frostCloud(c, 1.5);
    } else {
      audio.play('enemy_part_break', { pos: c }); audio.play('impact_metal', { pos: c });
      this.fx.shards(c, 10, this.mats.hull, 0.22, 5, 0.8); this.fx.sparkBurst(c, d.dir.clone().negate(), 30, 0xffc080, 7);
    }
    if (f.def.id === 'podGlass') this.onPodBroken();
    const sid = f.def.secret;
    if (sid) this.say('spark', 'Structural gap. Something back there.', { valid: () => !this.stats.secrets.has(sid) });
    void vol;
  }
  addCanister(p: THREE.Vector3) {
    const mesh = new THREE.Group();
    mesh.add(buildCanister(this.mats, new THREE.MeshStandardMaterial({ color: 0x021016, emissive: 0x5fe3f0, emissiveIntensity: 4, toneMapped: false })));
    mesh.position.copy(p); this.scene.add(mesh);
    const collider = this.physics.addStaticBox(p.clone().add(new THREE.Vector3(0, 0.6, 0)), new THREE.Vector3(0.3, 0.6, 0.3));
    const c: Canister = { mesh, collider, pos: p.clone().add(new THREE.Vector3(0, 0.6, 0)), vent: -1, dead: false, spin: 0 };
    this.physics.owners.set(collider.handle, { onHit: (d: DamageInfo) => { if (d.amount >= 30 || d.kind === 'blast' || d.kind === 'melee' || d.kind === 'charged' || c.vent >= 0) this.burstCanister(c); else { c.vent = 0.65; audio.play('canister_burst', { pos: c.pos, volume: 0.3, pitch: 1.8 }); } } }); // light hits: 0.25 s hissing fuse
    this.canisters.push(c);
    return c;
  }
  dropCanister() {
    const c = this.addCanister(new THREE.Vector3(rnd(-10, 10), 9, rnd(-92, -70)));
    c.mesh.userData.fall = 0;
    const hit = this.physics.ray(c.mesh.position.clone(), new THREE.Vector3(0, -1, 0), 30, Q_WORLD, c.collider ?? undefined);
    c.mesh.userData.floorY = hit ? hit.point.y : 0;
    this.say('spark', 'Coolant drop incoming — use it!', { key: 'coolant_drop', cooldown: 20, priority: 'urgent', valid: () => !c.dead });
  }
  burstCanister(c: Canister) {
    if (c.dead) return;
    c.dead = true; c.mesh.removeFromParent();
    if (c.collider) { this.physics.owners.delete(c.collider.handle); this.physics.world.removeCollider(c.collider, false); }
    audio.play('canister_burst', { pos: c.pos }); audio.play('explosion', { pos: c.pos, volume: 0.6 });
    this.fx.frostCloud(c.pos, 4); this.fx.shards(c.pos, 12, this.mats.pipe, 0.16, 9, 0.3);
    this.fx.decal(new THREE.Vector3(c.pos.x, c.pos.y - 0.58, c.pos.z), new THREE.Vector3(0, 1, 0), 4);
    for (const e of this.enemies) {
      if (e.dead) continue;
      const d = e.chest.distanceTo(c.pos);
      if (d < 6) e.applyFrost(d < 3.2 ? 200 : 200 * (1 - (d - 3.2) / 2.8)); // full freeze inside 3.2 m
    }
    const pd = this.player.eye().distanceTo(c.pos);
    if (pd < 3) { this.player.frostSlow = 1.5; this.player.damage(5); } // the HUD frost overlay follows frostSlow, so it clears on its own
    for (const o of this.canisters) if (!o.dead && o.pos.distanceTo(c.pos) < 3.5) setTimeout(() => this.burstCanister(o), 150);
  }
  addPickup(kind: string, pos: THREE.Vector3, amount: number, drop: boolean, lockedUntil?: string, flag?: string) {
    const mesh = this.pickupMesh(kind);
    if (drop) mesh.scale.setScalar(0.75); // dropped loot is smaller than placed loot
    mesh.position.copy(pos); this.scene.add(mesh);
    if (lockedUntil) mesh.visible = false;
    const p: Pickup = { kind, mesh, pos: pos.clone(), amount, drop, lockedUntil, flag, taken: false, age: 0, baseY: pos.y };
    if (drop) p.vel = new THREE.Vector3(rnd(-3, 3), rnd(3, 6), rnd(-3, 3));
    this.pickups.push(p);
  }
  pickupMesh(kind: string): THREE.Object3D {
    const g = new THREE.Group();
    const emi = (c: number, k = 3) => new THREE.MeshStandardMaterial({ color: 0x050505, emissive: c, emissiveIntensity: k, toneMapped: false });
    if (kind === 'health') return healthPickup(this.mats.steel);
    if (kind === 'cells') return ammoPickup(this.mats.steel);
    if (kind === 'card_cyan' || kind === 'card_amber') return cardPickup(KEYS[kind === 'card_cyan' ? 'cyan' : 'amber']);
    if (kind === 'overcharge') { const m = new THREE.Mesh(new THREE.IcosahedronGeometry(0.28, 1), emi(0x5fa8ff, 2)); g.add(m); m.add(new THREE.Mesh(new THREE.IcosahedronGeometry(0.36, 1), new THREE.MeshBasicMaterial({ color: 0x3f88ff, wireframe: true, transparent: true, opacity: 0.5 }))); }
    else {
      // weapon pickups: show the viewmodel on a holo ring
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.45, 0.015, 8, 40), emi(0x5fe3f0, 3)); ring.rotation.x = Math.PI / 2; ring.position.y = -0.35; g.add(ring);
      const w = this.weapons?.vms.get(kind as WeaponId);
      if (w) { const c = w.group.clone(); c.visible = true; c.scale.setScalar(2.2); c.rotation.set(0, Math.PI / 2, 0); c.position.set(0, 0, 0); g.add(c); }
      g.userData.weapon = true;
    }
    return g;
  }
  /** false when collecting would be refused (full health/ammo): such pickups stay on the floor instead of being magnetised into your face */
  canCollect(p: Pickup) {
    if (p.kind === 'health') return this.player.health < T.player.maxHealth;
    if (p.kind === 'cells') return this.weapons.cells < this.weapons.maxCells;
    return true;
  }
  collectPickup(p: Pickup) {
    const pl = this.player, w = this.weapons;
    const k = p.kind;
    let msg = '';
    if (k === 'health') { if (pl.health >= T.player.maxHealth) return false; pl.health = Math.min(T.player.maxHealth, pl.health + (p.amount || 10)); audio.play('pickup_health'); msg = `+${p.amount || 10} HEALTH`; }
    else if (k === 'cells') { if (w.cells >= w.maxCells) return false; w.cells = Math.min(w.maxCells, w.cells + (p.amount || 20)); audio.play('pickup_ammo'); msg = `+${p.amount || 20} CELLS`; }
    else if (k === 'overcharge') { pl.shield = Math.min(T.player.maxOvercharge - pl.health, pl.shield + 50); pl.shield = Math.max(pl.shield, 50); audio.play('pickup_health', { pitch: 0.7 }); msg = 'OVERCHARGE SHIELD'; }
    else if (k === 'card_cyan' || k === 'card_amber') {
      const card = k === 'card_cyan' ? 'cyan' : 'amber';
      this.cards.add(card); audio.play('pickup_key'); audio.play('access_granted'); audio.duck(-8, 1.6); this.time.slowmo = 0.35; this.hud.cards(this.cards, card);
      this.hud.objective(null); this.fx.flash(this.player.eye(), KEYS[card].color, 25, 6, 0.5); this.post.aberration(0.4);
      this.hud.banner(`${KEYS[card].name} KEYCARD ACQUIRED`, `OPENS ${KEYS[card].name} DOORS ${KEYS[card].glyph}`, card);
      msg = '';
      if (card === 'cyan') this.say('spark', 'Blue keycard. The blue door to Cold Storage is across the atrium, east side.', { priority: 'story', valid: () => !this.doorOpened('cyan') });
      else { this.say('spark', 'Amber keycard. The amber door on the command dais is the Spire Lift. Back to the atrium.', { priority: 'story', valid: () => !this.flags.has('lockdown') && !this.lift.riding }); this.flags.add('has_amber'); }
    } else {
      const fresh = w.give(k as WeaponId);
      if (!fresh && k !== 'lance') { if (w.cells >= w.maxCells) return false; w.cells = Math.min(w.maxCells, w.cells + 20); }
      audio.play('pickup_weapon');
      msg = (k === 'wrench' ? 'ARC-WRENCH' : k === 'pulse' ? 'PULSE REPEATER' : k === 'scatter' ? 'SCATTER-BLASTER' : 'VOLT-LANCE') + (fresh ? '' : ' AMMO');
      if (fresh) this.onWeapon(k as WeaponId);
    }
    if (msg) this.hud.toast(msg, 1.6);
    return true;
  }

  buildCoreArray() {
    // HALCYON's core array: hundreds of orbiting vital-sign panels
    const g = new THREE.Group(); g.position.set(0, 8, -81);
    const c = document.createElement('canvas'); c.width = 128; c.height = 64; const x = c.getContext('2d')!;
    x.fillStyle = 'rgba(169,199,255,0.12)'; x.fillRect(0, 0, 128, 64); x.strokeStyle = 'rgba(200,220,255,0.9)'; x.lineWidth = 3;
    x.beginPath(); for (let i = 0; i <= 128; i += 4) { const y = 34 + (i > 50 && i < 62 ? (i % 8 ? -24 : 18) : Math.sin(i * 0.3) * 2); i ? x.lineTo(i, y) : x.moveTo(i, y); } x.stroke();
    x.strokeRect(2, 2, 124, 60);
    const tex = new THREE.CanvasTexture(c);
    const mat = new THREE.MeshBasicMaterial({ map: tex, color: new THREE.Color(0xa9c7ff).multiplyScalar(0.85), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false });
    const geo = new THREE.PlaneGeometry(0.9, 0.45);
    const inst = new THREE.InstancedMesh(geo, mat, 260);
    const m = new THREE.Matrix4(), q = new THREE.Quaternion();
    for (let i = 0; i < 260; i++) {
      const ring = i % 5, a = (i / 260) * Math.PI * 2 * 7 + ring, r = 2.5 + ring * 1.1, y = Math.sin(i * 1.7) * 2.4;
      const p = new THREE.Vector3(Math.cos(a) * r, y, Math.sin(a) * r);
      q.setFromEuler(new THREE.Euler(0, -a + Math.PI / 2, 0));
      m.compose(p, q, new THREE.Vector3(1, 1, 1)); inst.setMatrixAt(i, m);
    }
    g.add(inst);
    const column = new THREE.Mesh(new THREE.CylinderGeometry(1.8, 1.8, 13, 32, 1, true), new THREE.MeshBasicMaterial({ color: new THREE.Color(0x6f8fff).multiplyScalar(0.1), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false }));
    column.position.y = -1.5; g.add(column);
    const core = new THREE.Mesh(new THREE.IcosahedronGeometry(0.8, 2), new THREE.MeshStandardMaterial({ color: 0x000000, emissive: 0xa9c7ff, emissiveIntensity: 1.5, toneMapped: false, wireframe: true }));
    g.add(core); g.userData.core = core; g.userData.mat = mat;
    this.scene.add(g); this.coreArray = g;
  }
  /** SPARK: bright mint-green and glowing, so it can never be mistaken for the grey/orange enemy robots */
  buildSpark() {
    const MINT = 0x3dffb0;
    this.sparkEye = new THREE.MeshStandardMaterial({ color: 0x000000, emissive: 0xd8fff0, emissiveIntensity: 5, toneMapped: false });
    const g = buildSpark(this.mats, MINT, this.sparkEye);
    g.add(halo(MINT, 0.5, 1.4, 0.2));
    g.scale.setScalar(0.75); this.scene.add(g); this.spark = g;
  }

  // ------------------------------------------------------------------ combat API used by entities
  isEnemy(o: unknown): o is Enemy { return o instanceof Enemy; }
  tokensInUse() { let n = 0; for (const e of this.enemies) if (e.token && !e.dead) n++; return n; }
  maxTokens() { return this.difficulty === 'ironclad' ? 3 : T.combat.attackTokens; }
  overclockMove() { return this.overclock > 0 ? 1.08 : 1; }
  hitstop(t: number) { this.time.hitstop = Math.max(this.time.hitstop, t); }
  alertNear(p: THREE.Vector3, r: number) { for (const e of this.enemies) if (!e.dead && e.pos.distanceTo(p) < r) e.alert(); }
  spawnEnemy(type: EnemyType, pos: THREE.Vector3, alerted = false, wave?: WaveRun, arrival = true) {
    const e = type === 'wasp' ? new Wasp(this) : type === 'bulwark' ? new Bulwark(this) : type === 'strider' ? new Strider(this) : new Prime(this);
    e.spawn(pos);
    if (alerted) e.alerted = true;
    (e as Enemy & { wave?: WaveRun }).wave = wave;
    wave?.alive.add(e);
    this.enemies.push(e);
    if (arrival) {
      this.fx.sparkBurst(e.chest, { x: 0, y: -1, z: 0 } as THREE.Vector3, 20, 0xa9c7ff, 5);
      this.fx.flash(e.chest, 0xa9c7ff, 15, 6, 0.2);
    }
    if (type === 'prime') this.onPrimeSpawn(e as Prime);
    return e;
  }
  private drops(e: Enemy, mult: number) {
    const n = Math.round((e.type === 'wasp' ? 1.5 : e.type === 'prime' ? 12 : 3) * this.diff.drops * mult * (1 + Math.min(this.chain, 8) * 0.08));
    for (let i = 0; i < n; i++) {
      const lowHp = this.player.health < 50;
      const kind = Math.random() < (lowHp ? 0.6 : 0.4) ? 'health' : 'cells';
      this.addPickup(kind, e.chest.clone(), kind === 'health' ? 10 : 20, true);
    }
    if (e.type !== 'wasp' && this.weapons.owned.has('lance') && Math.random() < 0.3) this.addPickup('lance', e.chest.clone(), 0, true);
  }
  private addChain(n: number) {
    this.chain = this.chainT > 0 ? this.chain + n : n;
    this.chainT = T.combat.chainWindow;
    this.stats.bestChain = Math.max(this.stats.bestChain, this.chain);
    if (this.chain >= T.combat.overclockAt && this.overclock <= 0) { this.overclock = T.combat.overclockTime; audio.play('overclock'); this.hud.toast('OVERCLOCK', 1.5); }
    audio.play('chain_up', { pitch: 1 + Math.min(this.chain, 8) * 0.08, volume: 0.5 });
  }
  killEnemy(e: Enemy, d: DamageInfo) {
    if (e.dead) return;
    e.destroy();
    const c = e.chest.clone();
    this.stats.kills++;
    this.fx.breakApart(e.root, c.clone().addScaledVector(d.dir, -0.6), e.type === 'wasp' ? 6 : 8);
    this.fx.explosion(c, 0xff9a40, e.type === 'wasp' ? 1.2 : 2);
    this.fx.decal(new THREE.Vector3(c.x, e.pos.y + 0.01, c.z), new THREE.Vector3(0, 1, 0), e.type === 'wasp' ? 1.5 : 3);
    for (let i = 0; i < 6; i++) this.fx.smoke.spawn(c, new THREE.Vector3(rnd(-1, 1), rnd(1, 3), rnd(-1, 1)), new THREE.Color(0.12, 0.12, 0.13), rnd(0.5, 1.2), rnd(2, 4), -0.5, 1, 1.2, 0.6);
    audio.play('enemy_die', { pos: c });
    this.hitstop(T.combat.hitstopKill);
    this.drops(e, 1);
    this.addChain(1);
    this.hud.hitmarker('kill');
    this.afterDeath(e);
  }
  cryoBreak(e: Enemy, d: DamageInfo) {
    if (e.dead) return;
    e.destroy();
    const c = e.chest.clone();
    this.stats.kills++; this.stats.cryo++;
    this.fx.breakApart(e.root, c.clone().addScaledVector(d.dir, -0.5), 11, this.fx.iceMat);
    this.fx.shards(c, e.type === 'wasp' ? 40 : 70, this.fx.iceMat, e.type === 'wasp' ? 0.09 : 0.13, 12, e.type === 'wasp' ? 0.4 : 0.9);
    this.fx.frostCloud(c, 3);
    this.fx.flash(c, 0xdff6ff, 160, 14, 0.3);
    this.fx.addTrauma(0.45); this.fx.fovPunch = -5;
    audio.play('cryo_break', { pos: c }); audio.duck(-6, 0.6);
    this.hitstop(T.combat.hitstopCryo); this.time.slowmo = T.combat.cryoSlowmoTime;
    this.drops(e, 2);
    this.addChain(2);
    this.hud.hitmarker('cryo'); this.hud.sticker('CRYO-BREAK');
    // cascade: frozen shrapnel frosts neighbours
    for (const o of this.enemies) if (!o.dead && o.chest.distanceTo(c) < 2.8) o.applyFrost(55);
    if (this.stats.cryo === 1) this.say('spark', 'Frozen alloy shatters. Remember that.', { priority: 'chatter' });
    this.afterDeath(e);
  }
  private afterDeath(e: Enemy) {
    const w = (e as Enemy & { wave?: WaveRun }).wave;
    w?.alive.delete(e);
    if (e.type === 'prime') this.onPrimeDeath(e as Prime);
  }
  onWallSlam(e: Enemy, _p: THREE.Vector3) { if (!this.flags.has('slam_hint')) { this.flags.add('slam_hint'); this.say('spark', "It's stunned — hit the power cell on its back!", { priority: 'urgent', valid: () => !e.dead && (e as Bulwark).mode === 'stunned' }); } void e; }

  // ------------------------------------------------------------------ narrative
  say(who: Speaker, text: string, opts?: LineOpts) { return this.dialogue.say(who, text, opts); }
  /** has a door keyed to this card been opened yet? */
  doorOpened(card: Card) { return this.doors.some((d) => d.def.card === card && d.open > 0.5); }
  start() {
    this.started = true; this.inputEnabled = true; this.stats.start = this.time.now;
    this.hud.cards(this.cards);
    this.hud.setFrost(0.3); // the visor's edges are iced; the real frost is on the pod window in front of you
    // cold open: black, a station caption types itself out, the room fades in through the frosted pod window
    this.introT = 0; this.hud.fade(1);
    this.hud.caption(['AEGIS-9 DEEP STORAGE STATION', 'CRYO-BAY 2  ·  POD 2-07', 'CYCLE 0447  ·  03:12 STATION TIME']);
    audio.setReverb('hall'); audio.startAmbience(); audio.startMusic();
  }
  private introT = -1;
  podWindow: PodWindow | null = null;
  private breathN = -1;
  private updateIntro(dt: number) {
    if (this.introT < 0) return;
    const t = (this.introT += dt);
    this.hud.fade(Math.max(0, 1 - Math.max(0, t - 1.6) / 2.4));
    if (t > 2.4 && !this.flags.has('intro_spark') && !this.flags.has('awake')) {
      this.flags.add('intro_spark');
      const asleep = () => !this.flags.has('awake');
      this.say('spark', "Engineer? Engineer, can you hear me? Your pod's coolant has failed.", { priority: 'story', valid: asleep });
      this.say('spark', "I can't open it from out here. You'll have to break the glass yourself.", { priority: 'story', valid: asleep, instead: { text: '…Or that. That works.' } });
    }
    if (t > 5 && !this.flags.has('awake')) this.hud.prompt('CLICK — STRIKE THE GLASS');
    if (t > 6 || this.flags.has('awake')) { this.introT = -1; this.hud.fade(0); }
  }
  onPodBroken() {
    this.hud.prompt(''); this.hud.setFrost(0); this.fx.frostCloud(new THREE.Vector3(0, 1.4, -1.8), 2.5);
    this.flags.add('awake');
    this.say('halcyon', 'Pod two-oh-seven reports an unscheduled wake. Please remain still. A unit is coming to assist you.');
    this.say('spark', 'Maintenance station on your right. Grab the wrench. WASD to move.', { valid: () => !this.weapons.owned.has('wrench'), maxWait: Infinity });
  }
  onWeapon(id: WeaponId) {
    if (id === 'wrench') {
      this.say('spark', 'Click to swing. Hold to charge a thermal shock — it freezes whatever it hits.', { priority: 'story', valid: () => !this.flags.has('did_charge') });
      setTimeout(() => { const e = this.spawnEnemy('wasp', v3(this.level.dormant[0].pos)); e.alert(); this.say('halcyon', 'Hold still, Engineer. This will not hurt.'); }, 1400);
    }
    if (id === 'pulse') this.say('spark', "Pulse Repeater. It runs hot — don't hold the trigger forever.", { valid: () => !this.flags.has('overheated'), maxWait: 10 });
    if (id === 'scatter') this.say('spark', 'Scatter-Blaster. Get close. Very close.', { maxWait: 10 });
    if (id === 'lance') this.say('spark', 'A Volt-Lance prototype. It goes through things. Several things.', { maxWait: 10 });
  }
  onPrimeSpawn(p: Prime) {
    this.fx.explosion(p.chest, 0xff7a30, 4); this.fx.addTrauma(0.8);
    this.fx.shards(p.pos.clone().add(new THREE.Vector3(0, 0.5, 0)), 40, this.mats.floor, 0.3, 12, 2);
    audio.play('boss_slam', { pos: p.pos }); audio.play('explosion', { pos: p.pos });
    this.hud.boss('BULWARK PRIME', 1);
    this.say('spark', "That's a heavy security frame. Strip the shield segments first!", { priority: 'urgent', maxWait: 6, valid: () => !p.dead && p.segs.some((x) => x.hp > 0) });
  }
  onPrimePhase(n: number) {
    const alive = () => this.enemies.some((e) => e.type === 'prime' && !e.dead);
    if (n === 2) { this.say('halcyon', 'You are exhausting yourself. Lie down.', { valid: alive, maxWait: 6 }); this.dropCanister(); this.dropCanister(); }
    if (n === 3) { this.say('spark', "It's overloading — keep moving!", { priority: 'urgent', valid: alive }); this.fx.addTrauma(0.4); }
  }
  onPrimeDeath(p: Prime) {
    this.time.hitstop = 0.8; this.time.slowmo = 2.2;
    const c = p.chest;
    this.fx.shards(c, 120, this.fx.iceMat, 0.2, 16, 1.5);
    this.fx.explosion(c, 0xffffff, 6);
    for (const l of this.lamps) if (l.mesh && l.on && l.pos.distanceTo(c) < 40) setTimeout(() => this.breakLamp(l, null), 200);
    this.fx.addTrauma(1); audio.play('cryo_break', { pos: c }); audio.play('explosion', { pos: c }); audio.play('explosion_tail', { pos: c }); audio.duck(-10, 2);
    this.hud.boss('', 0);
    this.coreArray.userData.dim = true; audio.setMusicCue('aftermath');
    this.dialogue.flush('story');
    this.say('halcyon', 'Noted.', { after: 2.2 });
    this.say('spark', 'Shutters are opening. The lift — go!', { after: 2.2, priority: 'story', valid: () => !this.lift.riding });
  }
  playerDied() {
    const p = this.player;
    p.dead = true; this.deathT = 2.2; this.stats.deaths++;
    this.time.slowmo = 1.2;
    this.hud.setFrost(1); this.hud.toast('VITALS LOST', 2);
    audio.play('player_die'); audio.duck(-12, 2);
    this.dialogue.flush('story'); // pending hints mean nothing to a dead engineer
    this.say('halcyon', 'There. Rest.', { priority: 'urgent' });
    this.chain = 0;
  }
  respawn() {
    const p = this.player;
    p.dead = false; p.health = T.player.maxHealth; p.shield = 0; p.frostSlow = 0;
    p.teleport(this.checkpoint.pos, this.checkpoint.yaw);
    this.weapons.cells = Math.max(this.weapons.cells, 60);
    this.projectiles.clearEnemy();
    // clear the spawn: robots camping the checkpoint get moved to their own wave's spawn points (never shoved blindly into a wall)
    for (const e of this.enemies) { e.releaseToken(); if (e.pos.distanceTo(p.pos) < 8 && e.type !== 'prime') { const w = (e as Enemy & { wave?: WaveRun }).wave; const spot = w && this.recoverySpot(w, e, 10); if (spot) e.warp(spot); } }
    this.hud.setFrost(0);
  }

  /** one-line "what now" for the pause screen */
  objectiveText(): string {
    if (!this.flags.has('awake')) return 'Break the glass of your pod.';
    if (!this.weapons.owned.has('wrench')) return 'Take the Arc-Wrench from the maintenance station.';
    if (this.flags.has('lockdown_active')) return 'Survive the purge. Destroy every robot in the atrium.';
    if (this.flags.has('purge_done')) return 'The amber door on the command dais is open. Take the Spire Lift.';
    if (this.cards.has('amber')) return 'Return to the atrium with the amber keycard. The Spire Lift is behind the amber door on the dais.';
    if (this.cards.has('cyan')) return 'Use the blue keycard on the blue door, east side of the atrium. Find the amber keycard in Cold Storage.';
    if (this.flags.has('zone:C')) return 'Search the Med-Deck, west of the atrium, for a way into the locked doors.';
    return 'Follow the corridor to the Grand Atrium.';
  }

  /** footstep sound for the surface under a point */
  stepSound(p: THREE.Vector3): 'step_plate' | 'step_grate' | 'step_rubber' | 'step_tile' | 'step_concrete' | 'step_ice' {
    if (this.player.onIce) return 'step_ice';
    const m = LevelBuilder.surfaceAt(this.level, p.x, p.y, p.z);
    return m === 'grate' ? 'step_grate' : m === 'rubberTile' || m === 'rubber' || m === 'padded' ? 'step_rubber' : m === 'lino' || m === 'tileWhite' ? 'step_tile' : m === 'concrete' ? 'step_concrete' : m === 'ice' ? 'step_ice' : 'step_plate';
  }

  doorFunnel(pos: THREE.Vector3, vel: THREE.Vector3) {
    if (!this.settings.doorAssist) return new THREE.Vector3();
    return doorFunnel(this.doors.map((d) => ({ axis: d.def.axis, base: d.base, open: d.open, halfWidth: (d.def.axis === 'x' ? d.def.size[0] : d.def.size[2]) / 2 })), pos, vel, T.player.radius, T.player.doorAssist);
  }

  /** pause-menu RESTART CHECKPOINT: back to the last checkpoint at full health (not counted as a death) */
  restartCheckpoint() {
    if (!this.started || this.finished) return;
    this.deathT = 0; this.respawn(); this.hud.toast('CHECKPOINT RESTORED', 1.6);
  }

  emit(id: string) {
    if (this.flags.has('ev:' + id)) return;
    this.flags.add('ev:' + id);
    this.flags.add(id);
    if (id.startsWith('secret_')) { const s = id.slice(7); this.stats.secrets.add(s); this.hud.toast(`SECRET FOUND  ${this.stats.secrets.size}/4`, 2); audio.play('ui_confirm'); }
    if (id === 'corridor_fight') { const near = this.canisters.filter((c) => !c.dead && c.pos.distanceTo(this.player.pos) < 25); if (near.length) this.say('spark', 'Pressurized coolant canister ahead. Rupture it near them.', { priority: 'urgent', maxWait: 4, valid: () => near.some((c) => !c.dead) }); }
    if (id === 'enter_C') {
      this.say('halcyon', 'Every one of them is sleeping peacefully. You are the only one causing distress.');
      this.say('spark', 'The exit lift behind the amber door needs an amber keycard. Start with the Med-Deck, west side.', { priority: 'story', after: 3.5, valid: () => !this.flags.has('zone:D') && !this.cards.size });
    }
    if (id === 'enter_D') this.say('spark', 'Med-Deck. Their shields only cover the front — get around them.', { maxWait: 10 });
    if (id === 'theatre') this.say('halcyon', 'Surgical theatre sealed. Please lie on the table.');
    if (id === 'theatre_done') this.say('spark', 'The scanner cradle released a blue keycard.', { priority: 'story', valid: () => !this.cards.has('cyan') });
    if (id === 'enter_E') this.say('spark', "It's minus sixty in here. Watch the ice — and the canisters.", { maxWait: 10 });
    if (id === 'lockdown' && !this.cards.has('amber')) { this.flags.delete('ev:lockdown'); this.flags.delete('lockdown'); return; }
    if (id === 'lockdown') this.startLockdown();
    if (id === 'purge_done') { this.flags.delete('lockdown_active'); audio.play('door_open'); this.hud.toast('LOCKDOWN LIFTED', 2); }
    if (id === 'exit' && this.flags.has('purge_done')) this.startExit();
    else if (id === 'exit') { this.flags.delete('ev:exit'); this.flags.delete('exit'); }
    for (const w of this.waves) if (w.def.trigger === id && w.idx < 0) { w.idx = 0; w.delay = id === 'lockdown_go' ? 0.5 : 0.2; }
    if (['theatre_done', 'purge_done'].includes(id)) for (const p of this.pickups) if (p.lockedUntil === id) this.releasePickup(p);
    if (id === 'enter_E') { const amber = this.pickups.find((p) => p.kind === 'card_amber'); if (amber) setTimeout(() => { if (!amber.taken) { this.hud.objective(amber.pos, KEYS.amber.css, 'AMBER KEYCARD'); this.say('spark', 'There — the amber keycard, up on the crane platform. Find a way up.', { priority: 'story', valid: () => !amber.taken && this.player.pos.distanceTo(amber.pos) > 4 }); } }, 4500); }
  }
  /** a locked pickup appears: keycards get the full treatment (rise from the cradle, light burst, banner, marker) */
  private releasePickup(p: Pickup) {
    p.mesh.visible = true;
    const card = p.kind === 'card_cyan' ? 'cyan' : p.kind === 'card_amber' ? 'amber' : null;
    if (!card) { this.fx.flash(p.pos, 0x5fe3f0, 30, 6, 0.4); return; }
    const k = KEYS[card], col = new THREE.Color(k.color);
    p.rise = 1; // animates up out of the cradle in updateWorld
    audio.play('key_release', { pos: p.pos }); audio.duck(-6, 1.5);
    this.fx.flash(p.pos, k.color, 80, 12, 0.8); this.fx.addTrauma(0.2);
    this.fx.sparkBurst(p.pos, { x: 0, y: 1, z: 0 } as THREE.Vector3, 70, k.color, 9);
    for (let i = 0; i < 50; i++) this.fx.glow.spawn(p.pos.clone().add(new THREE.Vector3(rnd(-0.4, 0.4), 0, rnd(-0.4, 0.4))), new THREE.Vector3(rnd(-0.5, 0.5), rnd(3, 9), rnd(-0.5, 0.5)), col, rnd(0.06, 0.14), rnd(0.6, 1.4), -1, 1);
    this.hud.banner(`${k.name} KEYCARD RELEASED`, 'PICK IT UP', card);
    this.hud.objective(p.pos, k.css, `${k.name} KEYCARD`);
  }
  startLockdown() {
    this.flags.add('lockdown_active'); this.lockdownT = 0; audio.setMusicCue('purge');
    audio.play('lockdown_alarm'); this.fx.addTrauma(0.3);
    this.say('halcyon', 'You have been given every opportunity to rest. I am withdrawing that option.');
    this.hud.toast('PURGE PROTOCOL', 3);
    for (const l of this.lamps) if (inBox(l.pos, [-20, -3, -101], [20, 14, -61])) l.def.color = 0xff2b3a;
    this.lampTimer = 0;
  }
  startExit() {
    this.inputEnabled = false; this.stats.end = this.time.now;
    this.lift.start();
  }
  /** the lift has arrived and the screen is black: show the report */
  finishLevel() { if (!this.finished) { this.finished = true; this.onFinish?.(); } }
  /** the foundry's furnace light seeping into the shaft (0 = the shaft's own sodium murk, 1 = furnace-lit) */
  tintAtmosphere(k: number) {
    this.fogTarget.set(0x1a120a).lerp(new THREE.Color(0x3a1806), k);
    this.ambTarget.sky.set(0xffc890).lerp(new THREE.Color(0xff8a40), k); this.ambTarget.k = 0.4 + k * 0.25; this.ambTarget.exposure = 1.05 + k * 0.1;
  }

  // ------------------------------------------------------------------ main update
  update(rawDt: number) {
    const dtReal = Math.min(rawDt, 1 / 20);
    this.time.real += dtReal;
    const control = this.inputEnabled || this.lift.riding; // aboard the lift you can still walk the car and look around
    if (this.started && control) this.player.look(this.input);
    if (this.time.hitstop > 0) { this.time.hitstop -= dtReal; this.render_only(dtReal); return; }
    if (this.time.slowmo > 0) { this.time.slowmo -= dtReal; this.time.scale = T.combat.cryoSlowmo; } else this.time.scale += (1 - this.time.scale) * Math.min(1, dtReal * 10);
    audio.setTimeScale(this.time.scale);
    const dt = dtReal * this.time.scale;
    this.time.now += dt;

    if (this.started) {
      if (control) this.player.update(dt, this.input);
      this.weapons.update(dt, this.input);
    }
    this.physics.world.timestep = Math.max(1 / 240, dt);
    this.physics.step();
    for (const e of this.enemies) if (!e.dead) e.update(dt);
    this.enemies = this.enemies.filter((e) => !e.dead);
    this.projectiles.update(dt);
    this.updateWorld(dt);
    this.updateIntro(dtReal);
    this.updateNarrative(dtReal);
    this.render_only(dtReal);
    this.input.endFrame();
  }
  private render_only(dt: number) {
    this.fx.update(dt * this.time.scale, this.camera);
    this.player.applyCamera(this.camera, 1);
    this.lightWeapons(dt);
    const fw = this.player.forward();
    audio.setListener(this.player.eye(), fw, { x: 0, y: 1, z: 0 });
    audio.updateEmitters(dt);
    this.hud.update(this, dt);
  }

  /** every world light that can fall on your weapon: the lamp pool, the shadowed spots and transient flashes */
  private lightWeapons(dt: number) {
    if (!this.lightSources.length) this.lightSources = [...this.lightPool, ...this.spotPool, ...this.fx.lights.map((l) => l.light)];
    this.viewLight.update(dt, this.camera, this.lightSources, this.hemi, (a, b) => this.physics.los(a, b));
  }

  private updateWorld(dt: number) {
    const p = this.player, eye = p.eye();
    // chain / overclock
    this.chainT -= dt; if (this.chainT <= 0) this.chain = 0;
    this.overclock = Math.max(0, this.overclock - dt);
    // shield decay above 100
    if (p.shield > 0 && p.health + p.shield > 100) p.shield = Math.max(0, p.shield - dt * 2);
    // doors
    for (const d of this.doors) {
      const near = eye.distanceTo(d.base) < 4.6;
      const allowed = this.doorAllowed(d);
      const want = near && allowed ? 1 : 0;
      const prev = d.open;
      d.open += Math.sign(want - d.open) * Math.min(Math.abs(want - d.open), dt * 2.6);
      if (prev === 0 && d.open > 0) audio.play('door_open', { pos: d.base });
      if (near && !allowed && this.time.now - d.warned > 2.5) {
        d.warned = this.time.now; d.denied = 1.2; audio.play('door_locked', { pos: d.base });
        if (d.def.card && !this.cards.has(d.def.card)) this.hud.lockMsg(`${KEYS[d.def.card].name} KEYCARD REQUIRED`, d.def.card);
        else if (this.flags.has('lockdown_active')) this.hud.lockMsg('SEALED — LOCKDOWN IN PROGRESS');
        else if (d.def.lockedUntil) this.hud.lockMsg('SEALED — CLEAR THE AREA FIRST');
      }
      d.denied = Math.max(0, d.denied - dt);
      const red = !allowed, blink = d.denied > 0 && Math.sin(this.time.real * 30) < 0;
      d.lamp.emissive.setHex(red ? 0xff1a20 : 0x30ff70); d.lamp.emissiveIntensity = blink ? 0.2 : red ? 2.6 : 2.2;
      const y = d.base.y + d.open * 3.45;
      d.mesh.position.y = y; d.body.setNextKinematicTranslation({ x: d.base.x, y, z: d.base.z });
      // keep-out is live only while the door is (nearly) shut, and never switches on around a robot already inside it
      const wantBlock = d.open < 0.6;
      if (wantBlock !== d.block.isEnabled()) {
        const inside = wantBlock && this.enemies.some((e) => !e.dead && Math.abs(e.pos.x - d.base.x) < d.blockHalf.x + e.radius && Math.abs(e.center.y - d.base.y) < d.blockHalf.y + e.radius + e.halfH && Math.abs(e.pos.z - d.base.z) < d.blockHalf.z + e.radius);
        if (!inside) d.block.setEnabled(wantBlock);
      }
    }
    // canisters (venting spin, falling drops)
    for (const c of this.canisters) {
      if (c.dead) continue;
      if (c.mesh.userData.fall !== undefined) {
        c.mesh.userData.fall += dt * 14;
        c.mesh.position.y = Math.max(c.mesh.userData.floorY ?? 0, c.mesh.position.y - c.mesh.userData.fall * dt);
        c.pos.y = c.mesh.position.y + 0.6;
        if (c.collider) c.collider.setTranslation({ x: c.pos.x, y: c.pos.y, z: c.pos.z });
        if (c.mesh.position.y <= (c.mesh.userData.floorY ?? 0)) { delete c.mesh.userData.fall; audio.play('land_heavy', { pos: c.pos }); }
      }
      if (c.vent >= 0) {
        c.vent += dt; c.spin += dt * 14;
        c.mesh.rotation.y = c.spin; c.mesh.rotation.z = Math.sin(c.spin) * 0.1;
        this.fx.smoke.spawn(c.pos.clone().add(new THREE.Vector3(0, 0.4, 0)), new THREE.Vector3(Math.cos(c.spin) * 4, 1, Math.sin(c.spin) * 4), new THREE.Color(0.8, 0.92, 1), 0.3, 0.6, 0, 2, 2, 0.5);
        for (const e of this.enemies) if (!e.dead && e.chest.distanceTo(c.pos) < 2) e.applyFrost(dt * 60);
        if (c.vent > 0.9) this.burstCanister(c);
      }
    }
    // pickups
    for (const pk of this.pickups) {
      if (pk.taken || (pk.lockedUntil && !this.flags.has(pk.lockedUntil))) continue;
      pk.age += dt;
      if (pk.drop && pk.vel) {
        pk.vel.y -= 18 * dt; pk.pos.addScaledVector(pk.vel, dt);
        const h = this.physics.ray(pk.pos.clone().add(new THREE.Vector3(0, 0.3, 0)), new THREE.Vector3(0, -1, 0), 0.5, (0xffff << 16) | 1);
        if (h && pk.vel.y < 0) { pk.pos.y = h.point.y + 0.25; pk.vel.multiplyScalar(0.4); pk.vel.y = Math.abs(pk.vel.y) > 1 ? -pk.vel.y * 0.4 : 0; if (pk.vel.length() < 0.5) { pk.vel = undefined; pk.baseY = pk.pos.y; } }
      }
      const d = pk.pos.distanceTo(p.pos.clone().add(new THREE.Vector3(0, 0.9, 0)));
      const magnet = pk.drop || pk.kind === 'health' || pk.kind === 'cells';
      if (magnet && d < T.combat.magnetRadius && pk.age > 0.4 && !p.dead && this.canCollect(pk)) {
        pk.vel = undefined;
        pk.pos.lerp(p.pos.clone().add(new THREE.Vector3(0, 1, 0)), Math.min(1, dt * (14 / Math.max(0.5, d))));
      }
      if (d < (pk.drop ? 1.3 : 2.0) && !p.dead) { if (this.collectPickup(pk)) { pk.taken = true; pk.mesh.removeFromParent(); if (pk.flag === 'S2') this.say('spark', 'Prototype hardware. Somebody hid this on purpose.', { priority: 'chatter' }); continue; } }
      pk.mesh.position.copy(pk.pos);
      if (!pk.vel) pk.mesh.position.y = pk.baseY + Math.sin(this.time.now * 2.5 + pk.pos.x) * 0.08;
      if (pk.rise) { pk.rise = Math.max(0, pk.rise - dt * 0.9); const e = pk.rise * pk.rise; pk.mesh.position.y -= e * 0.7; pk.mesh.scale.setScalar(1 - e * 0.6); pk.mesh.rotation.y += dt * 12 * e; }
      pk.mesh.rotation.y += dt * (pk.mesh.userData.weapon ? 0.8 : 2.2);
      if (pk.drop && pk.age > 30) { pk.taken = true; pk.mesh.removeFromParent(); }
    }
    this.pickups = this.pickups.filter((x) => !x.taken);
    // triggers, zones, lifts, pits, ice
    for (const t of this.level.triggers) if (inBox(p.pos, t.min, t.max)) this.emit(t.id);
    const z = this.level.zones.find((zz) => inBox(p.pos, zz.min, zz.max, 0.2));
    if (z && z !== this.zone) {
      this.zone = z;
      audio.setReverb(z.reverb);
      if (!this.flags.has('lockdown_active') && !this.coreArray.userData.dim) audio.setMusicCue(({ A: 'cryobay', B: 'thaw', C: 'atrium', D: 'ward', E: 'cold', G: 'lift' } as const)[z.id as 'A'] ?? 'cryobay');
      this.fogTarget.set(z.fog); this.fogDensityTarget = z.fogDensity;
      this.ambTarget.sky.set(z.sky ?? 0x8fa6c0); this.ambTarget.ground.set(z.ground ?? 0x1a1612); this.ambTarget.k = z.amb ?? 0.35; this.ambTarget.exposure = z.exposure;
      if (!this.flags.has('zone:' + z.id)) { this.flags.add('zone:' + z.id); if (z.id !== 'A') this.hud.zone(z.name); }
      if (!this.flags.has('lockdown_active') || z.id === 'C') { this.checkpoint.pos.copy(v3(z.checkpoint)); this.checkpoint.yaw = z.yaw; }
    }
    (this.scene.fog as THREE.FogExp2).color.lerp(this.fogTarget, Math.min(1, dt * 1.5));
    const fog = this.scene.fog as THREE.FogExp2; fog.density += (this.fogDensityTarget - fog.density) * Math.min(1, dt * 1.5);
    (this.scene.background as THREE.Color).copy(fog.color).multiplyScalar(0.3);
    const ka = Math.min(1, dt * 1.2);
    this.hemi.color.lerp(this.ambTarget.sky, ka); this.hemi.groundColor.lerp(this.ambTarget.ground, ka); this.hemi.intensity += (this.ambTarget.k - this.hemi.intensity) * ka;
    this.exposure += (this.ambTarget.exposure - this.exposure) * ka; this.post.setExposure(this.exposure);
    // Grav-Lifts: standing on the pad, or touching down on it with a jump already queued (which bounces you off the
    // same frame you land, so 'grounded' alone would miss it)
    const touched = p.grounded || this.time.now - p.landedAt < 0.15;
    for (const l of this.level.lifts) if (touched && !p.launched && Math.hypot(p.pos.x - l.from[0], p.pos.z - l.from[2]) < 1.2 && Math.abs(p.pos.y - l.from[1]) < 0.6) {
      p.launch(v3(l.to));
      this.fx.sparkBurst(p.pos, { x: 0, y: 1, z: 0 } as THREE.Vector3, 20, 0x5fe3f0, 6);
      for (let i = 0; i < 20; i++) this.fx.glow.spawn(p.pos.clone().add(new THREE.Vector3(rnd(-0.8, 0.8), 0.1, rnd(-0.8, 0.8))), new THREE.Vector3(0, rnd(6, 12), 0), new THREE.Color(0x5fe3f0), 0.1, 0.5, 0, 1);
    }
    for (const pit of this.level.pits) if (inBox(p.pos, pit.min, pit.max) && !p.dead) {
      p.damage(15); p.teleport(v3(pit.respawn), 0);
      if (!this.flags.has('pit_hint')) { this.flags.add('pit_hint'); this.say('spark', 'Your suit has thrusters. SHIFT to dash — jump, then dash across.', { priority: 'urgent', maxWait: 5, valid: () => !this.flags.has('did_dash') }); }
    }
    p.onIce = this.level.iceFloors.some((f) => inBox(p.pos, f.min, f.max));
    if (p.pos.y < -30 && !p.dead) p.teleport(this.checkpoint.pos, this.checkpoint.yaw);
    // waves
    this.superviseWaves(dt);
    for (const w of this.waves) {
      if (w.idx < 0 || w.done) continue;
      if (w.alive.size === 0) {
        w.delay -= dt;
        if (w.delay <= 0) {
          if (w.idx >= w.def.waves.length) { w.done = true; if (w.def.onDone) this.emit(w.def.onDone); continue; }
          if (w.stages.length) for (const e of w.stages[w.idx]) { if (e.dead) continue; e.hold = false; w.alive.add(e); e.alert(); }
          else for (const s of w.def.waves[w.idx]) this.spawnEnemy(s.type, v3(s.pos), true, w);
          w.idx++; w.delay = 1.6;
          if (w.def.id === 'purge' && w.idx === 2) this.dropCanister();
        }
      }
    }
    // lockdown visuals
    if (this.flags.has('lockdown_active')) {
      this.lockdownT += dt;
      if (this.lockdownT > 2.5 && !this.flags.has('ev:lockdown_go')) this.emit('lockdown_go');
    }
    // core array
    const ca = this.coreArray;
    ca.rotation.y += dt * (this.flags.has('lockdown_active') ? 0.6 : 0.08);
    (ca.userData.core as THREE.Mesh).rotation.x += dt * 0.5;
    const cm = ca.userData.mat as THREE.MeshBasicMaterial;
    const target = ca.userData.dim ? new THREE.Color(0x30406a) : this.flags.has('lockdown_active') ? new THREE.Color(0xff2b3a).multiplyScalar(1.3) : new THREE.Color(0xa9c7ff).multiplyScalar(0.85);
    cm.color.lerp(target, Math.min(1, dt * 2));
    for (const sc of this.screens) { sc.update(dt, this.flags.has('lockdown_active')); sc.track?.(p.pos); }
    if (ca.userData.dim && Math.random() < dt * 3) cm.color.multiplyScalar(Math.random() < 0.5 ? 0.2 : 2);
    // lamps -> pooled lights (stable slots + crossfades: see updateLightPool)
    this.updateLightPool(dt, eye);
    // spark companion
    const right = new THREE.Vector3(Math.cos(this.player.yaw), 0, -Math.sin(this.player.yaw));
    const fwd = new THREE.Vector3(-Math.sin(this.player.yaw), 0, -Math.cos(this.player.yaw));
    const st = eye.clone().addScaledVector(right, 1.25).addScaledVector(fwd, 1.5).add(new THREE.Vector3(0, 0.55 + Math.sin(this.time.now * 2) * 0.06, 0));
    if (this.physics.los(eye, st)) this.spark.position.lerp(st, Math.min(1, dt * 4)); else this.spark.position.lerp(eye.clone().add(new THREE.Vector3(0, 0.4, 0)), Math.min(1, dt * 6));
    this.spark.lookAt(this.spark.position.clone().add(fwd));
    this.sparkEye.emissiveIntensity = 3 + (this.dialogue.speaking === 'spark' ? Math.abs(Math.sin(this.time.real * 18)) * 6 : 0);
    // music intensity
    let threat = 0;
    for (const e of this.enemies) if (e.alerted && !e.dead && e.pos.distanceTo(p.pos) < 35) threat += e.type === 'wasp' ? 0.18 : e.type === 'prime' ? 1 : 0.3;
    let want = Math.min(0.75, threat) + Math.min(0.2, this.chain * 0.04);
    if (this.flags.has('lockdown_active')) want = Math.max(want, 0.85);
    if (!this.flags.has('awake')) want = 0;
    this.musicIntensity += (want - this.musicIntensity) * Math.min(1, dt * (want > this.musicIntensity ? 2 : 0.25));
    audio.setMusicIntensity(this.musicIntensity);
    // the Spire Lift: idle at the bottom, or carrying you up the shaft at the end
    this.lift.update(dt);
    // death
    if (this.podWindow && !this.flags.has('awake')) {
      this.podWindow.update(dt);
      const n = Math.floor(this.time.now / 3.2); if (n !== this.breathN) { this.breathN = n; if (this.started) audio.play('exhale', { volume: 0.22, bypass: true }); }
    }
    if (p.dead) { this.deathT -= dt / Math.max(0.2, this.time.scale); if (this.deathT <= 0) this.respawn(); }
  }
  private fogDensityTarget = 0.03;

  // ------------------------------------------------------------------ light pool
  // ~40 lamps share 10 point lights (+4 shadow-casting spots). A lamp keeps its slot while it stays relevant (hysteresis),
  // leaving lamps fade out, arriving lamps fade in, so the nearest-lamp ranking churning (doorways!) never pops light.
  // Each lamp also runs its fixture's flicker pattern, which drives the light, the glowing tube and any beam together.
  /** title screen: the station is already alive behind the menu (fixtures hum and flicker) */
  idle(dt: number) { this.time.real += dt; this.updateLightPool(dt, this.player.eye()); }
  private updateLightPool(dt: number, eye: THREE.Vector3) {
    const t = this.time.real;
    for (const l of this.lamps) {
      l.level = l.on ? flickerLevel(l.def.flicker ?? 'steady', t, l.def.seed ?? 0) : 0;
      if (l.mat) l.mat.emissiveIntensity = l.matK * Math.max(0.03, l.level);
      if (l.beam) { const m = l.beam.material as THREE.ShaderMaterial; m.uniforms.strength.value = l.beam.userData.base * l.level; m.uniforms.time.value = t; m.uniforms.color.value.set(l.def.color); }
      if (l.motes) { const m = l.motes.material as THREE.ShaderMaterial; m.uniforms.strength.value = l.level; m.uniforms.time.value = t; m.uniforms.color.value.set(l.def.color); }
    }
    this.lampTimer -= dt;
    if (this.lampTimer <= 0) {
      this.lampTimer = 0.15;
      this.assignSlots(this.slots, this.lamps.filter((l) => l.on && !l.def.spot), eye);
      this.assignSlots(this.spotSlots, this.lamps.filter((l) => l.on && l.def.spot), eye);
    }
    const lockPulse = this.flags.has('lockdown_active') ? 0.55 + 0.45 * Math.sin(this.time.now * 6) : 1;
    const drive = (s: Slot, light: THREE.PointLight | THREE.SpotLight) => {
      if (!s.lamp) { light.intensity = 0; return; }
      s.w = s.leaving ? Math.max(0, s.w - dt / 0.35) : Math.min(1, s.w + dt / 0.35);
      const d = s.lamp.def;
      light.position.copy(s.lamp.pos); light.color.set(d.color); light.distance = d.dist * 1.4;
      const red = light.color.r > 0.9 && light.color.g < 0.3;
      light.intensity = (red && lockPulse < 1 ? 30 * lockPulse : d.intensity * s.lamp.level) * s.w * s.w * (3 - 2 * s.w);
      if (light instanceof THREE.SpotLight && d.spot) {
        light.angle = d.spot.angle; light.distance = d.spot.len * 1.5;
        light.target.position.set(s.lamp.pos.x + d.spot.dir[0], s.lamp.pos.y + d.spot.dir[1], s.lamp.pos.z + d.spot.dir[2]);
      }
      if (s.leaving && s.w <= 0) { s.lamp = null; s.leaving = false; light.intensity = 0; }
    };
    this.slots.forEach((s, i) => drive(s, this.lightPool[i]));
    this.spotSlots.forEach((s, i) => drive(s, this.spotPool[i]));
  }
  private assignSlots(slots: Slot[], lamps: Lamp[], eye: THREE.Vector3) {
    const held = new Set(slots.filter((s) => s.lamp && !s.leaving).map((s) => s.lamp));
    const score = (l: Lamp) => l.pos.distanceTo(eye) - l.def.dist * 0.5 - (held.has(l) ? 4 : 0); // incumbents get a 4 m head start
    const want = lamps.sort((a, b) => score(a) - score(b)).slice(0, slots.length);
    const wantSet = new Set(want);
    for (const s of slots) if (s.lamp && (!wantSet.has(s.lamp) || !s.lamp.on)) s.leaving = true;
    const shown = new Set(slots.filter((s) => s.lamp && !s.leaving).map((s) => s.lamp));
    for (const l of want) {
      if (shown.has(l)) continue;
      const free = slots.find((s) => !s.lamp) ?? slots.filter((s) => s.leaving).sort((a, b) => a.w - b.w)[0];
      if (!free) break;
      if (free.lamp && free.w > 0.05) continue; // wait for it to finish fading before reusing the slot
      free.lamp = l; free.w = 0; free.leaving = false;
    }
  }

  // ------------------------------------------------------------------ director watchdog
  // A wave only advances when every robot in it is dead, so one robot wedged in geometry, knocked out of the arena,
  // or hovering somewhere unreachable used to stall the fight forever (lockdown softlock). The director now
  // (1) drops stale entries, (2) relocates any wave robot that has been out of the player's sight too long back to one of
  // its wave's own spawn points that the player can see, and (3) hands the HUD a hostile count + straggler markers.
  private watchT = 0;
  private superviseWaves(dt: number) {
    this.watchT -= dt;
    const check = this.watchT <= 0;
    if (check) this.watchT = 0.25;
    const eye = this.player.eye();
    let remaining = 0, active = false;
    const live: Enemy[] = [];
    for (const w of this.waves) {
      if (w.idx < 0 || w.done) continue;
      active = true;
      for (const e of [...w.alive]) if (e.dead || !this.enemies.includes(e)) w.alive.delete(e);
      remaining += w.alive.size;
      // robots still to come in later stages count too, so the number never lies
      for (let i = w.idx; i < w.def.waves.length; i++) remaining += w.stages.length ? w.stages[i].filter((e) => !e.dead).length : w.def.waves[i].length;
      for (const e of w.alive) live.push(e);
      if (!check || this.player.dead) continue;
      const stragglers = w.alive.size <= 2;
      for (const e of w.alive) {
        const lost = !Number.isFinite(e.pos.x + e.pos.y + e.pos.z) || e.pos.y < -20;
        const seen = !lost && e.pos.distanceTo(this.player.pos) < 45 && this.physics.los(e.chest, eye);
        e.unseen = seen ? 0 : e.unseen + 0.25;
        if (lost || e.unseen > (stragglers ? 5 : 9)) {
          const spot = this.recoverySpot(w, e, 6);
          if (spot) {
            e.warp(spot); e.alert();
            this.fx.sparkBurst(e.chest, { x: 0, y: -1, z: 0 } as THREE.Vector3, 20, 0xa9c7ff, 5);
            this.fx.flash(e.chest, 0xa9c7ff, 15, 6, 0.2);
            audio.play(e.type === 'wasp' ? 'drone_alert' : 'enemy_alert', { pos: e.chest, volume: 0.8 });
          }
        }
      }
    }
    this.hud.hostiles(active ? remaining : -1, remaining > 0 && remaining <= 3 ? live : []);
  }
  /** a spawn point from this robot's own wave (known-valid, inside the arena), preferring ones the player can see at fighting range */
  recoverySpot(w: WaveRun, e: Enemy, minDist: number): THREE.Vector3 | null {
    const flying = e.type === 'wasp';
    const pts = w.def.waves.flat().filter((s) => (s.type === 'wasp') === flying).map((s) => v3(s.pos));
    if (!pts.length) return null;
    const eye = this.player.eye();
    const score = (p: THREE.Vector3) => {
      const d = p.distanceTo(this.player.pos);
      const c = p.clone().add(new THREE.Vector3(0, e.centerY + 0.2, 0));
      return (d < minDist ? 50 : 0) + Math.abs(d - 12) + (this.physics.los(c, eye) ? 0 : 30);
    };
    return pts.sort((a, b) => score(a) - score(b))[0];
  }

  private updateNarrative(dt: number) {
    this.hud.commsLog(this.input.down('Tab'));
    this.dialogue.pace = this.settings.pace;
    this.dialogue.update(dt);
  }

  grade() {
    const t = this.stats.end - this.stats.start, par = 6 * 60;
    let score = 0;
    score += Math.min(30, this.stats.kills * 0.7);
    score += this.stats.secrets.size * 6;
    score += Math.min(15, this.stats.cryo * 2);
    score += Math.min(10, this.stats.bestChain);
    score += t < par ? 15 : Math.max(0, 15 - (t - par) / 20);
    score -= this.stats.deaths * 4;
    return score >= 70 ? 'S' : score >= 55 ? 'A' : score >= 40 ? 'B' : score >= 25 ? 'C' : 'D';
  }
}
