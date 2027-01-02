import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import * as THREE from 'three';
import { CellMesh, reaches } from '../render/tiers';
import { CREW_LEVELS } from './crew-staff';
import { fits } from './level-bake';
import type { LevelCrew } from './level-crew';
import { doorLeaf, doorPlace } from '../render/door-leaf';
import { breathe } from '../levels/kit/pulse';
import { buildSpark, buildCanister, buildColdCanister, buildLampHousing } from '../render/props';
import { buildScreen, type Screen, type ScreenWorld } from '../render/screens';
import { flickerLevel, buildBeam, buildMotes } from '../render/lighting';
import { PodWindow } from '../render/podwindow';
import { ensureMaterials } from '../render/materials';
import { RING, ringMaps } from '../render/materials/ring';
import { ROBOT_SKINS } from '../render/robot-skins';
import { ViewLight } from '../render/viewlight';
import { Foliage } from '../render/foliage';
import { castFrom, castShadows } from '../render/lampshadows';
import { MovingShadows } from '../render/moving-shadows';
import { WaterEffects } from '../render/water';
import { T, type Difficulty } from '../tuning';
import { Physics, RAPIER, Q_WORLD, G_ENEMY_BLOCK, G_ENEMY_PART, G_WORLD, GROUP, PLAYER_CENTER } from './physics';
import { FX } from './fx';
import { Player, Input, STILL } from './player';
import { Focus } from './focus';
import { HandGear } from './hand-gear';
import { Weapons, WEAPON_NAMES, type WeaponId } from './weapons';
import { Projectiles } from './projectiles';
import { doorFunnel, segSegClosest } from './assist';
import { KEYS, keyLabel } from './keys';
import { healthPickup, ammoPickup, batchableDrop, cardPickup, CARD_SHADOW, LOOT_SHADOWS, DropModels, restingWeapon, shellsPickup, coolantPickup, halo } from './pickups';
import { Enemy, Wasp, Bulwark, Strider, RobotKit, FALL_LIMIT, type DamageInfo, type EnemyType } from './enemies';
import { Prime } from './prime';
import { Harvester } from './harvester';
import { Eel } from './eel';
import { Pollinators } from './pollinators';
import { Attendant } from './attendant';
import { Porter } from './porter';
import { Crawler } from './crawler';
import { Torch } from './torch';
import { Hauler, slag } from './hauler';
import { Titan } from './titan';
import { LevelBuilder, doorZones, insidePoly, zoneFor, type DoorDef, type OpeningDef, type LevelData, type Zone, type V3, type Card } from './level';
import type { LevelDef, LevelScript, Loadout } from '../levels/types';
import { Dialogue, type LineOpts, type Speaker } from './dialogue';
import { Guide, type GuideOpts, type GuideHandle, type GuideLine } from './guided';
import { doorSound } from './door-sound';
import { Restraint } from './control';
import { walkingInto } from './door-intent';
import { StationHeat } from './heat';
import { COOLANT } from './coolant';
import { HeatDirector } from './heat-director';
import { gradeLetter, gradeScore } from './reinforce';
import { HullTicks, type HullTick } from './hullticks';
import { Sleepers } from './sleepers';
import { audio } from '../audio';
import type { Mover } from '../audio/emitters';
import { LevelSound } from './sound-world';
import { voice } from '../audio/voice';
import type { Hud } from '../ui/hud';
import type { Post } from '../render/post';

/** every robot the Director can field. New types register here (constructor takes the Game) */
export const ENEMY_TYPES: Partial<Record<EnemyType, (g: Game) => Enemy>> = {
  wasp: (g) => new Wasp(g), bulwark: (g) => new Bulwark(g), strider: (g) => new Strider(g), prime: (g) => new Prime(g),
  harvester: (g) => new Harvester(g), eel: (g) => new Eel(g), pollinator: (g) => new Pollinators(g),
  attendant: (g) => new Attendant(g),
  porter: (g) => new Porter(g),
  crawler: (g) => new Crawler(g), torch: (g) => new Torch(g), hauler: (g) => new Hauler(g), titan: (g) => new Titan(g),
};
const v3 = (a: V3) => new THREE.Vector3(a[0], a[1], a[2]);
const rnd = (a: number, b: number) => a + Math.random() * (b - a);
const _sightFrom = new THREE.Vector3(), _sightTo = new THREE.Vector3(), _corners = [0, 1, 2, 3].map(() => new THREE.Vector3()), _wedges: THREE.Plane[][] = [];
const _q0 = new THREE.Vector3(), _q1 = new THREE.Vector3();
const DOWN = new THREE.Vector3(0, -1, 0);
const inBox = (p: THREE.Vector3, min: V3, max: V3, pad = 0) => p.x >= min[0] - pad && p.x <= max[0] + pad && p.y >= min[1] - pad && p.y <= max[1] + pad && p.z >= min[2] - pad && p.z <= max[2] + pad;

export interface Door { zones?: string[]; def: LevelData['doors'][0]; mesh: THREE.Group; body: RAPIER.RigidBody; open: number; base: THREE.Vector3; warned: number; lamp: THREE.MeshStandardMaterial; denied: number; block: RAPIER.Collider; blockHalf: THREE.Vector3; /** falling speed while a bulkhead drops shut */ slam?: number }
interface Fract { def: LevelData['fracts'][0]; mesh: THREE.Object3D; collider: RAPIER.Collider; hp: number; broken: boolean }
export interface Canister { mesh: THREE.Group; collider: RAPIER.Collider | null; pos: THREE.Vector3; vent: number; dead: boolean; spin: number; drop?: CanisterDrop }
/** a canister on its way down (Game.dropCanister): falling onto a marked spot, or glancing off whoever stood on it */
interface CanisterDrop { v: number; floorY: number; marker: THREE.Mesh; age: number; hop?: { from: THREE.Vector3; to: THREE.Vector3; t: number; spin: number } }
const CANISTER_HALF = new THREE.Vector3(0.3, 0.6, 0.3);
export interface Pickup { rise?: number; kind: string; mesh: THREE.Object3D; pos: THREE.Vector3; amount: number; lockedUntil?: string; flag?: string; taken: boolean; drop: boolean; vel?: THREE.Vector3; age: number; baseY: number; racked?: boolean }
export interface Lamp {
  def: LevelData['lamps'][0]; pos: THREE.Vector3; on: boolean; mesh?: THREE.Mesh; level: number; mat?: THREE.MeshStandardMaterial; matK: number; beam?: THREE.Mesh; motes?: THREE.Points;
  /** the supply to this fixture, 0..1, on top of its flicker (a brownout, a breaker): 1 normally */
  gain: number;
  /** lights something a story beat is about: always gets one of the pooled lights, however far off it is */
  key?: boolean;
  zone?: string;
  /** a fixture hanging free from a mount (a high-bay on its drop rod): the piece that swings, and where it pivots */
  hang?: { pivot: THREE.Object3D; mount: THREE.Vector3; pos0: THREE.Vector3; dir0: THREE.Vector3; beamQ0?: THREE.Quaternion; beamP0?: THREE.Vector3 };
  /** swinging this frame: its shadow is redrawn every frame rather than in turn */
  moving?: boolean;
}
type Slot = { lamp: Lamp | null; w: number; leaving: boolean };
/** stages: robots pre-placed in the room at load (visible before the fight); empty for scripted waves that arrive mid-event (lockdown) */
interface WaveRun { def: LevelData['waves'][0]; idx: number; alive: Set<Enemy>; delay: number; done: boolean; stages: Enemy[][]; stall: number }

export type { Speaker };

/** How often `Game.init` waits for `pace`, besides once a section. */
export const INIT_STEPS = 14;
const CLIMB_UP = Object.assign(Object.create(STILL) as Input, { forward: 1 });

export class Game {
  /** Metres per second while a guide owns an existing grip. Never walk forward off the ladder. */
  guidedClimb = 0;
  handGear!: HandGear;
  foliage?: Foliage;
  private readonly foliageView = new THREE.Vector3();
  private waterEffects?: WaterEffects;
  /** HALCYON sends more: squads earned by running hot, through the level's ports (heat-director.ts) */
  director!: HeatDirector;
  scene = new THREE.Scene();
  readonly movingShadows = new MovingShadows(this.scene);
  camera = new THREE.PerspectiveCamera(T.player.fov, innerWidth / innerHeight, 0.03, 400);
  vmScene = new THREE.Scene();
  vmCam = new THREE.PerspectiveCamera(62, innerWidth / innerHeight, 0.01, 10);
  vmLight = new THREE.PointLight(0xffffff, 0, 3, 2);
  viewLight!: ViewLight;
  private lightSources: (THREE.PointLight | THREE.SpotLight)[] = [];
  physics = new Physics();
  fx!: FX; kit!: RobotKit; player!: Player; weapons!: Weapons; projectiles!: Projectiles; enemyCC!: RAPIER.KinematicCharacterController;
  flightCC!: RAPIER.KinematicCharacterController;
  input: Input; hud: Hud; post!: Post;
  mats!: Record<string, THREE.Material>;
  /** the level being played, and its story script */
  def: LevelDef; script: LevelScript;
  /** the level's built data (zones, doors, waves...) */
  level!: LevelData;
  enemies: Enemy[] = [];
  /** robots and shots heard in motion, gathered each frame */
  private movers: Mover[] = [];
  difficulty: Difficulty = 'veteran';
  get diff() { return T.difficulty[this.difficulty]; }
  settings = { sensitivity: T.player.sensitivity, fov: T.player.fov, shake: 1, invertY: false, bob: 1, doorAssist: true, pace: 1 };
  time = { now: 0, real: 0, scale: 1, slowmo: 0, hitstop: 0 };
  stats = { kills: 0, squadKills: 0, cryo: 0, secrets: new Set<string>(), bestChain: 0, damageTaken: 0, shots: 0, start: 0, end: 0, deaths: 0 };
  flags = new Set<string>();
  cards = new Set<Card>();
  chain = 0; chainT = 0; overclock = 0;
  started = false;
  finished = false;
  /** what building the level cost (dev: __cryo.game.buildStats) */
  buildStats = { coplanar: { moved: 0, ms: 0, baked: false } };
  /** what the build worked out about this level's geometry (level-bake.ts), and the workers making it; set before init */
  bake: LevelBuilder['bake']; crew: LevelCrew | null = null;
  /** `init` waits for this between its steps, INIT_STEPS of them and one for each of the level's sections, so that a loading page can draw. */
  pace: () => Promise<void> = async () => {};
  /** another of the crew's meshes is in the level */
  filled: () => void = () => {};
  /** the static geometry is all there */
  standing: Promise<void> = Promise.resolve();
  doors: Door[] = []; fracts: Fract[] = []; canisters: Canister[] = []; pickups: Pickup[] = []; lamps: Lamp[] = []; waves: WaveRun[] = [];
  private dropModels!: DropModels;
  lightPool: THREE.PointLight[] = [];
  /** cone lights for high-bays and floods: fewer, and they cast shadows */
  spotPool: THREE.SpotLight[] = [];
  /** which lamp each pooled light is showing, and its fade weight */
  private slots: Slot[] = [];
  private spotSlots: Slot[] = [];
  private builder!: LevelBuilder;
  screens: Screen[] = [];
  /** shared drawing for live screens (all of a deck's HULL ΔT panels draw once): built with the level, freed with it */
  screenFeeds = new Map<string, unknown>();
  /** what live screens read each frame */
  private screenWorld: ScreenWorld | null = null;
  private _pv = new THREE.Matrix4();
  zone: Zone | null = null; checkpoint = { pos: new THREE.Vector3(), yaw: 0 };
  spark!: THREE.Group; sparkEye!: THREE.MeshStandardMaterial;
  musicIntensity = 0;
  /** torn down: the next level has replaced this one */
  disposed = false;
  private lampTimer = 0;
  private deathT = 0;
  /** delayed actions on the game clock: they pause with the game and die with the level (never setTimeout) */
  private timers: { t: number; fn: () => void }[] = [];
  /** who says what, when, and whether it is still worth saying (see dialogue.ts) */
  dialogue = new Dialogue({
    start: (l) => {
      this.hud.subtitle(l); this.hud.logLine(l.who, l.text);
      if (l.who !== 'player' && l.opts.cue !== false) audio.play(l.who === 'halcyon' ? 'halcyon_voice' : 'spark_chirp', { volume: 0.6 });
      return l.who !== 'briggs' && l.who !== 'officer' && voice.speak(l.who, l.text, l.opts.volume);
    },
    end: (_l, cut) => { if (cut) voice.stop(); this.hud.subtitle(null); },
    voiceBusy: () => voice.busy,
  });
  /** station heat: how visible Aegis-9 is from orbit (heat.ts; not the weapon's Heat). Hidden in Level 1: only the HULL ΔT screens show it */
  stationHeat = new StationHeat();
  /** the hull's metal ticking as the station heat changes: heard, never shown (hullticks.ts) */
  hullTicks = new HullTicks();
  /** the count: everyone aboard, pod by pod (sleepers.ts). The sleeper board and the vault's other screens draw it;
   *  a level script changes it (`lose(712)` at the strike, `sleep()` at the ending). Survives a respawn */
  sleepers = new Sleepers();
  /** who is holding back which of the player's abilities (move / look / act): see control.ts */
  restraint = new Restraint();
  /** guided moments: the game takes the camera for a line that only makes sense looking at something (guided.ts) */
  focus = new Focus();
  guide = new Guide({
    eye: () => this.player.eye(),
    view: () => ({ yaw: this.player.yaw, pitch: this.player.pitch }),
    alive: () => !this.player.dead,
    say: (group, lines) => { for (const l of lines) this.dialogue.say(l.who, l.text, { priority: 'story', group, after: l.after, pause: l.pause, onStart: l.onStart }); },
    pending: (group) => this.dialogue.pending(group),
    cut: (group) => this.dialogue.cut(group),
    cue: (kind) => {
      if (kind === 'in') { audio.play('cine_in', { bypass: true }); for (const e of this.enemies) e.releaseToken(); } // grace starts now
      if (kind === 'skip') audio.play('cine_skip', { bypass: true });
    },
  });
  /** zone ambience: sky/ground fill and exposure ease toward the current zone's (bright med-deck, warm atrium...) */
  private hemi = new THREE.HemisphereLight(0x8fa6c0, 0x1a1612, 0.35);
  private ambTarget = { sky: new THREE.Color(0x8fa6c0), ground: new THREE.Color(0x1a1612), k: 0.35, exposure: 1, rich: 0 };
  private exposure = 1; private rich = 0;
  /** 0..1: something huge is over you, between you and the lamps. Set it each frame; it lifts by itself */
  shade = 0;
  /** the station's power to the room you're in, 0..1: a brownout takes the ambient fill down with the fixtures */
  mains = 1;
  private hemiK = 0.35;
  private fogColor = new THREE.Color(0x0c1824); private fogTarget = new THREE.Color(0x0c1824); private fogDensity = 0.03;
  onFinish?: () => void;
  onHeatReadoutUnlocked?: () => void;

  constructor(input: Input, hud: Hud, def: LevelDef) { this.input = input; this.hud = hud; this.def = def; this.sleepers.clock = () => this.stationHeat.t; this.script = def.script(this); }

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
    this.flightCC = this.physics.world.createCharacterController(0.045);
    // level
    const b = new LevelBuilder(this.physics); b.level = this.def.id; b.bake = this.bake; b.crewed = CREW_LEVELS.includes(this.def.id);
    let clock = performance.now(); const took = (what: string) => { performance.measure(`load: · ${what}`, { start: clock }); clock = performance.now(); };
    const bySections = this.def.buildBySections;
    if (bySections) for (const _ of bySections.run(b)) await this.pace(); else this.def.build(b);
    took('build'); await this.pace();
    const names = b.materialNames(), ring = names.some((n) => n.startsWith(RING)) ? ringMaps(renderer) : null; // decodes while the level builds
    ensureMaterials(mats, names);
    // every robot this level fields wears a unique skin baked once a session: bake them now, not at a wave's first spawn
    const fielded = new Set<string>([...b.data.waves.flatMap((w) => w.waves.flat().map((sp) => sp.type)), ...b.data.dormant.map((d) => d.type), ...(b.data.reinforce?.squads.flatMap((q) => q.units) ?? [])]);
    for (const t of fielded) (ROBOT_SKINS as Record<string, { materials(): unknown } | undefined>)[t]?.materials();
    took('materials'); await this.pace(); this.level = b.data;
    let built: THREE.Group;
    if (this.crew && fits(this.bake!.from, b.staticPieces())) {
      built = b.frame(mats, this.crew.lots(this.bake!.from));
      this.standing = Promise.all([this.crew.fill([...built.children], () => this.filled()), ring?.ready]).then(() => {});
      this.standing.catch(() => {}); // (whoever waits for it hears of it)
    } else { this.crew?.dismiss(); built = b.build(mats); await ring?.ready; }
    took('frame'); this.scene.add(built); this.buildStats = { coplanar: b.coplanar };
    if (b.coplanar.ms) performance.measure(b.coplanar.baked ? 'load:planes known' : 'load:planes searched for', { start: performance.now() - b.coplanar.ms, duration: b.coplanar.ms });
    await this.pace();
    this.zoneMeshes = built.children.filter((o) => o.userData.zone !== undefined);
    const water = this.level.water;
    if (water.tanks.length || water.flows.length || water.panes.length) {
      this.waterEffects = new WaterEffects(this.scene, water, (root, at) => this.tagZone(root, at),
        (point) => audio.play('drip', { pos: point, volume: 0.7 }));
    }
    for (const { object, at } of this.level.live) {
      // A moving mesh can wear one of the level's own materials by name: they don't exist until the level is built.
      object.traverse((o) => { if (o instanceof THREE.Mesh && o.userData.mat) o.material = this.mats[o.userData.mat]; });
      this.scene.add(object); this.tagZone(object, v3(at), true);
    }
    await this.pace();
    if (this.level.foliage.length) {
      this.foliage = new Foliage(this.scene, this.level.foliage, (root, at) => this.tagZone(root, at),
        (point) => this.physics.ray(point, DOWN, 12, Q_WORLD)?.point.y ?? point.y - 12,
        (point, thickness) => audio.play('foliage_snap', { pos: point, volume: Math.min(0.85, 0.38 + thickness * 4), pitch: 1.16 - Math.min(0.43, thickness * 3) }));
    }
    this.builder = b; await this.pace();
    for (let i = 0; i < 10; i++) { const l = new THREE.PointLight(0xffffff, 0, 10, 2); if (renderer.shadowMap.enabled) castFrom(l); this.scene.add(l); this.lightPool.push(l); }
    for (let i = 0; i < 4; i++) {
      const l = new THREE.SpotLight(0xffffff, 0, 20, 0.5, 0.55, 2);
      l.castShadow = renderer.shadowMap.enabled; l.shadow.mapSize.set(512, 512); l.shadow.bias = -0.0004; l.shadow.normalBias = 0.03; l.shadow.camera.near = 0.3;
      l.shadow.autoUpdate = false; // refreshed round-robin in updateLightPool
      this.scene.add(l, l.target); this.spotPool.push(l);
    }
    this.slots = this.lightPool.map(() => ({ lamp: null, w: 0, leaving: false }));
    this.spotSlots = this.spotPool.map(() => ({ lamp: null, w: 0, leaving: false }));
    for (const def of this.level.lamps) this.addLamp(def);
    for (const p of b.pendants) this.addPendant(p);
    for (const def of this.level.screens) { const sc = buildScreen(def, this.screenFeeds, this.sleepers); this.scene.add(sc.root); this.screens.push(sc);
      // It belongs to the room it faces, whichever side of a wall it hangs on.
      this.tagZone(sc.root, sc.root.getWorldPosition(new THREE.Vector3()).addScaledVector(sc.root.getWorldDirection(new THREE.Vector3()), 0.8), true);
    }
    await this.pace();
    for (const d of this.level.doors) this.addDoor(d);
    await this.pace();
    this.handGear = new HandGear(this, this.level.handGear, mats);
    this.director = new HeatDirector(this, this.level.squadPorts, this.level.reinforce, mats);
    await this.pace();
    for (const f of this.level.fracts) this.addFract(f);
    await this.pace();
    for (const c of this.level.canisters) this.addCanister(v3(c));
    this.projectiles = new Projectiles(this);
    this.weapons = new Weapons(this, mats);
    await this.pace();
    this.dropModels = new DropModels(this.scene, mats.steel);
    for (const p of this.level.pickups) this.addPickup(p.kind, v3(p.pos), p.amount ?? 0, false, p.lockedUntil, p.flag, p.rackYaw, p.cardBeacon);
    // environment sound: fluorescent buzz follows each lamp's flicker; sparks and steam leaks are seen as well as heard
    audio.setWorld(new LevelSound(this.physics));
    audio.setEmitters(this.level.sounds, (i) => this.lamps[i]?.level ?? 1, (kind, p) => {
      const pos = new THREE.Vector3(p.x, p.y, p.z);
      if (kind === 'spark') { this.fx.sparkBurst(pos, { x: 0, y: -1, z: 0 } as THREE.Vector3, 14 + Math.floor(Math.random() * 20), 0xffd8a0, 4); this.fx.flash(pos, 0xbfd8ff, 12, 4, 0.08); }
      if (kind === 'steam') for (let i = 0; i < 16; i++) this.fx.smoke.spawn(pos, new THREE.Vector3(rnd(-0.6, 0.6), rnd(-0.4, 0.8), rnd(-0.6, 0.6)).multiplyScalar(2.5), new THREE.Color(0.75, 0.8, 0.85), rnd(0.25, 0.5), rnd(1.2, 2.2), 0.1, 1.5, 1.2, 0.18);
    });
    for (const w of this.level.waves) this.waves.push({ def: w, idx: -1, alive: new Set(), delay: 0, done: false, stages: [], stall: 0 });
    took('things'); await this.pace(); this.script.init?.(); took('script'); await this.pace();
    this.buildSpark();
    this.player = new Player(this);
    this.player.init(v3(this.level.start), this.level.startYaw);
    this.checkpoint.pos.copy(v3(this.level.zones[0].checkpoint)); this.checkpoint.yaw = this.level.zones[0].yaw;
    await this.pace();
    // robots are already standing in their rooms: nothing appears out of thin air when you walk in
    for (const w of this.waves) if (!w.def.arrive) {
      w.stages = w.def.waves.map((stage, i) => stage.map((sp) => {
        const e = this.spawnEnemy(sp.type, v3(sp.pos), false, undefined, false);
        e.hold = i > 0; (e as Enemy & { wave?: WaveRun }).wave = w;
        if (sp.yaw !== undefined) e.yaw = sp.yaw;
        if (sp.hang) e.suspended = true;
        return e;
      }));
    }
    await this.pace(); castShadows(this.scene);
    void renderer;
  }

  // ------------------------------------------------------------------ level entities
  addLamp(def: LevelData['lamps'][0]): Lamp {
    const lamp: Lamp = { def, pos: v3(def.pos), on: true, level: 1, matK: 0, gain: 1 };
    if (def.fx) { lamp.mat = this.builder.emissive.get(def.fx); lamp.matK = lamp.mat?.emissiveIntensity ?? 0; }
    if (def.spot?.beam) {
      const dir = v3(def.spot.dir).normalize();
      lamp.beam = buildBeam(lamp.pos, dir, def.spot.angle * 0.8, def.spot.len, def.color, def.spot.beam); this.scene.add(lamp.beam);
      if (def.spot.motes) { lamp.motes = buildMotes(lamp.pos, dir, def.spot.angle * 0.8, def.spot.len, def.color); this.scene.add(lamp.motes); }
    }
    if (def.shootable) {
      const mesh = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.75, 0.25, 20), new THREE.MeshStandardMaterial({ color: 0x222, emissive: def.color, emissiveIntensity: 6, toneMapped: false }));
      mesh.position.copy(lamp.pos); mesh.add(buildLampHousing(this.mats)); this.scene.add(mesh); lamp.mesh = mesh;
      mesh.userData.ownShadows = true; // the lamp sits inside it
      const col = this.physics.addStaticBox(lamp.pos, new THREE.Vector3(0.6, 0.15, 0.6));
      this.physics.owners.set(col.handle, { onHit: () => this.breakLamp(lamp, col) });
    }
    for (const o of [lamp.beam, lamp.motes, lamp.mesh]) if (o) this.tagZone(o, lamp.pos);
    this.lamps.push(lamp);
    return lamp;
  }
  /** a hanging fixture: its own piece, pivoting on the mount, carrying its lamp (and beam) when it swings */
  private addPendant(p: LevelBuilder['pendants'][0]) {
    const lamp = this.lamps[p.lamp]; if (!lamp) return;
    const pivot = new THREE.Group(), mount = v3(p.mount);
    for (const [mat, geo] of p.parts) {
      const m = new THREE.Mesh(geo, (this.mats[mat] ?? this.builder.emissive.get(mat))!); m.castShadow = true; m.receiveShadow = true; pivot.add(m);
    }
    pivot.position.copy(mount); this.scene.add(pivot); this.tagZone(pivot, lamp.pos);
    lamp.hang = { pivot, mount, pos0: lamp.pos.clone(), dir0: lamp.def.spot ? v3(lamp.def.spot.dir).normalize() : new THREE.Vector3(0, -1, 0), beamQ0: lamp.beam?.quaternion.clone(), beamP0: lamp.beam?.position.clone() };
  }
  /** turn a hanging fixture by q about its mount (q maps straight down to where it hangs now): the piece, its light,
   *  its beam and the dust in its beam all follow */
  swingLamp(l: Lamp, q: THREE.Quaternion) {
    const h = l.hang; if (!h) return;
    h.pivot.quaternion.copy(q);
    l.pos.copy(h.pos0).sub(h.mount).applyQuaternion(q).add(h.mount);
    const d = h.dir0.clone().applyQuaternion(q);
    if (l.def.spot) l.def.spot.dir = [d.x, d.y, d.z];
    if (l.beam && h.beamQ0 && h.beamP0) { l.beam.quaternion.copy(q).multiply(h.beamQ0); l.beam.position.copy(h.beamP0).sub(h.mount).applyQuaternion(q).add(h.mount); }
    if (l.motes) { l.motes.quaternion.copy(q); l.motes.position.copy(h.mount).sub(h.mount.clone().applyQuaternion(q)); }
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
    const leaf = doorLeaf(this.mats, def);
    mesh.add(leaf);
    // keycard doors are PAINTED in their key's colour (Doom-style: readable from across a room). No lettering on the
    // door itself: walk up to it and the HUD tells you which card it wants.
    if (def.card) {
      const k = KEYS[def.card];
      const paint = new THREE.MeshStandardMaterial({ color: k.color, roughness: 0.45, metalness: 0.3, emissive: k.color, emissiveIntensity: 0.35 });
      leaf.add(new THREE.Mesh(mergeGeometries([-1.0, 1.25].map((y) => new THREE.BoxGeometry(w * 0.92, 0.55, t + 0.03).translate(0, y, 0))), paint));
    }
    // status lamps above the door on both faces: green = opens for you, red = locked (pulses when you're refused)
    const lamp = new THREE.MeshStandardMaterial({ color: 0x050505, emissive: 0x30ff70, emissiveIntensity: 2.2, toneMapped: false });
    const lamps: THREE.Mesh[] = [];
    if (!def.hatch) {
      const both = new THREE.Mesh(mergeGeometries([1, -1].map((side) => new THREE.BoxGeometry(0.9, 0.12, 0.08).translate(0, 0, side * 0.66))), lamp);
      both.position.y = s.y / 2 + 0.42; if (def.axis === 'z') both.rotation.y = Math.PI / 2;
      mesh.add(both); lamps.push(both);
    }
    mesh.position.copy(base); this.scene.add(mesh);
    lamp.userData.fixed = true;
    if (def.lampStays) mesh.userData.lamps = lamps;
    const body = this.physics.world.createRigidBody(RAPIER.RigidBodyDesc.kinematicPositionBased().setTranslation(base.x, base.y, base.z));
    this.physics.world.createCollider(RAPIER.ColliderDesc.cuboid(s.x / 2, s.y / 2, s.z / 2).setCollisionGroups((1 << 16) | 0xffff), body);
    // Robot models reach well past their colliders (drone rotor arms 0.85 m vs a 0.45 m ball), so a 0.3 m door let them
    // press their centre close enough to poke through it. A closed door also projects this keep-out slab that only
    // robots collide with: 1 m deep each side, door-wide plus the jambs.
    const blockHalf = def.axis === 'x' ? new THREE.Vector3(s.x / 2 + 0.3, s.y / 2 + 0.3, 1.0) : new THREE.Vector3(1.0, s.y / 2 + 0.3, s.z / 2 + 0.3);
    const block = this.physics.world.createCollider(RAPIER.ColliderDesc.cuboid(blockHalf.x, blockHalf.y, blockHalf.z).setTranslation(base.x, base.y, base.z).setCollisionGroups(G_ENEMY_BLOCK));
    this.doors.push({ def, mesh, body, open: 0, base, warned: 0, lamp, denied: 0, block, blockHalf }); // never zone-hidden: a door is seen from both sides
  }
  /** emergency bulkheads: doors the station itself has sealed (an impact). They drop shut under their own weight,
   *  whoever holds the card, and stay shut until released */
  sealed = new Set<string>();
  /** doors HALCYON holds open for a squad coming through (heat-director.ts), whoever is near */
  doorHolds = new Set<string>();
  /** doors a level's script keeps shut behind the player, whatever opened them. A squad's hold wins. */
  doorShuts = new Set<string>();
  seal(ids: string[]) { for (const id of ids) this.sealed.add(id); }
  unseal(ids: string[] = [...this.sealed]) { for (const id of ids) this.sealed.delete(id); }
  doorAllowed(d: Door) {
    if (this.sealed.has(d.def.id)) return false;
    if (d.def.card && !this.cards.has(d.def.card)) return false;
    if (d.def.lockedUntil && !this.flags.has(d.def.lockedUntil)) return false;
    if (this.script.doorAllowed && !this.script.doorAllowed(d.def.id)) return false;
    return true;
  }
  /** why a door won't open, named by whatever is actually holding it (null: it says nothing, it's shut on purpose) */
  doorRefusal(d: Door): string | null {
    const { id, card, lockedUntil } = d.def;
    if (card && !this.cards.has(card)) return `${KEYS[card].name} KEYCARD REQUIRED`;
    if (this.sealed.has(id)) return 'SEALED — EMERGENCY BULKHEAD';
    if (lockedUntil && !this.flags.has(lockedUntil)) return this.flags.has('lockdown_active') ? 'SEALED — LOCKDOWN IN PROGRESS' : 'SEALED — CLEAR THE AREA FIRST';
    if (this.script.doorRefusal) return this.script.doorRefusal(id);
    return this.flags.has('lockdown_active') ? 'SEALED — LOCKDOWN IN PROGRESS' : null;
  }
  addFract(def: LevelData['fracts'][0]) {
    const min = v3(def.min), max = v3(def.max), s = max.clone().sub(min), c = min.clone().add(max).multiplyScalar(0.5);
    if (def.kind === 'stack') ensureMaterials(this.mats, ['castIron3']);
    if (def.chunks) ensureMaterials(this.mats, [...new Set(def.chunks.flat().map((p) => p.mat))]);
    const mat = def.kind === 'glass' ? this.mats.glass : def.kind === 'ice' ? this.mats.ice : def.kind === 'panel' ? this.mats.hull : def.kind === 'stack' ? this.mats.castIron3 : this.mats.hullDark;
    const q = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), def.yaw ?? 0);
    let mesh: THREE.Object3D;
    if (def.own) {
      mesh = def.own.object;
      mesh.traverse((o) => { if (o instanceof THREE.Mesh && o.userData.mat) o.material = this.mats[o.userData.mat]; });
    } else if (def.id === 'podGlass') {
      // the frosted window of your own pod, seen from inside: you have to break out through it
      this.podWindow = new PodWindow(new THREE.Vector3(c.x, c.y, max.z), s.x, s.y, def.round ?? 0);
      mesh = this.podWindow.mesh;
    } else if (def.chunks) {
      // its own model: every chunk's parts merged per material (a few draw calls while it stands)
      const grp = new THREE.Group(), by = new Map<string, THREE.BufferGeometry[]>();
      for (const ch of def.chunks) for (const p of ch) { const l = by.get(p.mat) ?? []; l.push(p.g.index ? p.g.toNonIndexed() : p.g); by.set(p.mat, l); }
      for (const [m, gs] of by) { const ms = new THREE.Mesh(mergeGeometries(gs, false)!, this.mats[m as keyof typeof this.mats] as THREE.Material); ms.castShadow = ms.receiveShadow = true; grp.add(ms); }
      grp.position.copy(c); grp.quaternion.copy(q);
      mesh = grp;
    } else { mesh = new THREE.Mesh(new THREE.BoxGeometry(s.x, s.y, s.z), mat); mesh.position.copy(c); mesh.quaternion.copy(q); }
    this.scene.add(mesh);
    const collider = this.physics.addStaticBox(c, s.clone().multiplyScalar(0.5), def.yaw ? q : undefined);
    const f: Fract = { def, mesh, collider, hp: def.hp, broken: false };
    this.physics.owners.set(collider.handle, { onHit: (d: DamageInfo) => this.hitFract(f, d) });
    this.fracts.push(f);
    this.tagZone(mesh, c, !def.own); // its own model may ride a moving part
  }
  /** a fracturable with its own chunks comes apart chunk by chunk: each falls as one rigid piece, away from the shot */
  private topple(f: Fract, d: DamageInfo) {
    const c = f.mesh.position, q = f.mesh.quaternion, back = d.dir.clone().setY(0).normalize().negate();
    for (const ch of f.def.chunks!) {
      const gs = ch.map((p) => (p.g.index ? p.g.toNonIndexed() : p.g)), g = mergeGeometries(gs, true)!;
      g.computeBoundingBox(); const bb = g.boundingBox!, mid = bb.getCenter(new THREE.Vector3()), size = bb.getSize(new THREE.Vector3());
      g.translate(-mid.x, -mid.y, -mid.z);
      const m = new THREE.Mesh(g, ch.map((p) => this.mats[p.mat as keyof typeof this.mats] as THREE.Material)); m.castShadow = true;
      m.position.copy(mid.applyQuaternion(q).add(c)); m.quaternion.copy(q);
      // the higher it sat, the further it pitches out and the more it tips forward (about the wall's own axis);
      // a little scatter so the wall doesn't fall as a sheet
      const h = Math.max(0, m.position.y - (c.y - 1)) * 0.8;
      const v = back.clone().multiplyScalar(rnd(1.4, 2.4) + h).add(new THREE.Vector3(rnd(-0.4, 0.4), rnd(0.2, 1.0), rnd(-0.4, 0.4)));
      const tip = new THREE.Vector3(0, 1, 0).cross(back).multiplyScalar(-rnd(1.5, 3) - h).add(new THREE.Vector3(rnd(-0.5, 0.5), rnd(-0.5, 0.5), rnd(-0.5, 0.5)));
      // the collider a touch inside the model: packed side by side (and into the jambs) full-size boxes wedge solid
      this.fx.addDebris(m, size.clone().multiply(new THREE.Vector3(0.8, 0.94, 0.8)), v, rnd(22, 30), tip);
    }
  }
  hitFract(f: Fract, d: DamageInfo) {
    if (f.broken) return;
    // the level may hold a pane shut for now (your pod's canopy can't be broken until the thaw lets you go)
    if (this.script.fractAllowed && !this.script.fractAllowed(f.def.id)) { audio.play('impact_glass', { volume: 0.3, pitch: 0.6 }); return; }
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
    const c = f.mesh.getWorldPosition(new THREE.Vector3()), s = new THREE.Box3().setFromObject(f.mesh).getSize(new THREE.Vector3()); // the pane may ride a moving part
    if (!f.def.own) f.mesh.removeFromParent();
    this.physics.owners.delete(f.collider.handle); this.physics.world.removeCollider(f.collider, true); // and wake what lay on it
    const vol = s.x * s.y * s.z;
    f.def.own?.shatter();
    if (f.def.kind === 'glass') {
      audio.play('glass_shatter', { pos: c });
      const n = Math.min(40, 14 + Math.floor(s.x * s.y * 6));
      for (let i = 0; i < n; i++) this.fx.shards(c.clone().add(new THREE.Vector3(rnd(-s.x / 2, s.x / 2), rnd(-s.y / 2, s.y / 2), rnd(-s.z / 2, s.z / 2))), 1, this.fx.glassMat, rnd(0.06, 0.16), 4, 0.1);
    } else if (f.def.kind === 'ice') {
      audio.play('cryo_break', { pos: c, volume: 0.7 });
      if (!f.def.own) { this.fx.shards(c, 30, this.fx.iceMat, 0.16, 6, Math.max(s.x, s.y) / 2); this.fx.frostCloud(c, 1.5); }
    } else if (f.def.kind === 'stack') {
      // a wall of stacked ingots comes down: heavy bars tumbling, dust; the thud of each bundle landing a beat later
      audio.play('impact_metal', { pos: c }); audio.play('land_heavy', { pos: c }); this.fx.addTrauma(0.25);
      if (f.def.chunks) { this.topple(f, d); for (const [t, k] of [[0.35, 0.9], [0.55, 1.1], [0.8, 0.8]] as const) this.after(t, () => { audio.play('land_heavy', { pos: c, pitch: k }); audio.play('impact_metal', { pos: c, pitch: k * 0.7, volume: 0.6 }); this.fx.addTrauma(0.12); }); }
      else this.fx.shards(c, 26, this.mats.castIron3, 0.3, 4, Math.max(s.x, s.z) / 2);
      for (let i = 0; i < 14; i++) this.fx.smoke.spawn(c.clone().add(new THREE.Vector3(rnd(-1, 1), rnd(-1, 0.5), rnd(-1, 1))), new THREE.Vector3(rnd(-1, 1), rnd(0, 1.5), rnd(-1, 1)), new THREE.Color(0.32, 0.3, 0.28), rnd(0.5, 1), rnd(1.5, 3), 0, 1.5, 1.2, 0.35);
    } else {
      audio.play('enemy_part_break', { pos: c }); audio.play('impact_metal', { pos: c });
      this.fx.shards(c, 10, this.mats.hull, 0.22, 5, 0.8); this.fx.sparkBurst(c, d.dir.clone().negate(), 30, 0xffc080, 7);
    }
    if (f.def.id === 'podGlass') this.emit('pod_broken');
    const sid = f.def.secret;
    if (sid) this.say('spark', 'Structural gap. Something back there.', { valid: () => !this.stats.secrets.has(sid) });
    void vol;
  }
  /** `still`: it stands where it is until it bursts (a venting one only spins) */
  addCanister(p: THREE.Vector3, still = true) {
    const mesh = new THREE.Group();
    mesh.add((this.level.coldCanisters ? buildColdCanister : buildCanister)(this.mats, new THREE.MeshStandardMaterial({ color: 0x021016, emissive: 0x5fe3f0, emissiveIntensity: 4, toneMapped: false })));
    mesh.position.copy(p); this.scene.add(mesh);
    const collider = this.physics.addStaticBox(p.clone().add(new THREE.Vector3(0, 0.6, 0)), new THREE.Vector3(0.3, 0.6, 0.3));
    this.movingShadows.add(mesh, { shapes: T.shadows.canister });
    const c: Canister = { mesh, collider, pos: p.clone().add(new THREE.Vector3(0, 0.6, 0)), vent: -1, dead: false, spin: 0 };
    this.physics.owners.set(collider.handle, { onHit: (d: DamageInfo) => { if (d.amount >= 30 || d.kind === 'blast' || d.kind === 'melee' || d.kind === 'charged' || c.vent >= 0 || c.drop) this.burstCanister(c); else { c.vent = 0.65; audio.play('canister_burst', { pos: c.pos, volume: 0.3, pitch: 1.8 }); } } }); // light hits: 0.25 s hissing fuse
    this.canisters.push(c);
    this.tagZone(mesh, p, still);
    return c;
  }
  /** where coolant canisters fall from during set pieces (the level script sets it): a box, y = the height they drop from */
  canisterArea: [V3, V3] | null = null;
  /** a coolant canister dropped from the ceiling somewhere in canisterArea */
  dropCanister(from?: THREE.Vector3) {
    if (!this.canisterArea) return;
    const [min, max] = this.canisterArea;
    const c = this.addCanister(from ?? new THREE.Vector3(rnd(min[0], max[0]), rnd(min[1], max[1]), rnd(min[2], max[2])), false);
    // In the air it's no obstacle: a static box stepped down through you would leave you inside it, and the movement
    // controller can't leave a collider it starts in (Level 1: pinned against an atrium bridge for good). It turns solid
    // where it comes to rest, and that is always somewhere clear.
    // Shots find it all the way down, and one is enough.
    c.collider?.setCollisionGroups(G_ENEMY_PART);
    const hit = this.physics.ray(c.mesh.position.clone(), new THREE.Vector3(0, -1, 0), 30, Q_WORLD, c.collider ?? undefined);
    const floorY = hit ? hit.point.y : 0;
    // the drop zone, painted on the floor under it: a cyan ring that tightens onto the spot as it falls
    const marker = new THREE.Mesh(new THREE.RingGeometry(0.5, 0.62, 48), new THREE.MeshBasicMaterial({ color: 0x5fe3f0, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false }));
    marker.rotation.x = -Math.PI / 2; marker.position.set(c.mesh.position.x, floorY + 0.03, c.mesh.position.z); marker.renderOrder = 8;
    marker.userData.noShadow = true; this.scene.add(marker);
    c.drop = { v: 0, floorY, marker, age: 0 };
    if (!from) this.say('spark', 'Coolant drop incoming — use it!', { key: 'coolant_drop', cooldown: 20, priority: 'urgent', valid: () => !c.dead });
  }
  /**
   * Where a dropped canister comes to rest near `at` (the floor under it): standing on a floor, clear of the world, you
   * and every robot. The spot it fell on first, then rings outward, starting on the side away from `away`.
   */
  canisterRest(at: THREE.Vector3, away: THREE.Vector3, own?: RAPIER.Collider): THREE.Vector3 {
    const box = new RAPIER.Cuboid(CANISTER_HALF.x, CANISTER_HALF.y, CANISTER_HALF.z), down = new THREE.Vector3(0, -1, 0);
    const filter = (0xffff << 16) | GROUP.WORLD | GROUP.PLAYER | GROUP.ENEMY;
    const start = Math.atan2(at.z - away.z, at.x - away.x), f = new THREE.Vector3();
    for (let r = 0; r <= 3.2; r += 0.4) {
      const n = r === 0 ? 1 : Math.max(8, Math.round(r * 6));
      for (let k = 0; k < n; k++) {
        const a = start + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * (Math.PI * 2 / n); // alternate either side of 'away from'
        f.set(at.x + Math.cos(a) * r, at.y + 1.5, at.z + Math.sin(a) * r);
        const floor = this.physics.ray(f, down, 3.2, Q_WORLD, own);
        if (!floor || floor.normal.y < 0.8) continue;
        const centre = { x: floor.point.x, y: floor.point.y + CANISTER_HALF.y + 0.02, z: floor.point.z };
        if (this.physics.world.intersectionWithShape(centre, { x: 0, y: 0, z: 0, w: 1 }, box, RAPIER.QueryFilterFlags.EXCLUDE_SENSORS, filter, own)) continue;
        return floor.point;
      }
    }
    return at.clone();
  }
  /** the canister reached its floor: it stands where it fell, or, if you (or a robot) were standing there, it clangs off
   *  your shoulder and skids to the nearest clear spot */
  private landCanister(c: Canister, d: CanisterDrop) {
    const at = new THREE.Vector3(c.mesh.position.x, d.floorY, c.mesh.position.z);
    const rest = this.canisterRest(at, this.player.pos, c.collider ?? undefined);
    const glanced = rest.distanceTo(at) > 0.05;
    c.pos.copy(rest).y += CANISTER_HALF.y;
    if (c.collider) { c.collider.setTranslation({ x: c.pos.x, y: c.pos.y, z: c.pos.z }); c.collider.setCollisionGroups(G_WORLD); }
    d.marker.removeFromParent(); d.marker.geometry.dispose(); (d.marker.material as THREE.Material).dispose();
    if (!glanced) { c.mesh.position.copy(rest); delete c.drop; audio.play('land_heavy', { pos: c.pos }); this.fx.addTrauma(Math.max(0, 0.2 - c.pos.distanceTo(this.player.pos) * 0.02)); return; }
    const top = at.clone().setY(at.y + 1.6);
    audio.play('impact_metal', { pos: top, pitch: 0.7 }); audio.play('land_heavy', { pos: top, volume: 0.7 });
    this.fx.sparkBurst(top, { x: 0, y: 1, z: 0 } as THREE.Vector3, 26, 0xbfeaff, 6);
    const toYou = this.player.pos.distanceTo(at);
    if (toYou < 1.2 && !this.player.dead) {
      // it rang off you: a knock, no harm (it's a gift), and a shove off the spot
      this.fx.addTrauma(0.35); this.player.landVel -= 1.2;
      const away = this.player.pos.clone().sub(rest).setY(0);
      if (away.lengthSq() > 1e-4) this.player.shove.addScaledVector(away.normalize(), 3);
    }
    d.hop = { from: at.clone().setY(at.y + 1.0), to: rest, t: 0, spin: rnd(-1, 1) > 0 ? 1 : -1 };
  }
  burstCanister(c: Canister) {
    if (c.dead) return;
    c.dead = true; c.mesh.removeFromParent(); c.drop?.marker.removeFromParent();
    if (c.collider) { this.physics.owners.delete(c.collider.handle); this.physics.world.removeCollider(c.collider, false); }
    audio.play('canister_burst', { pos: c.pos }); audio.play('explosion', { pos: c.pos, volume: 0.6 });
    this.stationHeat.cool(T.heat.coolant, 'coolant');
    this.fx.frostCloud(c.pos, 4); this.fx.shards(c.pos, 12, this.mats.pipe, 0.16, 9, 0.3);
    slag(this).freezeNear(c.pos, 4.5); // coolant sets burning slag into a plate
    if (!c.drop) this.fx.decal(new THREE.Vector3(c.pos.x, c.pos.y - 0.58, c.pos.z), new THREE.Vector3(0, 1, 0), 4);
    for (const e of this.enemies) {
      if (e.dead) continue;
      const d = e.nearestPart(c.pos).c.distanceTo(c.pos) / e.coldReach;
      if (d < COOLANT.reach) e.applyFrost(d < COOLANT.solid ? 200 : 200 * (1 - (d - COOLANT.solid) / (COOLANT.reach - COOLANT.solid)));
    }
    const pd = this.player.eye().distanceTo(c.pos);
    if (pd < 3) { this.player.frostSlow = 1.5; this.player.damage(5); } // the HUD frost overlay follows frostSlow, so it clears on its own
    for (const o of this.canisters) if (!o.dead && o.pos.distanceTo(c.pos) < 3.5) this.after(0.15, () => this.burstCanister(o));
  }
  addPickup(kind: string, pos: THREE.Vector3, amount: number, drop: boolean, lockedUntil?: string, flag?: string, rackYaw?: number, cardBeacon = true) {
    const racked = rackYaw !== undefined;
    const batch = drop && batchableDrop(kind);
    const mesh = batch ? new THREE.Object3D() : this.pickupMesh(kind, racked, cardBeacon);
    if (rackYaw !== undefined) mesh.rotation.y = rackYaw;
    if (drop) mesh.scale.setScalar(0.75); // dropped loot is smaller than placed loot
    mesh.position.copy(pos);
    this.scene.add(mesh);
    if (!racked) {
      const profile = batchableDrop(kind) ? LOOT_SHADOWS[kind] : kind === 'card_cyan' || kind === 'card_amber' ? CARD_SHADOW : undefined;
      this.movingShadows.add(mesh, profile);
    }
    if (lockedUntil) mesh.visible = false;
    const p: Pickup = { kind, mesh, pos: pos.clone(), amount, drop, lockedUntil, flag, taken: false, age: 0, baseY: pos.y, racked };
    if (!drop) this.tagZone(mesh, pos, true);
    if (drop) p.vel = new THREE.Vector3(rnd(-3, 3), rnd(3, 6), rnd(-3, 3));
    this.pickups.push(p);
  }
  pickupMesh(kind: string, racked = false, cardBeacon = true): THREE.Object3D {
    const g = new THREE.Group();
    const emi = (c: number, k = 3) => new THREE.MeshStandardMaterial({ color: 0x050505, emissive: c, emissiveIntensity: k, toneMapped: false });
    if (kind === 'health') return healthPickup(this.mats.steel);
    if (kind === 'cells') return ammoPickup(this.mats.steel);
    if (kind === 'card_cyan' || kind === 'card_amber') return cardPickup(KEYS[kind === 'card_cyan' ? 'cyan' : 'amber'], cardBeacon);
    if (kind === 'shells') return shellsPickup(this.mats.steel, this.mats.hazard);
    if (kind === 'coolant') return coolantPickup(this.mats.steel);
    if (kind === 'overcharge') { const m = new THREE.Mesh(new THREE.IcosahedronGeometry(0.28, 1), emi(0x5fa8ff, 2)); g.add(m); m.add(new THREE.Mesh(new THREE.IcosahedronGeometry(0.36, 1), new THREE.MeshBasicMaterial({ color: 0x3f88ff, wireframe: true, transparent: true, opacity: 0.5 }))); }
    else {
      // weapon pickups: show the viewmodel on a holo ring
      if (!racked) {
        const ring = new THREE.Mesh(new THREE.TorusGeometry(0.45, 0.015, 8, 40), emi(0x5fe3f0, 3));
        ring.userData.noShadow = true;
        ring.rotation.x = Math.PI / 2; ring.position.y = -0.35; g.add(ring);
      }
      const w = this.weapons?.vms.get(kind as WeaponId);
      if (w) { w.group.updateWorldMatrix(true, true); const c = restingWeapon(w.group); c.scale.setScalar(2.2); c.rotation.set(0, Math.PI / 2, 0); c.position.set(0, 0, 0); g.add(c); }
      g.userData.weapon = true;
    }
    return g;
  }
  /** false when collecting would be refused (full health/ammo): such pickups stay on the floor instead of being magnetised into your face */
  canCollect(p: Pickup) {
    if (p.kind === 'health') return this.player.health < T.player.maxHealth;
    if (p.kind === 'cells') return this.weapons.cells < this.weapons.maxCells;
    if (p.kind === 'shells') return this.weapons.novaAmmo < this.weapons.maxNova;
    if (p.kind === 'coolant') return this.weapons.owned.has('quench') && this.weapons.coolant < this.weapons.maxCoolant;
    if (p.kind === 'overcharge') return this.player.shield < T.player.maxShield;
    return true;
  }
  collectPickup(p: Pickup) {
    const pl = this.player, w = this.weapons;
    const k = p.kind;
    let msg = '';
    if (k === 'health') { if (pl.health >= T.player.maxHealth) return false; pl.health = Math.min(T.player.maxHealth, pl.health + (p.amount || 10)); audio.play('pickup_health'); msg = `+${p.amount || 10} HEALTH`; }
    else if (k === 'cells') { if (w.cells >= w.maxCells) return false; w.cells = Math.min(w.maxCells, w.cells + (p.amount || 20)); audio.play('pickup_ammo'); msg = `+${p.amount || 20} CELLS`; }
    else if (k === 'shells') { if (w.novaAmmo >= w.maxNova) return false; const n = p.amount || 2; w.novaAmmo = Math.min(w.maxNova, w.novaAmmo + n); audio.play('pickup_ammo', { pitch: 0.8 }); audio.play('nova_cycle', { volume: 0.6 }); msg = `+${n} NOVA SHELL${n > 1 ? 'S' : ''}`; }
    else if (k === 'coolant') { if (!this.canCollect(p)) return false; const n = Math.min(p.amount || 5, w.maxCoolant - w.coolant); w.coolant += n; audio.play('pickup_ammo', { pitch: 0.65 }); msg = `+${n} CANISTER${n > 1 ? 'S' : ''}`; }
    else if (k === 'overcharge') { if (!pl.overcharge()) return false; audio.play('pickup_health', { pitch: 0.7 }); msg = 'OVERCHARGE SHIELD'; }
    else if (k === 'card_cyan' || k === 'card_amber') {
      const card = k === 'card_cyan' ? 'cyan' : 'amber';
      this.cards.add(card); audio.play('pickup_key'); audio.play('access_granted'); audio.duck(-8, 1.6); this.time.slowmo = 0.35; this.hud.cards(this.cards, card);
      this.hud.objective(null); this.fx.flash(this.player.eye(), KEYS[card].color, 25, 6, 0.5); this.post.aberration(0.4);
      this.hud.banner(`${KEYS[card].name} KEYCARD ACQUIRED`, `OPENS ${KEYS[card].name} DOORS ${KEYS[card].glyph}`, card);
      msg = '';
      this.script.onCard?.(card);
    } else {
      const fresh = w.give(k as WeaponId);
      if (!fresh && k !== 'lance' && k !== 'nova') { if (w.cells >= w.maxCells) return false; w.cells = Math.min(w.maxCells, w.cells + 20); }
      audio.play('pickup_weapon');
      msg = (WEAPON_NAMES[k as WeaponId] ?? k.toUpperCase()) + (fresh ? '' : ' AMMO');
      if (fresh) this.onWeapon(k as WeaponId);
    }
    if (msg) this.hud.toast(msg, 1.6);
    return true;
  }

  /** SPARK: bright mint-green and glowing, so it can never be mistaken for the grey/orange enemy robots */
  buildSpark() {
    const MINT = 0x3dffb0;
    this.sparkEye = new THREE.MeshStandardMaterial({ color: 0x000000, emissive: 0xd8fff0, emissiveIntensity: 5, toneMapped: false });
    const g = buildSpark(this.mats, MINT, this.sparkEye);
    g.add(halo(MINT, 0.5, 1.4, 0.2));
    g.scale.setScalar(0.75); this.scene.add(g); this.spark = g;
    const { body, pod, podX, podZ, ...fades } = T.shadows.spark;
    this.movingShadows.add(g, { ...fades, shapes: [
      { halfSize: body },
      { center: [podX, 0, podZ], halfSize: pod },
      { center: [-podX, 0, podZ], halfSize: pod },
    ] });
  }

  // ------------------------------------------------------------------ combat API used by entities
  isEnemy(o: unknown): o is Enemy { return o instanceof Enemy; }
  /**
   * Generous hit volumes: the first robot whose collider the shot a->b passes within its pad of (T.difficulty hitPad,
   * more for small ones; bosses none). s = fraction along a->b, point = on the robot's surface facing the shot.
   * Callers end b at the first wall, so it never hits through cover.
   */
  padHit(a: THREE.Vector3, b: THREE.Vector3, extra = 0, skip?: Set<Enemy>): { e: Enemy; s: number; point: THREE.Vector3 } | null {
    const base = this.diff.hitPad; let best: { e: Enemy; s: number; point: THREE.Vector3 } | null = null;
    const len = a.distanceTo(b);
    for (const e of this.enemies) {
      if (e.dead || e.type === 'prime' || skip?.has(e)) continue;
      const parts = e.parts;
      if (e.type === 'titan' && !parts) continue;
      if (parts) {
        const small = parts.length > 0 && parts[0].r < 0.5 ? 1.35 : 1;
        for (const { c, r } of parts) {
          const R = r + base * small + extra;
          const h = segSegClosest(a, b, c, c);
          if (h.d2 > R * R || (best && h.s >= best.s)) continue;
          const out = a.clone().lerp(b, h.s).sub(c);
          best = { e, s: h.s, point: c.clone().addScaledVector(out.lengthSq() > 1e-6 ? out.normalize() : b.clone().sub(a).normalize().negate(), r) };
        }
        continue;
      }
      const c = e.chest, R = e.radius + base * (e.radius < 0.5 ? 1.35 : 1) + extra;
      if (c.distanceTo(a) > len + R + e.halfH + 1) continue;
      _q0.set(c.x, c.y - e.halfH, c.z); _q1.set(c.x, c.y + e.halfH, c.z);
      const h = segSegClosest(a, b, _q0, _q1);
      if (h.d2 > R * R || (best && h.s >= best.s)) continue;
      const onShot = a.clone().lerp(b, h.s), axis = _q0.clone().lerp(_q1, h.t), out = onShot.clone().sub(axis);
      best = { e, s: h.s, point: axis.addScaledVector(out.lengthSq() > 1e-6 ? out.normalize() : b.clone().sub(a).normalize().negate(), e.radius) };
    }
    return best;
  }
  /** how far along a->b (0..1) the crosshair meets a part that has no collider to stop the aiming ray; null: none in the way */
  aimLoose(a: THREE.Vector3, b: THREE.Vector3) {
    let s: number | null = null;
    for (const e of this.enemies) if (e.looseParts && !e.dead) for (const { c, r } of e.parts ?? []) {
      const h = segSegClosest(a, b, c, c), R = r + this.diff.hitPad;
      if (h.d2 <= R * R && (s === null || h.s < s)) s = h.s;
    }
    return s;
  }
  /** the level's static geometry, tagged by zone when the level lists what each zone sees */
  private zoneMeshes: THREE.Object3D[] = [];
  /** live objects (pickups, doors, lamps, canisters, breakables) by zone: hidden through render layers, so their own
   *  visibility logic (a locked pickup, a flickering beam) is left alone */
  private zoned: { parts: THREE.Object3D[]; zones: string[]; box?: THREE.Box3 }[] = [];
  private shownKey = '';
  shadowVisibilityVersion = 0;
  /** Tag a live object with the zone it stands in, or the two a shutter parts (only in levels that list what each zone sees). `still`: it stays within
   *  half a metre of where it is now, so it can be left out when its place doesn't show through the doorway. */
  tagZone(obj: THREE.Object3D, at: THREE.Vector3 | THREE.Vector3[], still = false) {
    if (!this.zoneMeshes.length) return;
    const parts: THREE.Object3D[] = [], zones = [...new Set([at].flat().map((p) => zoneFor(this.level.zones, p.x, p.y, p.z)))]; obj.traverse((o) => parts.push(o));
    obj.userData.zone ??= zones[0]; // for the tools that say what a view costs
    this.zoned.push({ parts, zones, box: still ? new THREE.Box3().setFromObject(obj).expandByScalar(0.5) : undefined });
    this.shownKey = '';
  }
  private sighted = new Map<string, { at: number; ray: number }>();
  /** Is there a clear line from the eye, or from where it will be a quarter of a second from now, to a doorway? Seven
   *  rays a frame, each at a new place (the R2 sequence: even cover, no repeats), so a sliver past a cabinet is found within
   *  a few frames; it stays in sight for a while after the last one lands, so a room never flickers at a corner. */
  private inSight({ id, pos: [x, y, z], size, axis }: OpeningDef, glazed = false) {
    const eye = this.camera.position, now = this.time.real, w = axis === 'x' ? size[0] : size[2];
    let seen = this.sighted.get(id); if (!seen) this.sighted.set(id, (seen = { at: -9, ray: 0 }));
    if (Math.hypot(eye.x - x, eye.y - y, eye.z - z) < w + 3) { seen.at = now; return true; }
    for (let k = 0; k < 7; k++) {
      const i = ++seen.ray, side = ((i * 0.7548776662) % 1 - 0.5) * (w - 0.1), up = ((i * 0.5698402910) % 1 - 0.5) * (size[1] - 0.1);
      _sightTo.set(axis === 'x' ? x + side : x, y + up, axis === 'z' ? z + side : z);
      // the leaf itself is no obstacle: aim at the face on this side
      if (glazed) { if (axis === 'x') _sightTo.z += Math.sign(eye.z - z) * (size[2] / 2 + 0.1); else _sightTo.x += Math.sign(eye.x - x) * (size[0] / 2 + 0.1); }
      _sightFrom.copy(eye); if (k % 2) _sightFrom.addScaledVector(this.player.vel, 0.25);
      if (this.seesTo(_sightFrom, _sightTo)) { seen.at = now; return true; }
    }
    return now - seen.at < 1.2;
  }
  /** A clear line, or one with nothing but whole panes of glass across it. */
  private seesTo(from: THREE.Vector3, to: THREE.Vector3) {
    const dir = to.clone().sub(from), at = from.clone(); let left = dir.length() - 0.05; dir.normalize();
    for (let panes = 0; panes < 4 && left > 0; panes++) {
      const hit = this.physics.ray(at, dir, left, Q_WORLD);
      if (!hit) return true;
      if (!this.fracts.some((f) => f.collider === hit.collider && f.def.kind === 'glass')) return false;
      at.copy(hit.point).addScaledVector(dir, 0.1); left -= hit.dist + 0.1;
    }
    return left <= 0;
  }
  /** draw only the zone you're in and the ones it can see (and those behind open doors); null: everything */
  showZones(z: Zone | null) {
    if (!this.zoneMeshes.length) return;
    let vis: Set<string> | null = null;
    const peeks: [string, OpeningDef][] = [];
    if (z?.sees) {
      vis = new Set([z.id]);
      for (const s of z.sees) {
        const [id, name] = s.split('@'), door = name ? this.doors.find((d) => d.def.id === name) : undefined;
        const way = door ? (door.def.sight ? door.def : undefined) : name ? this.level.openings.find((o) => o.id === name) : undefined;
        // a door with a window shows the room beyond when it's shut, too
        const glazed = !!door?.def.window && !!door.def.sight;
        if ((!door || door.open > 0.02 || glazed) && (!way || this.inSight(way, glazed))) {
          vis.add(id!);
          if (way) peeks.push([id!, way]);
        }
      }
    }
    // The same rooms can be in view from the other side of a doorway: what was trimmed to its wedge no longer is.
    const ways = peeks.map(([id]) => id);
    const key = vis ? [...vis].sort().join() + '|' + ways.slice().sort().join() : '*';
    if (key !== this.shownKey) {
      this.shownKey = key;
      this.shadowVisibilityVersion++;
      const show = (zone: string) => !vis || zone === '' || vis.has(zone);
      // What stands between two rooms, a door or its frame, belongs to both: it is drawn while either is, and trimmed
      // to a wedge only while both are seen through a doorway.
      const trimmed = (zones: string[]) => !!vis && zones.some(show) && !zones.some((id) => show(id) && !ways.includes(id));
      this.peeked = { meshes: [], live: [] };
      for (const m of this.zoneMeshes) {
        const zones = (m.userData.zone as string).split(',');
        if (m instanceof CellMesh) m.within = null;
        m.visible = zones.some(show);
        if (trimmed(zones)) this.peeked.meshes.push({ mesh: m as THREE.Mesh, zones });
      }
      for (const o of this.zoned) {
        const on = o.zones.some(show); for (const p of o.parts) p.layers.set(on ? 0 : 7);
        if (o.box && trimmed(o.zones)) this.peeked.live.push({ parts: o.parts, box: o.box, zones: o.zones });
      }
      for (const d of this.doors) {
        d.zones ??= doorZones(this.level.zones, d.def);
        const on = d.zones.some(show);
        d.mesh.traverse((o) => o.layers.set(on ? 0 : 7));
        if (!trimmed(d.zones)) continue;
        const parts: THREE.Object3D[] = []; d.mesh.traverse((o) => parts.push(o));
        // room for the leaves, wherever they stand
        this.peeked.live.push({ parts, box: new THREE.Box3().setFromObject(d.mesh).expandByScalar(Math.max(...d.def.size) / 2), zones: d.zones });
      }
    }
    this.peek(peeks);
  }
  /** what is in view only through a doorway, and so drawn only where it shows through */
  private peeked: { meshes: { mesh: THREE.Mesh; zones: string[] }[]; live: { parts: THREE.Object3D[]; box: THREE.Box3; zones: string[] }[] } = { meshes: [], live: [] };
  /** Of a room seen only through a doorway, draw what lies in the wedge that opens from the eye through it. */
  private peek(peeks: [string, OpeningDef][]) {
    if (!peeks.length) return;
    const views = peeks.map(([zone, { pos, size, axis }], n) => {
      const eye = this.camera.position, across = axis === 'x', half = (across ? size[0] : size[2]) / 2 + 0.4, up = size[1] / 2 + 0.4;
      const beyond = across ? pos[2] - eye.z : pos[0] - eye.x, all = Math.abs(beyond) < 2.5;
      const wedge = (_wedges[n] ??= [0, 1, 2, 3, 4].map(() => new THREE.Plane()));
      const corners = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([u, v], i) => _corners[i]!.set(pos[0] + (across ? u! * half : 0), pos[1] + v! * up, pos[2] + (across ? 0 : u! * half)));
      _sightTo.set(...pos);
      wedge.forEach((plane, i) => {
        if (i === 4) plane.setFromNormalAndCoplanarPoint(_sightFrom.set(across ? 0 : Math.sign(beyond), 0, across ? Math.sign(beyond) : 0), _sightTo);
        else plane.setFromCoplanarPoints(eye, corners[i]!, corners[(i + 1) % 4]!);
        if (i < 4 && plane.distanceToPoint(_sightTo) < 0) plane.negate();
      });
      return { zone, all, wedge };
    });
    const seen = (box: THREE.Box3, zones: string[]) => views.some((v) => zones.includes(v.zone) && (v.all || reaches(box, v.wedge)));
    for (const { mesh, zones } of this.peeked.meshes) {
      mesh.visible = seen(mesh.geometry.boundingBox!, zones);
      if (!(mesh instanceof CellMesh)) continue;
      const through = views.filter((v) => zones.includes(v.zone)), one = through.length === 1 && !through[0]!.all ? through[0]!.wedge : null;
      mesh.within = one && (mesh.within ?? one.map(() => new THREE.Plane())).map((q, i) => q.copy(one[i]!));
    }
    for (const { parts, box, zones } of this.peeked.live) {
      const layer = seen(box, zones) ? 0 : 7;
      if (!parts[0]!.layers.isEnabled(layer)) for (const p of parts) p.layers.set(layer);
    }
  }
  /** per-level world systems that outlive the enemy that made them (slag pools, ...): made on first use, ticked each frame */
  private systems = new Map<string, { update(dt: number): void; clear?(): void }>();
  system<S extends { update(dt: number): void; clear?(): void }>(key: string, make: () => S): S {
    let x = this.systems.get(key); if (!x) this.systems.set(key, (x = make())); return x as S;
  }
  tokensInUse() { let n = 0; for (const e of this.enemies) if (e.token && !e.dead) n++; return n; }
  /** attack tokens on offer: none while a guided moment holds the camera (grace: robots hold fire) */
  maxTokens() { return this.guide.frame.grace ? 0 : (this.difficulty === 'ironclad' ? 3 : T.combat.attackTokens); }
  overclockMove() { return this.overclock > 0 ? 1.08 : 1; }
  hitstop(t: number) { this.time.hitstop = Math.max(this.time.hitstop, t); }
  /** Gunfire heard through walls. Robots put away for a later fight don't answer it. */
  alertNear(p: THREE.Vector3, r: number) { for (const e of this.enemies) if (!e.dead && !(e.stowed && e.hold) && e.pos.distanceTo(p) < r) e.alert(); }
  /** what a first kill leaves behind, made while the level loads */
  rehearse() { this.fx.rehearse(this.enemies.map((e) => e.root)); this.dropModels.rehearse(); castShadows(this.scene); }

  spawnEnemy(type: EnemyType, pos: THREE.Vector3, alerted = false, wave?: WaveRun, arrival = true) {
    const make = ENEMY_TYPES[type];
    if (!make) throw new Error('unknown enemy type ' + type);
    const e = make(this);
    e.spawn(pos);
    if (alerted) e.alerted = true;
    (e as Enemy & { wave?: WaveRun }).wave = wave;
    wave?.alive.add(e);
    this.enemies.push(e);
    if (arrival) {
      this.fx.sparkBurst(e.chest, { x: 0, y: -1, z: 0 } as THREE.Vector3, 20, 0xa9c7ff, 5);
      this.fx.flash(e.chest, 0xa9c7ff, 15, 6, 0.2);
    }
    this.script.onEnemySpawn?.(e);
    return e;
  }
  private drops(e: Enemy, mult: number) {
    const n = Math.round((e.type === 'wasp' ? 1.5 : e.type === 'prime' ? 12 : e.dropValue) * this.diff.drops * mult * (1 + Math.min(this.chain, 8) * 0.08));
    for (let i = 0; i < n; i++) {
      const lowHp = this.player.health < 50;
      const kind = Math.random() < (lowHp ? 0.6 : 0.4) ? 'health' : 'cells';
      this.addPickup(kind, e.chest.clone(), kind === 'health' ? 10 : 20, true);
    }
    if (e.type !== 'wasp' && this.weapons.owned.has('lance') && Math.random() < 0.3) this.addPickup('lance', e.chest.clone(), 0, true);
    // heavies carry Nova shells once you have the launcher
    if (this.weapons.owned.has('nova') && (e.type === 'hauler' || e.type === 'torch' || e.type === 'bulwark') && Math.random() < (e.type === 'hauler' ? 1 : 0.25)) this.addPickup('shells', e.chest.clone(), e.type === 'hauler' ? 3 : 1, true);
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
    this.stats.kills++; if (this.director.owns(e)) this.stats.squadKills++;
    const ownWreck = e.shatter(d, false);
    if (!ownWreck) {
      this.fx.breakApart(e.root, c.clone().addScaledVector(d.dir, -0.6), e.type === 'wasp' ? 6 : 8);
      this.fx.explosion(c, 0xff9a40, e.type === 'wasp' ? 1.2 : 2);
    }
    this.stationHeat.add(T.heat.wreck * this.heatMass(e), 'wreck'); // a robot destroyed the hot way burns
    if (!ownWreck) this.fx.decal(new THREE.Vector3(c.x, e.pos.y + 0.01, c.z), new THREE.Vector3(0, 1, 0), e.type === 'wasp' ? 1.5 : 3);
    for (let i = 0; i < 6; i++) this.fx.smoke.spawn(c, new THREE.Vector3(rnd(-1, 1), rnd(1, 3), rnd(-1, 1)), new THREE.Color(0.12, 0.12, 0.13), rnd(0.5, 1.2), rnd(2, 4), -0.5, 1, 1.2, 0.6);
    audio.play('enemy_die', { pos: c });
    this.hitstop(T.combat.hitstopKill);
    this.drops(e, 1);
    this.addChain(1);
    this.hud.hitmarker('kill');
    this.afterDeath(e);
  }
  /** something frozen was shattered: the cold way takes heat out of the hull */
  coldBlow(e: Enemy) {
    const shed = this.stationHeat.cool(T.heat.cryo * this.heatMass(e), 'cryo');
    if (shed > 0) this.hud.stationHeat.cryo(this.stationHeat.level, shed);
  }
  cryoBreak(e: Enemy, d: DamageInfo) {
    if (e.dead) return;
    e.destroy();
    const c = e.chest.clone();
    this.stats.kills++; this.stats.cryo++; if (this.director.owns(e)) this.stats.squadKills++;
    this.coldBlow(e);
    if (!e.shatter(d, true)) {
      this.fx.breakApart(e.root, c.clone().addScaledVector(d.dir, -0.5), 11, this.fx.iceMat);
      this.fx.shards(c, e.type === 'wasp' ? 40 : 70, this.fx.iceMat, e.type === 'wasp' ? 0.09 : 0.13, 12, e.type === 'wasp' ? 0.4 : 0.9);
      this.fx.frostCloud(c, 3);
    }
    this.fx.flash(c, 0xdff6ff, 160, 14, 0.3);
    this.fx.addTrauma(0.45); this.fx.fovPunch = -5;
    audio.play('cryo_break', { pos: c }); audio.duck(-6, 0.6);
    this.hitstop(T.combat.hitstopCryo); this.time.slowmo = T.combat.cryoSlowmoTime;
    this.drops(e, 2);
    this.addChain(2);
    this.hud.hitmarker('cryo'); this.hud.sticker('CRYO-BREAK');
    // cascade: frozen shrapnel frosts neighbours
    for (const o of this.enemies) if (!o.dead && o.nearestPart(c).c.distanceTo(c) < 2.8) o.applyFrost(55);
    if (this.def.teachesCryo && this.stats.cryo === 1) this.say('spark', 'Frozen alloy shatters. Remember that.', { priority: 'story', maxWait: 5 });
    this.afterDeath(e);
  }
  /** how much a robot weighs in the heat books (a wasp 0.6, a bulwark 1.25, a Prime 2.5): sqrt of its max hp / 90 */
  heatMass(e: Enemy) { return THREE.MathUtils.clamp(Math.sqrt(e.maxHp / 90), 0.6, 2.5); }
  /**
   * Put a hull tick on real structure around you: a few random looks (mostly level or upward, where the walls and
   * ceiling are) for a surface within reach but not at your ear. Positional, so the room tells you where the metal is.
   */
  private playHullTick(tk: HullTick) {
    const K = T.heat.ticks, eye = this.player.eye(), d = new THREE.Vector3();
    for (let i = 0; i < 5; i++) {
      d.set(rnd(-1, 1), tk.groan ? rnd(0.5, 1) : rnd(-0.15, 1), rnd(-1, 1));
      if (d.lengthSq() < 0.05) continue;
      const hit = this.physics.ray(eye, d.normalize(), K.reach, Q_WORLD);
      if (!hit || hit.dist < K.near) continue;
      const pitch = tk.kind === 'expand' ? rnd(0.72, 0.9) : rnd(1.12, 1.38);
      audio.play(tk.groan ? 'hull_groan' : 'hull_tick', { pos: hit.point, volume: (tk.groan ? K.groanVolume : K.volume) * tk.strength, pitch: tk.groan ? pitch * 0.9 + 0.1 : pitch });
      return;
    }
  }
  /** a robot froze solid: frost takes heat out of the hull */
  onFrozen(e: Enemy) { this.stationHeat.cool(T.heat.freeze * this.heatMass(e), 'freeze'); }
  /** a robot torn away by something the level does (decompression): it breaks up flying along `dir`, no drops */
  ventEnemy(e: Enemy, dir: THREE.Vector3) {
    if (e.dead) return;
    e.destroy(); this.stats.kills++; if (this.director.owns(e)) this.stats.squadKills++;
    this.fx.breakApart(e.root, e.chest.clone().addScaledVector(dir, -1), 9);
    audio.play('enemy_part_break', { pos: e.chest });
    this.afterDeath(e);
  }
  /** take a robot out of the world without a trace (heat-director.ts: only while it can't be seen) */
  removeEnemy(e: Enemy) {
    if (e.dead) return;
    e.destroy();
    e.root.removeFromParent();
    const w = (e as Enemy & { wave?: WaveRun }).wave;
    w?.alive.delete(e);
  }
  private afterDeath(e: Enemy) {
    const w = (e as Enemy & { wave?: WaveRun }).wave;
    w?.alive.delete(e);
    this.script.onEnemyDeath?.(e);
  }
  onWallSlam(e: Enemy, _p: THREE.Vector3) { if (!this.flags.has('slam_hint')) { this.flags.add('slam_hint'); this.say('spark', "It's stunned — hit the power cell on its back!", { priority: 'urgent', valid: () => !e.dead && (e as Bulwark).mode === 'stunned' }); } void e; }

  // ------------------------------------------------------------------ narrative
  say(who: Speaker, text: string, opts?: LineOpts) { return this.dialogue.say(who, text, opts); }
  /** SPARK installs the readout once. Restoring an unlocked run brings it up without its arrival. */
  unlockHeatReadout(scanIn = true) {
    if (this.disposed || this.def.heatReadout === 'off' || this.flags.has('heat_readout')) return;
    this.flags.add('heat_readout');
    this.hud.stationHeat.show(this.stationHeat, scanIn, !!this.guide.active);
    this.onHeatReadoutUnlocked?.();
  }
  /**
   * A guided moment (STORY.md Part 5): letterbox, turn the view to `target`, hold it while `lines` play, hand control
   * back. Movement, look and fire are held for its length; hold Space to skip. `target` is a point, an object (followed
   * as it moves) or a function. Waits its turn behind a moment already running. Put the scene's end state in `onEnd`:
   * it runs however the moment ends (played out, skipped, hit, died, cancelled), so a skip never leaves the world
   * half-changed.
   */
  guided(target: THREE.Vector3 | THREE.Object3D | V3 | (() => THREE.Vector3), lines: GuideLine[] = [], opts: Omit<GuideOpts, 'target' | 'lines'> = {}): GuideHandle {
    const aim = target instanceof THREE.Object3D ? (() => { const v = new THREE.Vector3(); return () => target.getWorldPosition(v); })()
      : Array.isArray(target) ? new THREE.Vector3(...target) : target;
    return this.guide.start({ ...opts, target: aim, lines });
  }
  /** has a door keyed to this card been opened yet? */
  doorOpened(card: Card) { return this.doors.some((d) => d.def.card === card && d.open > 0.5); }
  start() {
    this.started = true; this.stats.start = this.time.now;
    this.hud.cards(this.cards);
    this.script.start?.();
    audio.startAmbience();
    audio.prepareMusic(this.script.tracks ?? []);
    if (this.script.quietStart) audio.stopMusic(); else audio.startMusic();
  }
  podWindow: PodWindow | null = null;
  /** a weapon picked up for the first time */
  onWeapon(id: WeaponId) { this.script.onWeapon?.(id); }
  /** a boss (enemies.ts) entered a new phase */
  onBossPhase(e: Enemy, phase: number) { this.script.onBossPhase?.(e, phase); }
  playerDied() {
    const p = this.player;
    p.climb.reset(); p.mantle = null;
    this.handGear.reset(); this.weapons.letDown();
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
    this.handGear.reset(); this.weapons.letDown(); this.weapons.resetReload();
    this.weapons.cells = Math.max(this.weapons.cells, 60);
    this.projectiles.clearEnemy();
    for (const x of this.systems.values()) x.clear?.();
    this.sleepers.finishRun(); // a loss you died during has landed in full by the time you're back
    // clear the spawn: robots camping the checkpoint get moved to their own wave's spawn points (never shoved blindly into a wall)
    this.director.respawn();
    for (const e of this.enemies) { e.releaseToken(); if (e.pos.distanceTo(p.pos) < 8 && e.type !== 'prime' && !this.director.owns(e)) { const w = (e as Enemy & { wave?: WaveRun }).wave; const spot = w && this.recoverySpot(w, e, 10); if (spot) e.warp(spot); } }
    this.hud.setFrost(0);
    this.script.onRespawn?.();
  }

  /** one-line "what now" for the pause screen */
  objectiveText(): string { return this.script.objective?.() ?? ''; }

  /** footstep sound for the surface under a point */
  stepSound(p: THREE.Vector3): 'step_plate' | 'step_grate' | 'step_rubber' | 'step_tile' | 'step_concrete' | 'step_ice' {
    if (this.player.onIce) return 'step_ice';
    const m = LevelBuilder.surfaceAt(this.level, p.x, p.y, p.z);
    if (m === 'rubberTile' || m === 'rubber' || m === 'padded' || m === 'medGrip') return 'step_rubber';
    if (m === 'lino' || m === 'tileWhite' || m === 'medEpoxy' || m === 'slate') return 'step_tile';
    return m === 'grate' ? 'step_grate' : m === 'concrete' ? 'step_concrete' : m === 'ice' ? 'step_ice' : 'step_plate';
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
    if (id.startsWith('secret_')) { const s = id.slice(7); this.stats.secrets.add(s); this.hud.toast(`SECRET FOUND  ${this.stats.secrets.size}/${this.def.secrets}`, 2); audio.play('ui_confirm'); }
    // the level may refuse an event that isn't ready yet (the lift before the purge is over): it stays un-fired
    if (this.script.onEmit?.(id) === false) { this.flags.delete('ev:' + id); this.flags.delete(id); return; }
    for (const w of this.waves) if (w.def.trigger === id && w.idx < 0) { w.idx = 0; w.delay = w.def.arrive ? 0.5 : 0.2; }
    for (const p of this.pickups) if (p.lockedUntil === id) this.releasePickup(p);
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
  /** the level is over (the screen is black): show the report */
  finishLevel() {
    if (this.finished) return;
    if (!this.stats.end) this.stats.end = this.time.now;
    this.finished = true; this.onFinish?.();
  }
  /** steer fog, ambient and exposure to a zone's (call again after a script changes the zone's look) */
  zoneAtmosphere(z: Zone | null = this.zone) {
    if (!z) return;
    this.fogTarget.set(z.fog); this.fogDensityTarget = z.fogDensity;
    this.ambTarget.sky.set(z.sky ?? 0x8fa6c0); this.ambTarget.ground.set(z.ground ?? 0x1a1612); this.ambTarget.k = z.amb ?? 0.35; this.ambTarget.exposure = z.exposure; this.ambTarget.rich = z.rich ?? 0;
  }
  /** re-pick which lamps the pooled lights show now (after recolouring or moving lamps) */
  refreshLights() { this.lampTimer = 0; }
  /** run fn after `seconds` of game time */
  after(seconds: number, fn: () => void) { this.timers.push({ t: seconds, fn }); }
  // ------------------------------------------------------------------ main update
  update(rawDt: number) {
    const dtReal = Math.min(rawDt, 1 / 20);
    this.time.real += dtReal;
    // who may move, look and act is the restraints' business (game.restraint: the thaw, a guided moment, a lift)
    if (this.started) this.steer(dtReal);
    if (this.time.hitstop > 0) { this.time.hitstop -= dtReal; this.render_only(dtReal, true); return; }
    if (this.time.slowmo > 0) { this.time.slowmo -= dtReal; this.time.scale = T.combat.cryoSlowmo; } else this.time.scale += (1 - this.time.scale) * Math.min(1, dtReal * 10);
    audio.setTimeScale(this.time.scale);
    const dt = dtReal * this.time.scale;
    this.time.now += dt;

    if (this.started) {
      if (this.guidedClimb && this.guide.active && this.player.climb.active)
        this.player.update(dt * this.guidedClimb / T.climb.speed, CLIMB_UP);
      else this.player.update(dt, this.restraint.allows('move') ? this.input : STILL);
      this.handGear.update(dt, this.input);
      this.weapons.update(dt, this.input);
    }
    this.physics.world.timestep = Math.max(1 / 240, dt);
    this.physics.step();
    const ceasefire = this.script.hostilitiesHeld?.() ?? false;
    this.quietBeat(ceasefire);
    for (const e of this.enemies) if (!e.dead) e.update(dt, ceasefire);
    this.enemies = this.enemies.filter((e) => !e.dead);
    this.director.update(dt);
    this.recoverFallen();
    this.cullEnemies(dtReal);
    this.projectiles.update(dt);
    for (const x of this.systems.values()) x.update(dt);
    this.updateWorld(dt);
    this.waterEffects?.update(dt, this.player.pos);
    // Zone culling works through layer 0. An object nobody can see doesn't move.
    for (const { object, update } of this.level.live) if (update && object.layers.isEnabled(0)) update(dt, this.player.pos);
    this.runTimers(dt);
    this.stationHeat.update(dt);
    this.sleepers.update(dt);
    for (const tk of this.hullTicks.update(dt, this.stationHeat.level)) this.playHullTick(tk);
    this.script.update?.(dt, dtReal);
    this.updateNarrative(dtReal);
    this.render_only(dtReal);
    // Once the camera is placed: a restart or a cutaway jumps it, and plants pick their leaves by its distance.
    this.foliage?.update(dt, this.camera.position, [
      { pos: this.player.pos, centerY: PLAYER_CENTER, halfH: T.player.halfHeight, radius: T.player.radius },
      ...this.enemies,
    ], this.camera.getWorldDirection(this.foliageView));
    this.input.endFrame();
  }
  /** the visor's focus: F, the right button or L2, on whatever you look at */
  private magnify(dt: number, guided: boolean) {
    const { input: inp, player: p, restraint: r } = this;
    const allowed = !guided && !p.dead && !p.handsBusy && !this.handGear.engaged && r.allows('look') && r.allows('move') && !inp.fire && !inp.firePressed;
    const change = this.focus.step(dt, { key: inp.focusKey, pad: inp.padFocus, allowed });
    if (change) audio.play(change === 'in' ? 'focus_in' : 'focus_out');
    if (this.focus.amount === 1) this.flags.add('did_focus');
  }
  /** who points the camera this frame: a guided moment (the mouse only nudges it on a leash) or you */
  private steer(dt: number) {
    const inp = this.input, s = this.settings;
    const f = this.guide.update(dt, { dYaw: -inp.mouseDX * s.sensitivity, dPitch: -inp.mouseDY * s.sensitivity * (s.invertY ? -1 : 1), skip: inp.down('Space') });
    this.magnify(dt, f.owns);
    if (f.owns) {
      if (!this.restraint.holding('guide')) this.restraint.hold('guide');
      inp.takeLook(); inp.lookDX = inp.lookDY = 0;
      this.player.yaw = f.yaw; this.player.pitch = f.pitch;
    } else {
      this.restraint.release('guide');
      if (this.restraint.allows('look')) this.player.look(inp, f.lookScale * this.focus.look(inp.padFocus ? T.pad.precision : 1));
    }
  }
  /** `held`: a hitstop, when the world (and its physics) stands still */
  private render_only(dt: number, held = false) {
    this.fx.glow.lens(this.camera.zoom); this.fx.smoke.lens(this.camera.zoom);
    this.fx.update(dt * this.time.scale, this.camera, held);
    this.player.applyCamera(this.camera, 1);
    this.script.camera?.(this.camera); // the view may ride something that moves (your pod's capsule swinging upright)
    const { shot } = this.guide.frame;
    this.vmScene.visible = !shot; // nothing of the player may show in a shot: no gun, no hands
    if (shot) { // a guided moment has cut away
      this.camera.position.copy(shot.eye);
      this.camera.lookAt(shot.at.x, shot.at.y, shot.at.z);
      this.camera.fov = T.guided.shotFov;
      this.camera.updateProjectionMatrix();
    }
    this.dropModels.update(this.pickups, this.camera);
    this.weapons.renderHands(dt);
    this.lightWeapons(dt);
    this.post.setFocus(Math.max(this.guide.frame.focus, this.focus.amount * T.focus.vignette));
    const fw = this.player.forward();
    audio.setListener(this.player.eye(), fw, { x: 0, y: 1, z: 0 });
    audio.placeSpark(this.spark.position);
    this.movers.length = 0;
    for (const e of this.enemies) if (e.whirr && !e.dead && e.frozen <= 0 && e.root.visible) this.movers.push(e as Enemy & Mover);
    for (const p of this.projectiles.list) if (p.active && p.enemy) this.movers.push(p);
    audio.update(dt, this.movers, !!shot, this.guide.busy);
    this.hud.update(this, dt);
  }

  /** every world light that can fall on your weapon: the lamp pool, the shadowed spots and transient flashes */
  private lightWeapons(dt: number) {
    if (!this.lightSources.length) this.lightSources = [...this.lightPool, ...this.spotPool, ...this.fx.lights.map((l) => l.light)];
    this.viewLight.update(dt, this.camera, this.lightSources, this.hemi, (a, b) => this.physics.los(a, b));
  }

  /** a sealed door falls shut: the latch lets go with a hiss, it drops (accelerating), and lands with a boom that
   *  shakes dust off the lintel. Nobody is cut in half: anyone in the doorway is shoved out to their own side first,
   *  and it waits, held overhead, until the doorway is clear */
  private dropBulkhead(d: Door, dt: number) {
    const p = this.player, s = d.def.size, x = d.def.axis === 'x';
    const n = x ? p.pos.z - d.base.z : p.pos.x - d.base.x, lat = x ? p.pos.x - d.base.x : p.pos.z - d.base.z;
    const inWay = Math.abs(n) < 0.95 && Math.abs(lat) < (x ? s[0] : s[2]) / 2 + 0.3 && p.pos.y < d.base.y + s[1] / 2 && p.pos.y > d.base.y - s[1] / 2 - 0.5;
    if (d.slam === undefined || d.slam === 0) { d.slam = 0.01; audio.play('pod_hiss', { pos: d.base, volume: 0.8, pitch: 0.8 }); }
    if (inWay) {
      const sg = Math.sign(n) || 1, push = new THREE.Vector3(x ? 0 : sg, 0, x ? sg : 0).multiplyScalar(7);
      p.shove.copy(push);
      if (d.open < 0.8) { d.slam = 0.01; return; }
    }
    d.slam += dt * 9;
    d.open = Math.max(0, d.open - d.slam * dt);
    if (d.open > 0) return;
    d.slam = 0;
    const dist = p.eye().distanceTo(d.base);
    audio.play('bulkhead_slam', { pos: d.base }); this.fx.addTrauma(Math.max(0, 0.4 - dist * 0.014));
    // dust shaken off the lintel and puffed out along the sill on both faces
    const along = new THREE.Vector3(x ? 1 : 0, 0, x ? 0 : 1), across = new THREE.Vector3(x ? 0 : 1, 0, x ? 1 : 0), w = x ? s[0] : s[2], floor = d.base.y - s[1] / 2;
    for (let i = 0; i < 26; i++) for (const side of [-1, 1]) {
      const at = d.base.clone().addScaledVector(along, rnd(-w / 2, w / 2)).addScaledVector(across, side * 0.35);
      if (i % 2) { at.y = floor + 0.05; this.fx.smoke.spawn(at, across.clone().multiplyScalar(side * rnd(1.5, 3.5)).add(new THREE.Vector3(0, rnd(0.1, 0.5), 0)), new THREE.Color(0.42, 0.4, 0.37), rnd(0.2, 0.45), rnd(1.2, 2.2), -0.05, 2.2, 0.9, 0.2); }
      else { at.y = floor + s[1] + 0.1; this.fx.smoke.spawn(at, new THREE.Vector3(0, -rnd(0.3, 1), 0), new THREE.Color(0.5, 0.48, 0.44), rnd(0.15, 0.3), rnd(1.5, 3), 0.6, 1.2, 0.3, 0.16); }
    }
    for (const side of [-1, 1]) this.fx.sparkBurst(d.base.clone().addScaledVector(along, side * w / 2).setY(floor + 0.05), { x: 0, y: 1, z: 0 } as THREE.Vector3, 10, 0xffc080, 4);
  }

  private updateWorld(dt: number) {
    const p = this.player, eye = p.eye();
    // chain / overclock
    this.chainT -= dt; if (this.chainT <= 0) this.chain = 0;
    this.overclock = Math.max(0, this.overclock - dt);
    // doors
    for (const d of this.doors) {
      const near = eye.distanceTo(d.base) < 4.6;
      const allowed = this.doorAllowed(d);
      const requested = this.doorHolds.has(d.def.id) || (!this.doorShuts.has(d.def.id) && (d.def.openOn ? this.flags.has(d.def.openOn) : near));
      const want = requested && allowed ? 1 : 0;
      const prev = d.open;
      if (this.sealed.has(d.def.id) && d.open > 0) this.dropBulkhead(d, dt);
      else d.open += Math.sign(want - d.open) * Math.min(Math.abs(want - d.open), dt * (d.def.hatch ? 1 / d.def.hatch.seconds : 2.6));
      if (!this.sealed.has(d.def.id)) doorSound(prev, d.open, d.base, d.def.hatch ? 'hatch' : 'leaf');
      if (near && !allowed && this.time.now - d.warned > 2.5 && !p.dead
        && walkingInto({ pos: d.base, size: d.def.size, axis: d.def.axis }, { feet: p.pos, eye, wish: p.wish, facing: p.forward() })) {
        const why = this.doorRefusal(d);
        if (why !== null) {
          d.warned = this.time.now; d.denied = 1.2; audio.play('door_locked', { pos: d.base });
          this.hud.lockMsg(why, d.def.card && !this.cards.has(d.def.card) ? d.def.card : undefined);
        }
      }
      d.denied = Math.max(0, d.denied - dt);
      const red = !allowed || (d.def.openOn !== undefined && !requested), blink = d.denied > 0 && Math.sin(this.time.real * 30) < 0;
      d.lamp.emissive.setHex(red ? 0xff1a20 : 0x30ff70); d.lamp.emissiveIntensity = blink ? 0.2 : red ? 2.6 : 2.2;
      const at = doorPlace(d.def, d.open, d.mesh.position);
      for (const l of (d.mesh.userData.lamps ?? []) as THREE.Mesh[]) l.position.y = d.def.size[1] / 2 + 0.42 - (at.y - d.base.y);
      d.body.setNextKinematicTranslation(at);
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
      const drop = c.drop;
      if (drop?.hop) { // glancing off: a short skid and topple-back onto its base at the clear spot
        const h = drop.hop; h.t = Math.min(1, h.t + dt / 0.34);
        const e = 1 - (1 - h.t) * (1 - h.t);
        c.mesh.position.lerpVectors(h.from, h.to, e).y += Math.sin(h.t * Math.PI) * 0.35;
        c.mesh.rotation.z = h.spin * Math.sin(h.t * Math.PI) * 0.7;
        if (h.t >= 1) { c.mesh.position.copy(h.to); c.mesh.rotation.z = 0; delete c.drop; audio.play('land_heavy', { pos: c.pos, volume: 0.8 }); }
      } else if (drop) {
        drop.v += dt * 14; drop.age += dt;
        c.mesh.position.y = Math.max(drop.floorY, c.mesh.position.y - drop.v * dt);
        c.pos.y = c.mesh.position.y + CANISTER_HALF.y;
        c.collider?.setTranslation({ x: c.pos.x, y: c.pos.y, z: c.pos.z });
        const k = THREE.MathUtils.clamp((c.mesh.position.y - drop.floorY) / 9, 0, 1), m = drop.marker;
        m.scale.setScalar(1 + k * 2.2);
        (m.material as THREE.MeshBasicMaterial).opacity = Math.min(1, drop.age * 4) * (0.55 + 0.45 * Math.sin(drop.age * 22));
        if (c.mesh.position.y <= drop.floorY) this.landCanister(c, drop);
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
      if (pk.racked) {
        if (p.dead) continue;
        const toRack = pk.pos.clone().sub(eye), distance = toRack.length();
        if (distance >= 2) continue;
        const clear = distance <= 0.015 || !this.physics.ray(eye, toRack.normalize(), distance - 0.015, Q_WORLD);
        if (clear && this.collectPickup(pk)) {
          pk.taken = true; pk.mesh.removeFromParent();
        }
        continue;
      }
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
    const z = this.level.zones.find((zz) => inBox(p.pos, zz.min, zz.max, 0.2) && (!zz.plan || insidePoly(zz.plan, p.pos.x, p.pos.z)));
    this.showZones(z ?? this.zone);
    if (z && z !== this.zone) {
      this.zone = z;
      this.showZones(z);
      audio.setReverb(z.reverb);
      const cue = this.script.musicCue?.(z); if (cue) audio.setMusicCue(cue);
      this.zoneAtmosphere(z);
      if (!this.flags.has('zone:' + z.id)) { this.flags.add('zone:' + z.id); if (!z.quiet) this.hud.zone(z.name); }
      if (this.script.checkpointAllowed ? this.script.checkpointAllowed(z) : !this.flags.has('lockdown_active')) { this.checkpoint.pos.copy(v3(z.checkpoint)); this.checkpoint.yaw = z.yaw; }
    }
    (this.scene.fog as THREE.FogExp2).color.lerp(this.fogTarget, Math.min(1, dt * 1.5));
    const fog = this.scene.fog as THREE.FogExp2; fog.density += (this.fogDensityTarget - fog.density) * Math.min(1, dt * 1.5);
    (this.scene.background as THREE.Color).copy(fog.color).multiplyScalar(0.3);
    const ka = Math.min(1, dt * 1.2);
    this.hemi.color.lerp(this.ambTarget.sky, ka); this.hemi.groundColor.lerp(this.ambTarget.ground, ka); this.hemiK += (this.ambTarget.k - this.hemiK) * ka; this.hemi.intensity = this.hemiK * (0.25 + 0.75 * this.mains);
    breathe(this.time.now, this.mains);
    this.exposure += (this.ambTarget.exposure - this.exposure) * ka; this.rich += (this.ambTarget.rich - this.rich) * ka; this.shade = Math.max(0, this.shade - dt * 7); this.post.setExposure(this.exposure * (1 - 0.3 * Math.min(1, this.shade)), this.rich);
    // Grav-Lifts: standing on the pad, or touching down on it with a jump already queued (which bounces you off the
    // same frame you land, so 'grounded' alone would miss it)
    const touched = p.grounded || this.time.now - p.landedAt < 0.15;
    const lifts = this.script.gravLiftsHeld?.() ? [] : this.level.lifts;
    for (const l of lifts) if (touched && !p.launched && Math.hypot(p.pos.x - l.from[0], p.pos.z - l.from[2]) < 1.2 && Math.abs(p.pos.y - l.from[1]) < 0.6) {
      p.launch(v3(l.to));
      this.fx.sparkBurst(p.pos, { x: 0, y: 1, z: 0 } as THREE.Vector3, 20, 0x5fe3f0, 6);
      for (let i = 0; i < 20; i++) this.fx.glow.spawn(p.pos.clone().add(new THREE.Vector3(rnd(-0.8, 0.8), 0.1, rnd(-0.8, 0.8))), new THREE.Vector3(0, rnd(6, 12), 0), new THREE.Color(0x5fe3f0), 0.1, 0.5, 0, 1);
    }
    // every working pad breathes a slow column of motes, so you can read a Grav-Lift from across the room
    for (const l of lifts) {
      if (Math.abs(l.from[0] - p.pos.x) + Math.abs(l.from[2] - p.pos.z) > 40 || Math.random() > dt * 14) continue;
      const a = rnd(0, Math.PI * 2), r = rnd(0.1, 0.75);
      this.fx.glow.spawn(new THREE.Vector3(l.from[0] + Math.cos(a) * r, l.from[1] + 0.1, l.from[2] + Math.sin(a) * r), new THREE.Vector3(0, rnd(1.2, 2.6), 0), new THREE.Color(0x5fe3f0), rnd(0.025, 0.05), rnd(0.9, 1.5), 0, 1);
    }
    for (const pit of this.level.pits) if (inBox(p.pos, pit.min, pit.max) && !p.dead) {
      p.damage(15); p.teleport(v3(pit.respawn), 0);
      if (!this.flags.has('pit_hint')) { this.flags.add('pit_hint'); this.say('spark', 'Your suit has thrusters. SHIFT to dash — jump, then dash across.', { priority: 'urgent', maxWait: 5, valid: () => !this.flags.has('did_dash') }); }
    }
    p.onIce = this.level.iceFloors.some((f) => inBox(p.pos, f.min, f.max));
    if (p.pos.y < -30 && !p.dead) p.teleport(this.checkpoint.pos, this.checkpoint.yaw);
    // waves
    const quiet = this.script.hostilitiesHeld?.() ?? false;
    if (quiet) this.hud.hostiles(-1, []);
    else this.superviseWaves(dt);
    this.advanceWaves(dt, quiet);
    const sw = (this.screenWorld ??= { heat: this.stationHeat, eye: new THREE.Vector3(), frustum: new THREE.Frustum(), now: 0, frame: 0, sleepers: this.sleepers, mains: 1 });
    sw.eye.copy(this.camera.position); sw.now = this.time.real; sw.frame++; sw.mains = this.mains; // the real view (it may ride a moving pod)
    sw.frustum.setFromProjectionMatrix(this._pv.multiplyMatrices(this.camera.projectionMatrix, this.camera.matrixWorldInverse));
    for (const sc of this.screens) { sc.update(dt, this.flags.has('lockdown_active'), sw); sc.track?.(p.pos); }
    // lamps -> pooled lights (stable slots + crossfades: see updateLightPool)
    const { shot } = this.guide.frame;
    this.updateLightPool(dt, shot ? new THREE.Vector3().copy(shot.eye) : eye); // the lights go with the camera
    // spark companion
    if (!this.script.placeSpark?.(dt)) {
      const right = new THREE.Vector3(Math.cos(this.player.yaw), 0, -Math.sin(this.player.yaw));
      const fwd = new THREE.Vector3(-Math.sin(this.player.yaw), 0, -Math.cos(this.player.yaw));
      const st = eye.clone().addScaledVector(right, 1.25).addScaledVector(fwd, 1.5).add(new THREE.Vector3(0, 0.55 + Math.sin(this.time.now * 2) * 0.06, 0));
      if (this.physics.los(eye, st)) this.spark.position.lerp(st, Math.min(1, dt * 4)); else this.spark.position.lerp(eye.clone().add(new THREE.Vector3(0, 0.4, 0)), Math.min(1, dt * 6));
      this.spark.lookAt(this.spark.position.clone().add(fwd));
    }
    this.sparkEye.emissiveIntensity = 3 + (this.dialogue.speaking === 'spark' ? Math.abs(Math.sin(this.time.real * 18)) * 6 : 0);
    // music intensity
    let threat = 0;
    for (const e of this.enemies) if (e.alerted && !e.dead && e.pos.distanceTo(p.pos) < 35) threat += e.type === 'wasp' ? 0.18 : e.type === 'prime' ? 1 : e.threat;
    let want = Math.min(0.75, threat) + Math.min(0.2, this.chain * 0.04);
    if (this.flags.has('lockdown_active')) want = Math.max(want, 0.85);
    const inbound = this.director.inbound;
    if (inbound && !inbound.squad.hushed) want = Math.max(want, 0.45 + 0.3 * inbound.squad.t / T.reinforce.warn); // the score leans in as the doors count down
    if (this.script.musicHeld?.()) want = 0;
    this.musicIntensity += (want - this.musicIntensity) * Math.min(1, dt * (want > this.musicIntensity ? 2 : 0.25));
    audio.setMusicIntensity(this.musicIntensity);
    if (p.dead) { this.deathT -= dt / Math.max(0.2, this.time.scale); if (this.deathT <= 0) this.respawn(); }
  }
  /**
   * Waves move on a stage when the last stage is dead. Never during a quiet beat (`quiet`: the level's
   * hostilitiesHeld): a stage released then would walk into a story moment, so it waits for the beat to end.
   */
  advanceWaves(dt: number, quiet: boolean) {
    if (quiet) return;
    for (const w of this.waves) {
      if (w.idx < 0 || w.done) continue;
      if (w.alive.size !== 0) continue;
      w.delay -= dt;
      if (w.delay > 0) continue;
      if (w.idx >= w.def.waves.length) { w.done = true; if (w.def.onDone) this.emit(w.def.onDone); continue; }
      if (w.stages.length) for (const e of w.stages[w.idx]) { if (e.dead) continue; e.hold = false; w.alive.add(e); e.release(); e.alert(); }
      else for (const s of w.def.waves[w.idx]) this.spawnEnemy(s.type, v3(s.pos), true, w);
      w.idx++; w.delay = 1.6;
      this.script.onWaveStage?.(w.def.id, w.idx);
    }
  }
  private fogDensityTarget = 0.03;
  private wasHeld = false;
  /** a quiet beat (the level's hostilitiesHeld) starting: robots hold fire, and nothing they already fired may land */
  quietBeat(held: boolean) {
    if (held && !this.wasHeld) { this.projectiles.clearEnemy(); for (const e of this.enemies) if (!e.dead) e.standDown(); }
    this.wasHeld = held;
  }

  /**
   * Occlusion culling for robots: a swarm behind a wall still costs a draw call per part (and again per shadow map).
   * A few rays from the eye to points on each robot (top, middle, feet): if none has a clear line, it isn't drawn.
   * It shows the frame a line opens, and hides only after 0.4 s out of sight, so nothing pops in at a doorway.
   */
  /** a robot that slipped through a floor falls forever and, in a wave, never dies: the wave can't clear. Any robot
   * (waiting or fighting) found far below where it spawned goes back to its spawn point, which is known to be solid. */
  private recoverFallen() {
    for (const e of this.enemies) {
      if (e.dead || e.suspended || e.stowed || this.director.owns(e)) continue; // squad robots: the Director recalls them, never warps
      if (Number.isFinite(e.pos.x + e.pos.y + e.pos.z) && e.pos.y > e.home.y - FALL_LIMIT) continue;
      e.warp(e.home);
    }
  }
  private cullEnemies(dt: number) {
    const eye = this.player.eye(), pts = [0.95, 0.5, 0.08];
    for (const e of this.enemies) {
      const d = e.pos.distanceTo(eye), r = Math.max(e.radius, 0.4), h = e.centerY * 2 + e.halfH;
      let seen = d < 6 || e.boss; // a boss is too big for three rays to judge (and the fight is about seeing it)
      const own = seen ? null : e.sightPoints();
      if (own) seen = own.some((p) => this.physics.los(eye, p));
      else if (!seen && d < 160) for (const k of pts) { const p = new THREE.Vector3(e.pos.x, e.pos.y + h * k + (k > 0.9 ? r * 0.5 : 0), e.pos.z); if (this.physics.los(eye, p)) { seen = true; break; } }
      e.hidden = seen ? 0 : e.hidden + dt;
      const show = e.hidden < 0.4;
      if (e.root.visible !== show) e.root.visible = show;
      // far robots: no shadow (a 2 m shadow 25 m away is a few pixels, and every caster is another call per shadow map),
      // and beyond 38 m their small parts (bolts, hoses, lenses) drop out. Bosses keep everything.
      const near = d / this.camera.zoom, lod = e.boss ? 0 : near > 38 ? 2 : near > 24 ? 1 : 0;
      if (show && lod !== e.lod) { e.lod = lod; this.applyLod(e); }
    }
  }
  /** enemy level of detail: 0 full, 1 no shadows, 2 no shadows and no small parts */
  private applyLod(e: Enemy) {
    e.root.traverse((o) => {
      const m = o as THREE.Mesh; if (!m.isMesh) return;
      if (m.userData.castShadow0 === undefined) { m.userData.castShadow0 = m.castShadow; const g = m.geometry; if (!g.boundingSphere) g.computeBoundingSphere(); m.userData.small = (g.boundingSphere?.radius ?? 1) * Math.max(m.scale.x, m.scale.y, m.scale.z) < 0.16 && !(m as THREE.SkinnedMesh).isSkinnedMesh; }
      m.castShadow = e.lod === 0 && m.userData.castShadow0;
      // through the render layer, not .visible: scripts toggle .visible on parts (blades, shields) and must keep winning
      if (m.userData.small) { if (e.lod < 2) m.layers.enable(0); else m.layers.disable(0); }
    });
  }

  // ------------------------------------------------------------------ light pool
  // ~40 lamps share 10 point lights (+4 spots), all casting shadows. A lamp keeps its slot while it stays relevant (hysteresis),
  // leaving lamps fade out, arriving lamps fade in, so the nearest-lamp ranking churning (doorways!) never pops light.
  // Each lamp also runs its fixture's flicker pattern, which drives the light, the glowing tube and any beam together.
  /** title screen: the station is already alive behind the menu (fixtures hum and flicker) */
  idle(dt: number) { this.time.real += dt; this.updateLightPool(dt, this.player.eye()); }
  private updateLightPool(dt: number, eye: THREE.Vector3) {
    const t = this.time.real;
    for (const l of this.lamps) {
      l.level = l.on ? flickerLevel(l.def.flicker ?? 'steady', t, l.def.seed ?? 0) * l.gain : 0;
      if (l.mat) l.mat.emissiveIntensity = l.matK * Math.max(0.03, l.level);
      if (l.beam) { const m = l.beam.material as THREE.ShaderMaterial; m.uniforms.strength.value = l.beam.userData.base * l.level; m.uniforms.time.value = t; m.uniforms.color.value.set(l.def.color); }
      if (l.motes) { const m = l.motes.material as THREE.ShaderMaterial; m.uniforms.strength.value = l.level; m.uniforms.time.value = t; m.uniforms.color.value.set(l.def.color); }
    }
    this.lampTimer -= dt;
    if (this.lampTimer <= 0) {
      this.lampTimer = 0.15;
      castShadows(this.scene); // whatever has appeared since the last look
      const lit = this.lamps.filter((l) => l.on && this.lampReaches(l));
      this.assignSlots(this.slots, lit.filter((l) => !l.def.spot), eye);
      this.assignSlots(this.spotSlots, lit.filter((l) => l.def.spot), eye);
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
    // Spot shadow maps: re-rendering all four every frame was most of the frame's draw calls. A spot that just took a new
    // lamp renders at once; otherwise one spot refreshes per frame (moving robots' shadows lag by a few frames at most).
    this.shadowTurn = (this.shadowTurn + 1) % this.spotPool.length;
    this.spotPool.forEach((l, i) => {
      const s = this.spotSlots[i]!, fresh = s.lamp !== this.shadowLamp[i];
      if (fresh) this.shadowLamp[i] = s.lamp;
      if (l.intensity > 0 && (fresh || i === this.shadowTurn || s.lamp?.moving)) l.shadow.needsUpdate = true;
    });
  }
  /** Without shadows (medium and low quality) pooled lights pass through walls: a zone with `ownLight` keeps its light
   *  in and its neighbours' out. */
  private lampReaches(lamp: Lamp) {
    const { zones } = this.level, here = this.zone;
    if (!here || !zones.some((z) => z.ownLight)) return true;
    lamp.zone ??= zoneFor(zones, lamp.pos.x, lamp.pos.y, lamp.pos.z);
    if (lamp.zone === here.id || !(here.ownLight || zones.find((z) => z.id === lamp.zone)?.ownLight)) return true;
    return here.sees?.some((s) => s.split('@')[0] === lamp.zone) ?? false;
  }
  private shadowTurn = 0; private shadowLamp: (Lamp | null)[] = [];
  private assignSlots(slots: Slot[], lamps: Lamp[], eye: THREE.Vector3) {
    const held = new Set(slots.filter((s) => s.lamp && !s.leaving).map((s) => s.lamp));
    const score = (l: Lamp) => l.pos.distanceTo(eye) - l.def.dist * 0.5 - (held.has(l) ? 4 : 0) - (l.key ? 1000 : 0); // incumbents get a 4 m head start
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
        e.hunting = stragglers;
        const lost = !Number.isFinite(e.pos.x + e.pos.y + e.pos.z) || e.pos.y < -20;
        // seen means you could actually see it: nothing solid between, and no fog or smoke the level knows about over it
        const seen = !lost && e.pos.distanceTo(this.player.pos) < 45 && this.physics.los(e.chest, eye) && !this.script.obscures?.(eye, e.chest);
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
    // HALCYON's squads count too (they are never relocated: the Director recalls its own lost robots)
    const squad = this.director.live();
    if (squad.length) { active = true; remaining += squad.length; live.push(...squad); }
    const staged = this.script.roster?.();
    if (staged) { active = true; remaining += staged.length; live.push(...staged); }
    const marked = remaining > 0 && remaining <= 3 ? live : [];
    this.hud.hostiles(active ? remaining : -1, marked);
    // the first time the HUD marks the last few, SPARK says so: the room is still shut because of them, and they're findable
    if (marked.length && !this.flags.has('told_stragglers') && !this.player.dead) {
      this.flags.add('told_stragglers');
      this.say('spark', "Stragglers. I've marked them.", { priority: 'chatter', after: 1.2, maxWait: 6, valid: () => marked.some((e) => !e.dead) });
    }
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
    if (this.started) this.dialogue.update(dt); // never behind the title: audio isn't unlocked there and nobody is listening
  }

  private runTimers(dt: number) {
    if (!this.timers.length) return;
    const due: (() => void)[] = [];
    this.timers = this.timers.filter((x) => ((x.t -= dt) > 0 ? true : (due.push(x.fn), false)));
    for (const fn of due) fn();
  }

  // ------------------------------------------------------------------ carrying gear between levels
  /** what you're carrying right now (saved as you leave a level) */
  loadout(): Loadout {
    const w = this.weapons;
    return { weapons: [...w.owned], current: w.current, cells: Math.round(w.cells), lanceAmmo: w.lanceAmmo, novaAmmo: w.novaAmmo, coolant: w.coolant, shield: this.player.shield };
  }
  /** arrive carrying this: quietly, with no pickup fanfare or SPARK's first-time lines */
  applyLoadout(l: Loadout) {
    const w = this.weapons;
    this.player.shield = Math.min(T.player.maxShield, l.shield ?? 0);
    for (const id of l.weapons) w.owned.add(id);
    w.cells = Math.min(w.maxCells, l.cells); w.lanceAmmo = Math.min(w.maxLance, l.lanceAmmo); w.novaAmmo = Math.min(w.maxNova, l.novaAmmo ?? 0); w.coolant = Math.min(w.maxCoolant, l.coolant ?? 0);
    const cur = l.current && w.owned.has(l.current) ? l.current : l.weapons[l.weapons.length - 1];
    if (cur) { w.current = cur; w.vms.get(cur)!.group.visible = true; this.hud.weapon(WEAPON_NAMES[cur]); }
  }

  // ------------------------------------------------------------------ teardown
  /**
   * Free this level: its physics world, and every GPU geometry, material and texture it made. Shared materials
   * (`keep`: the station material set and the environment map) and their textures survive for the next level.
   */
  dispose(keep: Set<THREE.Material>, keepTex: Set<THREE.Texture>) {
    if (this.disposed) return;
    this.disposed = true; this.timers = [];
    this.weapons.letDown();
    this.script.dispose?.();
    this.foliage?.dispose();
    this.fx.dispose();
    this.guide.clear(); this.restraint.clear();
    voice.stop();
    audio.setEmitters([], () => 1, () => {}); audio.setWorld(null);
    const texKeys = ['map', 'emissiveMap', 'normalMap', 'roughnessMap', 'metalnessMap', 'aoMap', 'alphaMap', 'bumpMap', 'lightMap'] as const;
    for (const m of keep) for (const k of texKeys) { const t = (m as unknown as Record<string, unknown>)[k]; if (t instanceof THREE.Texture) keepTex.add(t); }
    const mats = new Set<THREE.Material>(), geos = new Set<THREE.BufferGeometry>();
    for (const root of [this.scene, this.vmScene]) root.traverse((o) => {
      const m = o as THREE.Mesh;
      if (m.geometry) geos.add(m.geometry);
      if (m.material) for (const mm of Array.isArray(m.material) ? m.material : [m.material]) if (!keep.has(mm)) mats.add(mm);
      if ((o as THREE.InstancedMesh).isInstancedMesh) (o as THREE.InstancedMesh).dispose();
      // the garden has let go of its own already, and three can't do that twice
      if ((o as THREE.BatchedMesh).isBatchedMesh && (o as unknown as { _matricesTexture: unknown })._matricesTexture) (o as THREE.BatchedMesh).dispose();
      if ((o as THREE.SkinnedMesh).isSkinnedMesh) (o as THREE.SkinnedMesh).skeleton.dispose();
      if ((o as THREE.Light).isLight) (o as THREE.Light).dispose();
    });
    for (const g of geos) g.dispose();
    for (const m of mats) {
      for (const k of texKeys) { const t = (m as unknown as Record<string, unknown>)[k]; if (t instanceof THREE.Texture && !keepTex.has(t)) t.dispose(); }
      const u = (m as THREE.ShaderMaterial).uniforms;
      if (u) for (const x of Object.values(u)) if (x?.value instanceof THREE.Texture && !keepTex.has(x.value)) x.value.dispose();
      m.dispose();
    }
    this.scene.clear(); this.vmScene.clear();
    this.physics.owners.clear();
    this.physics.world.free();
  }

  /** the report's letter. Squad kills earn nothing and drawing squads costs the cold bonus (reinforce.ts gradeScore) */
  grade() {
    const s = this.stats;
    return gradeLetter(gradeScore({
      kills: s.kills, squadKills: s.squadKills, secrets: s.secrets.size, cryo: s.cryo, bestChain: s.bestChain, deaths: s.deaths,
      time: s.end - s.start, par: this.def.par,
      squads: this.director.active ? { called: this.director.called, budget: this.director.budget } : undefined,
    }));
  }
}
