import { ladderGeometry } from '../render/ladder';
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import type { MatName } from '../render/materials';
import { move, resolveCoplanar, type Move, type Piece } from './coplanar';
import { markPieces, readMoves, writeBake, type Bake } from './level-bake';
import { emptyMesh, fillMesh, frameOf, pack, type Frame, type Lot } from './static-lots';
import { unmade, whenMade } from '../render/later';
import { glowMaterial, ONE_GLOW } from '../render/materials/one-glow';
import { Tiered, eachTier } from '../render/tiers';
import { norm, plan, cbox, lathe, at, prof, torus, cyl, sphere, rod } from '../render/models';
import { LIGHT, type Flicker } from '../render/lighting';
import type { Physics } from './physics';
import { KEYS } from './keys';
import * as F from './furniture';
import type { EmitterDef } from '../audio/emitters';
import type { EnemyType } from './enemies';
import { makeLadder, type Ladder, type LadderOptions } from './climb';
import type { HandGearDef } from './hand-gear';
import type { SquadPortDef } from './squad-port';
import type { ReinforceDef } from './reinforce';
import type { FoliageDef } from '../render/foliage';
import type { CondensationDef, WaterEffectsDef, WaterFlowDef, WaterTankDef } from '../render/water';
import { T } from '../tuning';
import { setLevelMeshShadows } from '../render/lampshadows';

export type V3 = [number, number, number];
const v = (a: V3) => new THREE.Vector3(a[0], a[1], a[2]);

export type Reverb = 'corridor' | 'hall' | 'vault' | 'ward';
/** quiet: no name banner when you first walk in (the opening room) */
/** sees: the other zones visible from this one (through openings; 'D@dDG': only while door dDG is open, or through opening dDG). When a level's zones list them, its static geometry is
 *  merged per zone and only the zones in view are drawn (a hand-written potentially-visible set) */
export interface Zone { id: string; name: string; quiet?: boolean; min: V3; max: V3; reverb: Reverb; fog: number; fogDensity: number; /** 0..1 how cold the air is: your breath fogs the visor and lingers (default: tuning visor.breathColdDefault) */ cold?: number; checkpoint: V3; yaw: number; exposure: number; /** 0..1 more saturated and contrasty, for a warm living place (post.ts) */ rich?: number; sky?: number; ground?: number; amb?: number; sees?: string[];
  /** the room's outline, where its box would also cover a neighbour: only points inside it count as this zone */
  plan?: [number, number][];
  /** its walls stop light: its lamps shine only in zones that see it, and only lamps from zones it sees shine inside */
  ownLight?: boolean }
export type Card = 'cyan' | 'amber';
export interface DoorDef {
  id: string; pos: V3; size: V3; card?: Card; axis: 'x' | 'z'; lockedUntil?: string; window?: boolean;
  /** Optional art for the moving leaf, centred on its X/Y face and using a material registered by the level. */
  leaf?: { mat: string; geometry: THREE.BufferGeometry; /** its window, in the shared `glass` */ glass?: THREE.BufferGeometry };
  /** A pressure hatch, with no status lamps: it draws back `recess` metres along its axis, then rises behind the wall. */
  hatch?: { recess: number; lift: number; seconds: number };
  /** Its status lamps stay over the opening instead of riding up with the leaf. For tall rooms, where they would hang in the air. */
  lampStays?: boolean;
  /** opens on this event and stays open even after the player leaves */
  openOn?: string;
  /** The only way to see from one side to the other: the room beyond is drawn while there is a clear line from the eye to the
   *  opening, not whenever the door is open, and only what lies beyond it as seen from there. For doors that stay open
   *  between two costly rooms. */
  sight?: boolean;
}
/** A way through with no door, named in `sees` as a door is: what it says of `sight` holds for it always. `size` is the clear
 * opening, and `axis` a door's. */
export interface OpeningDef { id: string; pos: V3; size: V3; axis: 'x' | 'z'; /** stands square across a slanting mouth, for the view through it only: not a doorway to walk by */ askew?: boolean }
/** stack: a pile of cast ingots (breaks into ingots) */
export interface FractDef {
  id: string; min: V3; max: V3; kind: 'glass' | 'ice' | 'panel' | 'crate' | 'stack'; hp: number; secret?: string;
  /** turn the box about its centre (min/max are then the box before turning) */
  yaw?: number;
  /** a glass pane's corner radius (your pod's canopy is moulded round) */
  round?: number;
  /** its own look instead of a plain box: chunks of parts in the box's frame (centre origin, before yaw), already UV'd
   *  (LevelBuilder.prep). Drawn merged; when it breaks, each chunk falls as one rigid piece. */
  chunks?: { mat: string; g: THREE.BufferGeometry }[][];
  /** its own object, placed in the world, which stays in the scene and breaks itself up when told to */
  own?: { object: THREE.Object3D; shatter(): void };
}
/** A self-made object that lives in the level: water, ice, anything with its own material or motion. `at` says which
 *  zone it is drawn with. `update` runs once a frame while that zone is on show, and is told where the player's feet are. */
export interface LiveDef { object: THREE.Object3D; at: V3; update?(dt: number, feet: THREE.Vector3): void }
export interface PickupDef {
  kind: string; pos: V3; amount?: number; lockedUntil?: string; flag?: string;
  /** Weapon secured to a rack, with a fixed pose and no holographic pickup ring. */
  rackYaw?: number;
  cardBeacon?: boolean;
}
/** hang: held up where it was placed (on a hook, in a vent) until its stage is released, then it drops */
export interface SpawnDef { type: EnemyType; pos: V3; hang?: boolean; yaw?: number }
/** arrive: robots arrive mid-event (spawned with a flash when the wave starts) instead of standing in the room from load */
export interface WaveDef { id: string; trigger: string; waves: SpawnDef[][]; onDone?: string; arrive?: boolean }
export interface TriggerDef { id: string; min: V3; max: V3; once?: boolean }
export interface LiftDef { from: V3; to: V3 }
/** a live screen: 'halcyon' the sleeper board, 'pods' a vault occupancy map, 'status' the vault's status terminal, 'holo' the
 *  planning table's hologram, 'resident-count' a compact readout of the count, 'hullDT' the HULL ΔT panel
 *  (`deck`: the deck it reads), 'pod' a pod's unit display
 *  (`deck`: the pod, "POD 2-07"), 'podVitals' a sleeper's tablet (src/render/podscreen.ts). Faces +z turned by `yaw`, or by
 *  `quat` when set (a tilted desk monitor) */
export interface ScreenDef { kind: 'halcyon' | 'pods' | 'status' | 'resident-count' | 'holo' | 'hullDT' | 'pod' | 'podVitals'; pos: V3; w: number; h: number; yaw: number; quat?: [number, number, number, number]; deck?: string; brightness?: number }
/** spot: a cone light (pooled SpotLight, optional volumetric beam + dust). fx: emissive material key that follows the flicker */
export interface SpotDef { dir: V3; angle: number; len: number; beam?: number; motes?: boolean }
export interface LampDef { pos: V3; color: number; intensity: number; dist: number; shootable?: boolean; spot?: SpotDef; flicker?: Flicker; seed?: number; fx?: string }

export interface LevelData {
  zones: Zone[]; doors: DoorDef[]; openings: OpeningDef[]; fracts: FractDef[]; pickups: PickupDef[]; waves: WaveDef[]; triggers: TriggerDef[];
  lifts: LiftDef[]; lamps: LampDef[]; canisters: V3[];
  /** Draw the coolant canisters as the plant decks' bright blue cylinders. */
  coldCanisters?: boolean;
  dormant: SpawnDef[]; iceFloors: { min: V3; max: V3 }[];
  pits: { min: V3; max: V3; respawn: V3 }[]; screens: ScreenDef[];
  /** positional environment sound emitters */
  sounds: EmitterDef[];
  ladders: Ladder[]; handGear: HandGearDef[]; foliage: FoliageDef[];
  water: WaterEffectsDef;
  live: LiveDef[];
  /** where HALCYON's heat squads come in (squad-port.ts), and what she may send (reinforce.ts) */
  squadPorts: SquadPortDef[]; reinforce?: ReinforceDef;
  /** walkable tops by material, for footstep sounds: xz rect, top height range [y0, y1] */
  surfaces: { min: [number, number]; max: [number, number]; y0: number; y1: number; mat: string }[];
  start: V3; startYaw: number;
}

export const WALL_T = 0.5;
/**
 * The ceiling height above a railed deck that lets a running jump clear its guard and leave: the body (capsule) plus
 * a full jump plus T.player.vaultClear. Every balcony, gallery and mezzanine keeps at least this much headroom out to
 * about a body-length past its rail (checked by `npm run playtest -- <level> vault`).
 */
export const JUMP_HEADROOM = (T.player.halfHeight + T.player.radius) * 2 + T.player.jumpHeight + T.player.vaultClear;
/** 0 at a, 1 at b, smooth between (either order) */
export const smoothRamp = (a: number, b: number, x: number) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
type Opening = { wall: 'n' | 's' | 'e' | 'w'; c: number; w: number; h: number; y0?: number };

/** Prints, washes, drifts and hoar: see-through, but part of what they lie on. */
const LIES_ON = /^(decal|cold-hoar|mesh-guard|canyon-haze)/;
/** Collects geometry by material, merges it into a handful of draw calls, and creates colliders. */
export class LevelBuilder {
  private geos = new Map<string, THREE.BufferGeometry[]>();
  /** the static geometry pushed so far, per material, world space and unmerged (the z-fight check reads it) */
  geometry(): ReadonlyMap<string, THREE.BufferGeometry[]> { return this.geos; }
  emissive = new Map<string, THREE.MeshStandardMaterial>();
  /** Which level this is. The materials are shared by all of them, but one a level derives is its own: another level's of the
   * same name (its labels, its hall's bounce) is thrown away and made again. */
  level = '';
  /** level-made variants of shared materials (name -> base + how to make it), resolved when the level is built */
  private derived = new Map<string, { base: string; make: (m: THREE.MeshStandardMaterial) => THREE.Material }>();
  /** register a variant of a shared material: e.g. vertex-coloured sand whose geometry bakes its own shading */
  derive(name: string, base: string, make: (m: THREE.MeshStandardMaterial) => THREE.Material) { this.derived.set(name, { base, make }); return name; }
  data: LevelData = { zones: [], doors: [], openings: [], fracts: [], pickups: [], waves: [], triggers: [], lifts: [], lamps: [], canisters: [], dormant: [], iceFloors: [], pits: [], screens: [], sounds: [], ladders: [], handGear: [], foliage: [], water: { tanks: [], flows: [], panes: [] }, live: [], squadPorts: [], surfaces: [], start: [0, 0, 0], startYaw: 0 };
  constructor(public physics: Physics) {}
  physics_box(c: V3, half: V3) { this.physics.addStaticBox(v(c), v(half)); }

  /** Rung plane and deck heights. Leave a clear capsule lane in front and a supported exit behind the top lip. */
  ladder(base: V3, top: V3, yaw: number, options: LadderOptions = {}) {
    const ladder = makeLadder(base, top, yaw, options);
    this.data.ladders.push(ladder);
    ladderGeometry(top[1] - base[1], ladder.iced, (mat, g) => this.geo(mat, g.rotateY(yaw).translate(...base)));
    return ladder;
  }

  /** a port HALCYON's heat squads arrive through (squad-port.ts: a self-contained housing; leave its lane clear) */
  squadPort(def: SquadPortDef) {
    if (this.data.squadPorts.some((p) => p.id === def.id)) throw new Error(`Duplicate squad port ${def.id}`);
    this.data.squadPorts.push(def);
  }
  /** the level's heat response: how many squads in all, and which (reinforce.ts) */
  reinforce(def: ReinforceDef) { this.data.reinforce = def; }

  handGear(def: HandGearDef) {
    if (def.seconds !== undefined && !(def.seconds > 0)) throw new Error('Hand gear needs a positive work time');
    this.data.handGear.push(def);
  }

  /** Plant a garden (levels/shared/garden-planter.ts plans one), or an entire bed at its root plane. Add channels, substrates and trellis strings as level geometry. */
  foliage(def: FoliageDef) {
    if ('garden' in def) {
      if (!def.garden.length || def.garden.some((p) => !(p.scale > 0) || !p.pos.every(Number.isFinite))) throw new Error('A garden needs at least one plant, each with a place and a positive scale');
    } else if ('plantings' in def) {
      if (!def.plantings.length || def.plantings.some((p) => !(p.height > 0) || !Number.isFinite(p.height))) {
        throw new Error('A foliage cluster needs at least one planting with a finite, positive height');
      }
    } else if (def.layout.some((n) => !Number.isInteger(n) || n < 1)
      || def.size.some((n) => !Number.isFinite(n) || n < 0)
      || (def.height !== undefined && (!Number.isFinite(def.height) || def.height <= 0))) {
      throw new Error(`Invalid ${def.species} bed dimensions`);
    }
    this.data.foliage.push(def);
  }

  /** Fill and submerged liner. Tank housing and collision are level geometry. */
  waterTank(def: WaterTankDef) {
    if (!(def.depth > 0) || def.outline.length < 3 || this.data.water.tanks.some((tank) => tank.id === def.id)) {
      throw new Error(`Invalid or duplicate water tank ${def.id}`);
    }
    this.data.water.tanks.push(def);
  }

  waterFlow(def: WaterFlowDef) {
    if ((def.kind !== 'mist' && def.from[1] <= def.to[1]) || (def.period !== undefined && !(def.period > 0))) {
      throw new Error('Water flow needs a falling path and positive cadence');
    }
    this.data.water.flows.push(def);
    if (def.kind === 'trickle') this.data.sounds.push({ kind: 'trickle', pos: def.to });
  }

  /** Put a ready-made object in the level: the water and ice in src/render that bring their own meshes. Lit objects built
   *  from a shared material can use `b.geo` instead. */
  live(object: THREE.Object3D, at: V3, update?: LiveDef['update']) {
    this.data.live.push({ object, at, update });
  }

  condensation(def: CondensationDef) {
    this.data.water.panes.push(def);
  }

  /** Arbitrary world-placed geometry with no collider. Use nativeUV for pieces already mapped to an atlas. `ownRoom`: seen
   * from its own room only, however near a door it is, so it needn't be drawn apart for the room beyond.
   * `floor`: what you walk on. Where something lies in its plane, that moves and not the floor: a deck that yielded to a
   * sliver at its edge rose 12 mm whole, level with the joints laid across it. */
  geo(mat: MatName | string, g: THREE.BufferGeometry, options?: { batch?: string; castShadow?: boolean; nativeUV?: boolean; ownRoom?: boolean; floor?: boolean }) {
    const n = norm(g, 1);
    if (!options?.nativeUV) eachTier(n, (t) => this.worldUV(t));
    const outer = this.structuralNow; if (options?.floor) this.structuralNow = new THREE.Vector3(0, 1, 0);
    this.push(mat, n); this.structuralNow = outer;
    if (options?.batch || options?.castShadow !== undefined) this.geometryBatches.set(n, options);
  }
  /** world-placed geometry with a collider: 'mesh' = exact triangle mesh, 'hull' = convex hull */
  solid(mat: MatName | string, g: THREE.BufferGeometry, collide: 'mesh' | 'hull' = 'mesh') {
    const n = norm(g, 1); this.worldUV(n); this.push(mat, n);
    n.computeBoundingBox(); const bb = n.boundingBox!; this.surface([bb.min.x, bb.min.y, bb.min.z], [bb.max.x, bb.max.y, bb.max.z], String(mat));
    if (collide === 'mesh') this.physics.addStaticTrimesh(n);
    else this.physics.addStaticHull(new Float32Array(n.getAttribute('position').array));
  }
  /** emissive geometry (bloom does the glow) */
  glow(g: THREE.BufferGeometry, color: number, intensity = 4) {
    const key = `emi_${color.toString(16)}_${intensity}`;
    if (!this.emissive.has(key)) this.emissive.set(key, new THREE.MeshStandardMaterial({ color: 0x111111, emissive: color, emissiveIntensity: intensity, roughness: 0.4 }));
    this.geo(key, g);
  }
  /** lathe profile [radius, height] standing at base */
  lathe(base: V3, pts: [number, number][], mat: MatName, seg = 32) { this.geo(mat, at(lathe(pts, seg), base[0], base[1], base[2])); }

  /** I-beam column with chamfered flanges, collider = its bounding box */
  column(x: number, z: number, y0: number, y1: number, w: number, mat: MatName | string, rot = 0) {
    const a = w / 2, f = w * 0.18, web = w * 0.14;
    const pts: [number, number][] = [[-a, -a], [a, -a], [a, -a + f], [web, -a + f], [web, a - f], [a, a - f], [a, a], [-a, a], [-a, a - f], [-web, a - f], [-web, -a + f], [-a, -a + f]];
    this.geo(mat, at(plan(pts, y1 - y0, 0.015), x, y0, z, 0, rot));
    this.geo('hullDark', at(cbox(w + 0.16, 0.3, w + 0.16, 0.04), x, y0 + 0.15, z));
    this.physics_box([x, (y0 + y1) / 2, z], [a, (y1 - y0) / 2, a]);
  }

  /** cargo crate: chamfered body, steel corner posts, banded lid */
  crate(x: number, z: number, h: number, w: number, mat: MatName = 'hullDark') {
    this.box([x - w / 2, 0, z - w / 2], [x + w / 2, h, z + w / 2], mat, true, 0.06);
    const p = 0.09, o = w / 2 - p / 2 + 0.015;
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) this.geo('steel', at(cbox(p, h + 0.02, p, 0.015), x + sx * o, h / 2, z + sz * o));
    for (const y of [0.12, h - 0.1]) { this.geo('steel', at(cbox(w + 0.03, 0.08, 0.05, 0.01), x, y, z - w / 2)); this.geo('steel', at(cbox(w + 0.03, 0.08, 0.05, 0.01), x, y, z + w / 2)); this.geo('steel', at(cbox(0.05, 0.08, w + 0.03, 0.01), x - w / 2, y, z)); this.geo('steel', at(cbox(0.05, 0.08, w + 0.03, 0.01), x + w / 2, y, z)); }
    this.geo('steel', at(cbox(w * 0.7, 0.04, w * 0.7, 0.01), x, h + 0.02, z));
  }

  /** recessed ceiling light: emissive strip inside a steel housing with louvres */
  fixture(min: V3, max: V3, color: number, intensity = 4) {
    this.strip(min, max, color, intensity);
    const [x0, y0, z0] = min, [x1, y1, z1] = max, r = 0.09, yb = y0 - 0.08;
    const alongX = x1 - x0 >= z1 - z0;
    if (alongX) {
      this.box([x0 - r, yb, z0 - r], [x1 + r, y1, z0], 'steel', false); this.box([x0 - r, yb, z1], [x1 + r, y1, z1 + r], 'steel', false);
      this.box([x0 - r, yb, z0], [x0, y1, z1], 'steel', false); this.box([x1, yb, z0], [x1 + r, y1, z1], 'steel', false);
      for (let x = x0 + 0.5; x < x1 - 0.2; x += 0.5) this.box([x - 0.015, yb, z0], [x + 0.015, y0 - 0.01, z1], 'steel', false);
    } else {
      this.box([x0 - r, yb, z0 - r], [x0, y1, z1 + r], 'steel', false); this.box([x1, yb, z0 - r], [x1 + r, y1, z1 + r], 'steel', false);
      this.box([x0, yb, z0 - r], [x1, y1, z0], 'steel', false); this.box([x0, yb, z1], [x1, y1, z1 + r], 'steel', false);
      for (let z = z0 + 0.5; z < z1 - 0.2; z += 0.5) this.box([x0, yb, z - 0.015], [x1, y0 - 0.01, z + 0.015], 'steel', false);
    }
  }


  // ------------------------------------------------------------------ practical light fixtures
  // Every light in the station comes from a fixture you can see, with the colour of the tech behind it. Neon strips
  // stay for signage and machine status only. Flickering fixtures get their own emissive material so the tube itself
  // dims with the light it casts.
  private lampSeq = 0;
  private fixKey(color: number, k: number, flicker: Flicker) {
    const animated = flicker !== 'steady' && flicker !== 'hum';
    const key = `emi_${color.toString(16)}_${k}${animated ? '_L' + this.lampSeq++ : ''}`;
    if (!this.emissive.has(key)) this.emissive.set(key, new THREE.MeshStandardMaterial({ color: 0x111111, emissive: color, emissiveIntensity: k, roughness: 0.4 }));
    return animated ? key : undefined;
  }
  /** recessed fluorescent troffer flush with a ceiling at y: steel housing, prismatic diffuser, cool-white light */
  troffer(x: number, y: number, z: number, len: number, axis: 'x' | 'z', o: { color?: number; k?: number; intensity?: number; dist?: number; flicker?: Flicker } = {}) {
    const color = o.color ?? LIGHT.fluoro, k = o.k ?? 1.6, fl = o.flicker ?? 'hum', w = 0.6;
    const [lx, lz] = axis === 'x' ? [len, w] : [w, len];
    this.geo('steel', at(cbox(lx + 0.12, 0.08, lz + 0.12, 0.015), x, y - 0.04, z));
    const fx = this.fixKey(color, k, fl);
    this.geo(fx ?? `emi_${color.toString(16)}_${k}`, at(cbox(lx - 0.06, 0.02, lz - 0.06, 0.004), x, y - 0.085, z));
    // louvre bars across the diffuser
    for (let t = -len / 2 + 0.4; t < len / 2 - 0.2; t += 0.4) this.geo('steel', at(axis === 'x' ? cbox(0.02, 0.03, w - 0.04, 0.004) : cbox(w - 0.04, 0.03, 0.02, 0.004), axis === 'x' ? x + t : x, y - 0.1, axis === 'x' ? z : z + t));
    this.lamp([x, y - 0.5, z], color, o.intensity ?? 9, o.dist ?? 9, { flicker: fl, fx, seed: x * 3.1 + z * 1.7 });
    this.data.sounds.push({ kind: 'buzz', pos: [x, y - 0.1, z], lamp: this.data.lamps.length - 1 });
  }
  /** industrial twin-tube batten hung below a ceiling on drop rods (bare tubes: harsher, greener) */
  batten(x: number, y: number, z: number, len: number, axis: 'x' | 'z', o: { color?: number; k?: number; intensity?: number; dist?: number; flicker?: Flicker; drop?: number } = {}) {
    const color = o.color ?? LIGHT.fluoro, k = o.k ?? 2.2, fl = o.flicker ?? 'hum', d = o.drop ?? 0.5, yb = y - d;
    const rx = axis === 'x' ? Math.PI / 2 : 0, rz = axis === 'x' ? 0 : 0;
    const chan = axis === 'x' ? cbox(len, 0.07, 0.22, 0.01) : cbox(0.22, 0.07, len, 0.01);
    this.geo('steel', at(chan, x, yb + 0.035, z));
    for (const s of [-0.4, 0.4]) { const px = axis === 'x' ? x + s * len : x, pz = axis === 'x' ? z : z + s * len; this.geo('steel', at(cyl(0.012, d, 6), px, y - d / 2, pz)); }
    const fx = this.fixKey(color, k, fl);
    for (const s of [-0.055, 0.055]) {
      const t = cyl(0.026, len - 0.12, 10);
      if (axis === 'x') this.geo(fx ?? `emi_${color.toString(16)}_${k}`, at(t, x, yb - 0.03, z + s, 0, 0, Math.PI / 2));
      else this.geo(fx ?? `emi_${color.toString(16)}_${k}`, at(t, x + s, yb - 0.03, z, rx, 0, rz));
    }
    this.lamp([x, yb - 0.4, z], color, o.intensity ?? 10, o.dist ?? 10, { flicker: fl, fx, seed: x * 2.3 + z * 5.1 });
    this.data.sounds.push({ kind: 'buzz', pos: [x, yb, z], lamp: this.data.lamps.length - 1 });
  }
  /** caged tungsten bulb on a wall bracket. (x,y,z) on the wall face, yaw = direction the bracket points into the room */
  bulb(x: number, y: number, z: number, yaw: number, o: { color?: number; intensity?: number; dist?: number; flicker?: Flicker } = {}) {
    const color = o.color ?? LIGHT.tungsten, fl = o.flicker ?? 'steady';
    const dx = -Math.sin(yaw), dz = -Math.cos(yaw), p = (d: number, dy = 0): V3 => [x + dx * d, y + dy, z + dz * d];
    this.geo('hullDark', at(cbox(0.22, 0.3, 0.05, 0.01), ...p(0.025), 0, yaw));
    this.geo('steel', rod(p(0.05, -0.08), p(0.2, -0.08), 0.018, 6));
    this.geo('steel', at(cyl(0.05, 0.08, 10), ...p(0.22, -0.04)));
    const fx = this.fixKey(color, 5, fl);
    this.geo(fx ?? `emi_${color.toString(16)}_5`, at(sphere(0.055, 10, 8), ...p(0.22, -0.13)));
    // wire cage: two hoops and four ribs
    const c = p(0.22, -0.14);
    for (const yy of [-0.06, 0.03]) this.geo('steel', at(torus(0.085, 0.006, 4, 16), c[0], c[1] + yy, c[2], Math.PI / 2));
    for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2; this.geo('steel', rod([c[0] + Math.cos(a) * 0.085, c[1] + 0.03, c[2] + Math.sin(a) * 0.085], [c[0] + Math.cos(a) * 0.03, c[1] - 0.12, c[2] + Math.sin(a) * 0.03], 0.005, 4)); }
    this.lamp(p(0.35, -0.15), color, o.intensity ?? 5, o.dist ?? 6, { flicker: fl, fx, seed: x + z * 3.3 });
  }
  /** mercury / sodium high-bay pendant: dome shade on a drop rod, a down-cone of light with a visible beam in hazy air */
  highbay(x: number, ceil: number, z: number, drop: number, o: { color?: number; intensity?: number; angle?: number; len?: number; beam?: number; flicker?: Flicker; fill?: number } = {}) {
    const color = o.color ?? LIGHT.mercury, fl = o.flicker ?? 'hum', y = ceil - drop;
    const fx = this.fixKey(color, 3, fl);
    // it really hangs: rod, shade and lens are one piece pivoting on the ceiling mount (it swings when the station is
    // hit, src/game/impact.ts), built in the mount's frame and left out of the merged static geometry
    this.pendant(this.data.lamps.length, [x, ceil, z], [
      ['steel', at(cyl(0.018, drop, 6), 0, -drop / 2, 0)],
      ['steel', at(cyl(0.07, 0.05, 12), 0, -0.025, 0)],
      ['hullDark', at(lathe([[0.04, 0.42], [0.12, 0.4], [0.2, 0.3], [0.42, 0.06], [0.46, 0], [0.44, -0.02], [0.4, 0.04], [0.18, 0.26], [0.1, 0.32], [0.04, 0.33]], 24), 0, -drop - 0.42, 0)],
      [fx ?? `emi_${color.toString(16)}_3`, at(lathe([[0, 0], [0.38, 0], [0.37, 0.02], [0, 0.06]], 24), 0, -drop - 0.41, 0)],
    ]);
    const len = o.len ?? y - 0.4;
    this.lamp([x, y - 0.45, z], color, o.intensity ?? 60, len * 1.3, { flicker: fl, fx, seed: x * 1.3 + z, spot: { dir: [0, -1, 0], angle: o.angle ?? 0.5, len, beam: o.beam ?? 0.16, motes: true } });
    this.data.sounds.push({ kind: 'buzz', pos: [x, y - 0.4, z], lamp: this.data.lamps.length - 1 });
    if (o.fill) this.lamp([x, y - 1.5, z], color, o.fill, len, { flicker: fl, seed: x * 1.3 + z });
  }
  /** sodium wall-pack: a slanted lens throwing orange light down a wall */
  wallpack(x: number, y: number, z: number, yaw: number, o: { color?: number; intensity?: number; dist?: number; flicker?: Flicker } = {}) {
    const color = o.color ?? LIGHT.sodium, fl = o.flicker ?? 'hum';
    const dx = -Math.sin(yaw), dz = -Math.cos(yaw);
    this.geo('hullDark', at(prof([[0, 0], [0.24, 0], [0.24, 0.1], [0.12, 0.26], [0, 0.26]], 0.34, 0.015), x, y - 0.13, z, 0, yaw));
    const fx = this.fixKey(color, 3.2, fl);
    this.geo(fx ?? `emi_${color.toString(16)}_3.2`, at(cbox(0.28, 0.02, 0.18, 0.004), x + dx * 0.12, y - 0.14, z + dz * 0.12, 0, yaw));
    this.lamp([x + dx * 0.6, y - 0.5, z + dz * 0.6], color, o.intensity ?? 8, o.dist ?? 8, { flicker: fl, fx, seed: x * 4 + z });
  }
  /** rotating emergency beacon (red dome). Lit only when `flicker` says so; default slow sweep */
  beacon(x: number, y: number, z: number, o: { color?: number; intensity?: number; dist?: number; under?: boolean } = {}) {
    const color = o.color ?? LIGHT.emergency, s = o.under ? -1 : 1;
    this.geo('hullDark', at(cyl(0.11, 0.06, 14), x, y + s * 0.03, z));
    const fx = this.fixKey(color, 4, 'beacon');
    this.geo(fx!, at(lathe([[0.085, 0], [0.085, 0.08], [0.06, 0.14], [0, 0.16]], 14), x, y + s * 0.06, z, o.under ? Math.PI : 0));
    this.lamp([x, y + s * 0.3, z], color, o.intensity ?? 12, o.dist ?? 9, { flicker: 'beacon', fx, seed: x + z });
  }
  /** focusable flood on a yoke (theatre, inspection): aims along dir with a visible beam */
  flood(pos: V3, dir: V3, o: { color?: number; intensity?: number; angle?: number; len?: number; beam?: number; flicker?: Flicker; mount?: number } = {}) {
    const color = o.color ?? LIGHT.halogen, fl = o.flicker ?? 'steady';
    // mount: a pole from y=mount (floor below, or ceiling above) to a yoke behind the can
    if (o.mount !== undefined) {
      const a = Math.min(o.mount, pos[1] - 0.25), b2 = Math.max(o.mount, pos[1] + 0.25);
      this.geo('steel', at(cyl(0.035, b2 - a, 8), pos[0], (a + b2) / 2, pos[2]));
      this.geo('steel', at(torus(0.24, 0.025, 6, 16, Math.PI), pos[0], pos[1], pos[2], 0, Math.atan2(dir[0], dir[2]) + Math.PI / 2, 0));
      if (o.mount < pos[1]) this.geo('hullDark', at(cyl(0.18, 0.06, 12), pos[0], o.mount + 0.03, pos[2]));
    }
    const d = v(dir).normalize(), q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, -1, 0), d);
    const can = lathe([[0.16, -0.05], [0.2, 0.0], [0.2, 0.3], [0.12, 0.38], [0.0, 0.4]], 18); can.applyQuaternion(q); can.translate(pos[0], pos[1], pos[2]);
    this.geo('hullDark', can);
    const fx = this.fixKey(color, 4, fl);
    const lens = cyl(0.17, 0.02, 18); lens.translate(0, -0.06, 0); lens.applyQuaternion(q); lens.translate(pos[0], pos[1], pos[2]);
    this.geo(fx ?? `emi_${color.toString(16)}_4`, lens);
    const len = o.len ?? 10;
    this.lamp([pos[0] + d.x * 0.3, pos[1] + d.y * 0.3, pos[2] + d.z * 0.3], color, o.intensity ?? 80, len * 1.3, { flicker: fl, fx, seed: pos[0] + pos[2], spot: { dir, angle: o.angle ?? 0.35, len, beam: o.beam ?? 0.2, motes: true } });
  }

  /** geometry pushed while this is set is structure (a shell's walls, floor, ceiling): see resolveCoplanar */
  private structuralNow: THREE.Vector3 | null = null;
  private structural = new WeakMap<THREE.BufferGeometry, THREE.Vector3>();
  private owner: string | null = null;
  private owners = new WeakMap<THREE.BufferGeometry, string>();
  /** Draw everything `build` adds with this zone. Geometry otherwise goes to the zone box its centre falls in, which
   *  is wrong where one zone's box overlaps a neighbour's walls. Pieces beside a door still belong to both sides. */
  claim(zone: string, build: () => void) {
    const outer = this.owner;
    this.owner = zone;
    try { build(); } finally { this.owner = outer; }
  }
  private push(mat: string, g: THREE.BufferGeometry) {
    const made = !unmade(g), ng = made && g.index ? g.toNonIndexed() : g;
    if (this.owner !== null) this.owners.set(ng, this.owner);
    if (this.structuralNow) this.structural.set(ng, this.structuralNow);
    if (made && !ng.getAttribute('uv')) throw new Error('uv');
    if (made) for (const k of Object.keys(ng.attributes)) if (!['position', 'normal', 'uv', 'color'].includes(k)) ng.deleteAttribute(k);
    if (!this.geos.has(mat)) this.geos.set(mat, []);
    this.geos.get(mat)!.push(ng);
  }

  /** world-space UVs (1 uv = 2 m) along the dominant normal axis */
  /** a copy of g normalised and world-UV'd like level geometry, for meshes the Game builds itself (FractDef.chunks) */
  prep(g: THREE.BufferGeometry) { const n = norm(g, 1); this.worldUV(n); return n; }
  private worldUV(g: THREE.BufferGeometry) {
    const p = g.getAttribute('position'), n = g.getAttribute('normal'), uv = g.getAttribute('uv') as THREE.BufferAttribute;
    // non-indexed: pick the projection axis per triangle from its face normal, so bevelled faces don't smear
    const fn = new THREE.Vector3(), a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3();
    const tri = !g.index && p.count % 3 === 0;
    for (let i = 0; i < p.count; i++) {
      if (tri && i % 3 === 0) { a.fromBufferAttribute(p, i); b.fromBufferAttribute(p, i + 1); c.fromBufferAttribute(p, i + 2); fn.copy(c).sub(b).cross(a.sub(b)); }
      const ax = Math.abs(tri ? fn.x : n.getX(i)), ay = Math.abs(tri ? fn.y : n.getY(i)), az = Math.abs(tri ? fn.z : n.getZ(i));
      let u, w;
      if (ay >= ax && ay >= az) { u = p.getX(i); w = p.getZ(i); }
      else if (ax >= az) { u = p.getZ(i); w = p.getY(i); }
      else { u = p.getX(i); w = p.getY(i); }
      uv.setXY(i, u * 0.5, w * 0.5);
    }
  }

  box(min: V3, max: V3, mat: MatName | string, collide = true, rounded = 0) {
    const s = v(max).sub(v(min)), c = v(min).add(v(max)).multiplyScalar(0.5);
    if (s.x <= 0 || s.y <= 0 || s.z <= 0) return;
    const g = rounded > 0 ? new RoundedBoxGeometry(s.x, s.y, s.z, 2, Math.min(rounded, s.x / 2, s.y / 2, s.z / 2)) : new THREE.BoxGeometry(s.x, s.y, s.z);
    g.translate(c.x, c.y, c.z);
    this.worldUV(g);
    this.push(mat, g);
    if (collide) { this.physics.addStaticBox(c, s.clone().multiplyScalar(0.5)); this.surface(min, max, String(mat)); }
  }
  /** remember a walkable top for footstep sounds */
  surface(min: V3, max: V3, mat: string, y0 = max[1]) { this.data.surfaces.push({ min: [min[0], min[2]], max: [max[0], max[2]], y0, y1: max[1], mat }); }
  /** the material under a point (last-registered wins: insets sit on top of floors) */
  static surfaceAt(d: LevelData, x: number, y: number, z: number): string {
    for (let i = d.surfaces.length - 1; i >= 0; i--) {
      const s = d.surfaces[i]!;
      if (x >= s.min[0] && x <= s.max[0] && z >= s.min[1] && z <= s.max[1] && y >= s.y0 - 0.35 && y <= s.y1 + 0.15) return s.mat;
    }
    return 'floor';
  }

  /**
   * Inclined slab from bottom-edge center a to top-edge center b.
   * `solidBase`: fills the low, cramped space under the slab (where a player would wedge in) with a solid block; name a material to finish it in.
   * `rails`: side guard rails so you can't fall off; each value is the gap (m) left before the top end on the
   * +x / -x side of the slab's local frame (use a gap where a side exit onto a walkway is needed). false = none.
   */
  ramp(a: V3, b: V3, width: number, mat: string | null, thick = 0.3, rails: { pos: number; neg: number } | false = { pos: 0, neg: 0 }, solidBase: boolean | string = true) {
    const A = v(a), B = v(b), d = B.clone().sub(A), len = d.length();
    const g = new THREE.BoxGeometry(width, thick, len);
    const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), d.clone().normalize());
    // keep ramp "up" roughly up: rotation from z axis to d can roll; correct by lookAt style matrix
    const m = new THREE.Matrix4().lookAt(new THREE.Vector3(), d, new THREE.Vector3(0, 1, 0));
    q.setFromRotationMatrix(m);
    // lookAt makes -z point along d, flip
    const flip = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), Math.PI);
    q.multiply(flip);
    const c = A.clone().add(B).multiplyScalar(0.5);
    const up = new THREE.Vector3(0, 1, 0).applyQuaternion(q);
    const side = new THREE.Vector3(1, 0, 0).applyQuaternion(q);
    const dn = d.clone().normalize();
    c.addScaledVector(up, -thick / 2);
    g.applyQuaternion(q); g.translate(c.x, c.y, c.z);
    if (mat) { this.worldUV(g); this.push(mat, g); }
    this.physics.addStaticBox(c, new THREE.Vector3(width / 2, thick / 2, len / 2), q);
    if (mat) { const hw = width / 2 + 0.1; this.surface([Math.min(A.x, B.x) - hw, 0, Math.min(A.z, B.z) - hw], [Math.max(A.x, B.x) + hw, Math.max(A.y, B.y), Math.max(A.z, B.z) + hw], mat, Math.min(A.y, B.y)); }

    if (rails) for (const [sign, gap] of [[1, rails.pos], [-1, rails.neg]] as const) {
      const rl = len - gap; if (rl < 0.5) continue;
      const rc = A.clone().addScaledVector(dn, rl / 2).addScaledVector(up, 0.45).addScaledVector(side, sign * (width / 2 + 0.05));
      const rg = new THREE.BoxGeometry(0.08, 0.9, rl); rg.applyQuaternion(q); rg.translate(rc.x, rc.y, rc.z);
      this.worldUV(rg); this.push('steel', rg);
      this.physics.addStaticBox(rc, new THREE.Vector3(0.04, 0.45, rl / 2), q);
    }

    if (solidBase) {
      const hd = new THREE.Vector3(d.x, 0, d.z), L = hd.length(); hd.divideScalar(L);
      const sd = new THREE.Vector3(side.x, 0, side.z).normalize();
      const tan = d.y / L;
      // The fill tucks under the slab: its top 1 cm up inside the slab's underside and its sides 4 cm in from the
      // slab's edges, so none of its faces lies within millimetres of a face of the slab (that flickered).
      const drop = thick * len / L - 0.01, s0 = drop / tan;
      if (tan > 0.05 && Math.min(L, 2.5 / tan) > s0 + 0.1) {
        const S = Math.min(L, 2.5 / tan), hw = width / 2 - 0.04;
        const pt = (s: number, h: number, t: number) => A.clone().addScaledVector(hd, s).addScaledVector(sd, t).add(new THREE.Vector3(0, h, 0));
        const P = [pt(s0, 0, -hw), pt(S, 0, -hw), pt(S, S * tan - drop, -hw), pt(s0, 0, hw), pt(S, 0, hw), pt(S, S * tan - drop, hw)];
        const tris = [[0, 2, 1], [3, 4, 5], [0, 1, 4], [0, 4, 3], [1, 2, 5], [1, 5, 4], [0, 3, 5], [0, 5, 2]];
        const ctr = P.reduce((acc, x) => acc.add(x), new THREE.Vector3()).divideScalar(P.length);
        const pos: number[] = [];
        for (const t of tris) {
          const [p0, p1, p2] = t.map((i) => P[i]);
          const n = p1.clone().sub(p0).cross(p2.clone().sub(p0));
          const o = n.dot(p0.clone().sub(ctr)) < 0 ? [p0, p2, p1] : [p0, p1, p2]; // wind outward
          for (const x of o) pos.push(x.x, x.y, x.z);
        }
        const bg = new THREE.BufferGeometry();
        bg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
        bg.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array((pos.length / 3) * 2), 2));
        bg.computeVertexNormals();
        this.worldUV(bg); this.push(typeof solidBase === 'string' ? solidBase : 'steel', bg);
        this.physics.addStaticHull(new Float32Array(P.flatMap((x) => [x.x, x.y, x.z])));
      }
    }
  }

  pipe(a: V3, b: V3, r: number, mat: MatName | string) {
    const A = v(a), B = v(b), d = B.clone().sub(A);
    const g = new THREE.CylinderGeometry(r, r, d.length(), 14, 1, false);
    g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.clone().normalize()));
    const c = A.clone().add(B).multiplyScalar(0.5);
    g.translate(c.x, c.y, c.z);
    this.push(mat, g);
    // flanged joints every 3 m
    const L = d.length(), dir = d.clone().normalize(), q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir);
    for (let t = 1.5; t < L - 0.5; t += 3) {
      const fg = new THREE.CylinderGeometry(r * 1.35, r * 1.35, 0.07, 14); fg.applyQuaternion(q);
      const p = A.clone().addScaledVector(dir, t);
      fg.translate(p.x, p.y, p.z); this.geo('steel', fg);
    }
  }

  cylinder(base: V3, r: number, h: number, mat: MatName | string, collide = false, seg = 24) {
    const g = new THREE.CylinderGeometry(r, r, h, seg);
    g.translate(base[0], base[1] + h / 2, base[2]);
    this.push(mat, g);
    if (collide) this.physics.addStaticBox(new THREE.Vector3(base[0], base[1] + h / 2, base[2]), new THREE.Vector3(r * 0.85, h / 2, r * 0.85));
  }

  /** emissive strip — reads as a light fixture; bloom does the glow. */
  strip(min: V3, max: V3, color: number, intensity = 4) {
    const key = `emi_${color.toString(16)}_${intensity}`;
    if (!this.emissive.has(key)) this.emissive.set(key, new THREE.MeshStandardMaterial({ color: 0x111111, emissive: color, emissiveIntensity: intensity, roughness: 0.4 }));
    this.box(min, max, key, false);
  }

  /** emissive ring lying flat (annulus from r0 to r1) */
  glowRing(c: V3, r0: number, r1: number, color: number, intensity = 4) {
    const key = `emi_${color.toString(16)}_${intensity}`;
    if (!this.emissive.has(key)) this.emissive.set(key, new THREE.MeshStandardMaterial({ color: 0x111111, emissive: color, emissiveIntensity: intensity, roughness: 0.4 }));
    this.geo(key, at(lathe([[r0, 0], [r1, 0], [r1, 0.03], [r0, 0.03]], 48), c[0], c[1], c[2]));
  }

  /**
   * A Grav-Lift: the launch zone plus its pad. A chamfered steel housing with a hazard collar, eight magnet coil blocks
   * round a recessed emitter, the field rings glowing in it and a chevron pointing where it throws you. The game adds
   * the rising motes over it (game.ts). Every pad in every level comes from here, so none is ever invisible.
   */
  gravLift(from: V3, to: V3, o: { color?: number; k?: number } = {}) {
    this.data.lifts.push({ from, to });
    const [x, y, z] = from, col = o.color ?? 0x5fe3f0, k = o.k ?? 5;
    const emi = (kk: number) => { const key = `emi_${col.toString(16)}_${kk}`; if (!this.emissive.has(key)) this.emissive.set(key, new THREE.MeshStandardMaterial({ color: 0x111111, emissive: col, emissiveIntensity: kk, roughness: 0.4 })); return key; };
    // housing: a low chamfered collar you step up onto, the emitter dished into it
    this.geo('steel', at(lathe([[1.3, 0], [1.3, 0.03], [1.22, 0.09], [1.06, 0.1], [1.02, 0.05], [0, 0.05]], 40), x, y, z));
    this.geo('hazard', at(lathe([[1.06, 0.1], [1.22, 0.09], [1.22, 0.095], [1.06, 0.105]], 40), x, y + 0.002, z));
    this.geo('hullDark', at(lathe([[0.98, 0.05], [0.98, 0.06], [0, 0.03]], 40), x, y, z));
    // coil blocks: eight wound magnets in a ring, each under a steel cap with a lit gap
    for (let i = 0; i < 8; i++) {
      const t = (i / 8) * Math.PI * 2 + Math.PI / 8, cx = x + Math.cos(t) * 0.86, cz = z + Math.sin(t) * 0.86, ry = -t + Math.PI / 2;
      this.geo('pipe', at(cbox(0.3, 0.09, 0.16, 0.02), cx, y + 0.07, cz, 0, ry));
      this.geo('steel', at(cbox(0.34, 0.025, 0.2, 0.008), cx, y + 0.125, cz, 0, ry));
      this.geo(emi(k * 0.8), at(cbox(0.24, 0.012, 0.04, 0.004), cx, y + 0.1, cz, 0, ry));
    }
    // field rings in the dish
    for (const [r0, r1, kk] of [[0.62, 0.7, k], [0.4, 0.44, k * 0.7], [0.12, 0.18, k * 1.2]] as const) this.geo(emi(kk), at(lathe([[r0, 0], [r1, 0], [r1, 0.012], [r0, 0.012]], 40), x, y + 0.045, z));
    // the chevron: which way you'll fly
    const dx = to[0] - x, dz = to[2] - z;
    if (Math.hypot(dx, dz) > 0.5) {
      const ry = Math.atan2(dx, dz);
      for (const off of [-0.1, 0.12]) for (const s of [-1, 1]) {
        const g = cbox(0.05, 0.012, 0.24, 0.004); g.rotateY(-s * 0.7); g.translate(s * 0.08, 0, off); // arms meet at the front: a '^' pointing along +z
        g.rotateY(ry); g.translate(x, y + 0.06, z);
        this.geo(emi(k * 1.3), g);
      }
    }
    this.lamp([x, y + 0.9, z], col, 4, 5, { flicker: 'breathe', seed: x * 0.13 + z * 0.07 });
  }

  lamp(pos: V3, color: number, intensity: number, dist: number, extra: Partial<LampDef> = {}) {
    this.data.lamps.push({ pos, color, intensity, dist, ...extra });
  }
  /** fixtures that hang free from a mount, kept out of the merged geometry so they can swing: geometry in the mount's
   *  frame (y up from the mount), by material; `lamp` is the index of the lamp it carries */
  pendants: { lamp: number; mount: V3; parts: [mat: string, g: THREE.BufferGeometry][] }[] = [];
  pendant(lamp: number, mount: V3, parts: [string, THREE.BufferGeometry][]) {
    this.pendants.push({ lamp, mount, parts: parts.map(([m, g]) => { const n = norm(g, 1); this.worldUV(n); return [m, n]; }) });
  }

  /** a stain laid flat on a surface: axis = the surface normal ('y' floor, '+x'/'-x'/'+z'/'-z' wall facing that way) */
  decal(mat: 'decalOil' | 'decalStreak' | 'decalScuff' | 'decalLeak' | 'decalCartShadow', c: V3, axis: 'y' | '+x' | '-x' | '+z' | '-z', w: number, h: number, rot = 0) {
    const g = new THREE.PlaneGeometry(w, h);
    if (axis === 'y') { g.rotateX(-Math.PI / 2); g.rotateY(rot); g.translate(c[0], c[1] + 0.006, c[2]); }
    else {
      g.rotateZ(rot);
      g.rotateY(axis === '+z' ? 0 : axis === '-z' ? Math.PI : axis === '+x' ? Math.PI / 2 : -Math.PI / 2);
      const o = 0.006, d = axis === '+x' ? [o, 0, 0] : axis === '-x' ? [-o, 0, 0] : axis === '+z' ? [0, 0, o] : [0, 0, -o];
      g.translate(c[0] + d[0], c[1] + d[1], c[2] + d[2]);
    }
    this.push(mat, g);
  }
  /** world-placed geometry keeping its own UVs (screens, signs: atlas-mapped) */
  raw(mat: string, g: THREE.BufferGeometry) { this.push(mat, norm(g, 1)); }
  private rng(seed: number) { let a = Math.abs(Math.floor(seed * 9301 + 49297)) % 233280 || 1; return () => ((a = (a * 9301 + 49297) % 233280) / 233280); }

  /**
   * A room shell. Surface variety options:
   *  wainscot: a kick-plate band of another material along the bottom of every wall (with a steel capping rail)
   *  panels: infill panels between the structural ribs, picked per bay from this list (so walls alternate)
   *  stains: how many grime decals to scatter (floor puddles/scuffs + run-off streaks down the walls)
   */
  room(min: V3, max: V3, o: { wall: MatName; floor: MatName; ceil: MatName; open?: Opening[]; noFloor?: boolean; floorY0?: number; wallY0?: number; trim?: number; ribs?: number; wainscot?: MatName; panels?: MatName[]; stains?: number }) {
    const t = WALL_T, [x0, y0, z0] = min, [x1, y1, z1] = max, wy0 = o.wallY0 ?? y0;
    const rnd = this.rng(x0 * 13 + z0 * 7 + y1);
    if (!o.noFloor) this.box([x0 - t, (o.floorY0 ?? y0) - t, z0 - t], [x1 + t, o.floorY0 ?? y0, z1 + t], o.floor);
    this.box([x0 - t, y1, z0 - t], [x1 + t, y1 + t, z1 + t], o.ceil);
    const open = o.open ?? [];
    const wall = (side: Opening['wall']) => {
      const ops = open.filter((p) => p.wall === side).sort((a, b) => a.c - b.c);
      const alongX = side === 'n' || side === 's';
      const a0 = alongX ? x0 - t : z0, a1 = alongX ? x1 + t : z1;
      // a strip running along this wall's inner face: [s0,s1] along the wall, [ya,yb] height, d deep into the room
      const along = (s0: number, s1: number, ya: number, yb: number, d: number, mat: MatName) => {
        if (side === 'n') this.box([s0, ya, z0], [s1, yb, z0 + d], mat, false);
        if (side === 's') this.box([s0, ya, z1 - d], [s1, yb, z1], mat, false);
        if (side === 'w') this.box([x0, ya, s0], [x0 + d, yb, s1], mat, false);
        if (side === 'e') this.box([x1 - d, ya, s0], [x1, yb, s1], mat, false);
      };
      const tall = y1 - y0 >= 4.4, conduitY = y1 - 0.75;
      const mk = (s0: number, s1: number, yy0: number, yy1: number) => {
        if (s1 - s0 < 0.01 || yy1 - yy0 < 0.01) return;
        // clip trim to the room interior so it never pokes through a corner into the next room
        const c0 = Math.max(s0, alongX ? x0 : z0), c1 = Math.min(s1, alongX ? x1 : z1);
        if (c1 - c0 > 0.05) {
          if (yy0 === wy0) along(c0, c1, yy0, yy0 + 0.32, 0.06, 'hullDark');
          if (yy0 === wy0 && o.wainscot && yy1 - yy0 > 1.3) { along(c0, c1, yy0 + 0.32, yy0 + 1.1, 0.035, o.wainscot); along(c0, c1, yy0 + 1.1, yy0 + 1.16, 0.06, 'steel'); }
          if (yy1 === y1) { along(c0, c1, y1 - 0.22, y1, 0.14, 'hullDark'); along(c0, c1, y1 - 0.27, y1 - 0.22, 0.08, 'steel'); }
          if (tall && yy0 <= conduitY - 0.2 && yy1 >= conduitY + 0.2) { along(c0, c1, conduitY - 0.07, conduitY + 0.07, 0.16, 'pipe'); along(c0, c1, conduitY - 0.11, conduitY - 0.07, 0.18, 'steel'); }
        }
        if (side === 'n') this.box([s0, yy0, z0 - t], [s1, yy1, z0], o.wall);
        if (side === 's') this.box([s0, yy0, z1], [s1, yy1, z1 + t], o.wall);
        if (side === 'w') this.box([x0 - t, yy0, s0], [x0, yy1, s1], o.wall);
        if (side === 'e') this.box([x1, yy0, s0], [x1 + t, yy1, s1], o.wall);
      };
      let cur = a0;
      for (const p of ops) {
        const b0 = p.c - p.w / 2, b1 = p.c + p.w / 2, py0 = y0 + (p.y0 ?? 0);
        mk(cur, b0, wy0, y1);
        mk(b0, b1, py0 + p.h, y1);
        if (py0 > wy0) mk(b0, b1, wy0, py0);
        cur = b1;
      }
      mk(cur, a1, wy0, y1);
      // structural ribs + baseboard trim for scale and detail
      const ribs = o.ribs ?? 4;
      if (ribs > 0 && o.panels?.length) {
        const top = tall ? conduitY - 0.3 : y1 - 0.5, bot = wy0 + (o.wainscot ? 1.3 : 0.5);
        for (let s = a0 + 1.5; s + ribs < a1 - 1; s += ribs) {
          const p0 = s + 0.45, p1 = s + ribs - 0.45;
          if (ops.some((p) => p.c + p.w / 2 > p0 - 0.3 && p.c - p.w / 2 < p1 + 0.3) || top - bot < 0.8) continue;
          const mat = o.panels[Math.floor(rnd() * o.panels.length)];
          along(p0, p1, bot, top, 0.04, mat);
          along(p0, p1, top, top + 0.06, 0.07, 'steel'); along(p0, p1, bot - 0.06, bot, 0.07, 'steel');
        }
      }
      // run-off streaks from the ceiling seam
      for (let k = 0; k < (o.stains ?? 0) / 4; k++) {
        const sa = a0 + 1 + rnd() * (a1 - a0 - 2);
        if (ops.some((p) => Math.abs(sa - p.c) < p.w / 2 + 0.8)) continue;
        const hh = Math.min(y1 - wy0 - 0.4, 1.5 + rnd() * 2.5), cy = y1 - 0.3 - hh / 2, ww = 0.5 + rnd() * 0.8;
        if (side === 'n') this.decal('decalStreak', [sa, cy, z0 + 0.05], '+z', ww, hh);
        if (side === 's') this.decal('decalStreak', [sa, cy, z1 - 0.05], '-z', ww, hh);
        if (side === 'w') this.decal('decalStreak', [x0 + 0.05, cy, sa], '+x', ww, hh);
        if (side === 'e') this.decal('decalStreak', [x1 - 0.05, cy, sa], '-x', ww, hh);
      }
      if (ribs > 0) {
        for (let s = a0 + 1.5; s < a1 - 1; s += ribs) {
          if (ops.some((p) => Math.abs(s - p.c) < p.w / 2 + 0.6)) continue;
          const d = 0.25, h = y1 - y0;
          // pilaster: stepped, chamfered profile + plinth + capital bracket (f = depth into the room)
          const pts: [number, number][] = [[-0.3, 0], [0.3, 0], [0.3, 0.07], [0.17, 0.12], [0.14, d], [-0.14, d], [-0.17, 0.12], [-0.3, 0.07]];
          const g = plan(pts, h, 0.02);
          const pl = at(cbox(0.7, 0.42, 0.34, 0.04), 0, 0.21, -0.17), cap = at(cbox(0.64, 0.5, 0.36, 0.05), 0, h - 0.25, -0.18);
          const rot = side === 'n' ? Math.PI : side === 's' ? 0 : side === 'w' ? -Math.PI / 2 : Math.PI / 2;
          const px = side === 'w' ? x0 : side === 'e' ? x1 : s, pz = side === 'n' ? z0 : side === 's' ? z1 : s;
          for (const [gg, m] of [[g, 'hullDark'], [pl, 'steel'], [cap, 'steel']] as const) this.geo(m, at(gg, px, y0, pz, 0, rot));
          if (side === 'n') this.physics_box([s, (y0 + y1) / 2, z0 + d / 2], [0.3, h / 2, d / 2]);
          if (side === 's') this.physics_box([s, (y0 + y1) / 2, z1 - d / 2], [0.3, h / 2, d / 2]);
          if (side === 'w') this.physics_box([x0 + d / 2, (y0 + y1) / 2, s], [d / 2, h / 2, 0.3]);
          if (side === 'e') this.physics_box([x1 - d / 2, (y0 + y1) / 2, s], [d / 2, h / 2, 0.3]);
        }
      }
    };
    (['n', 's', 'e', 'w'] as const).forEach(wall);
    // floor grime: oil / coolant puddles, boot scuffs, leak tide-marks
    if (!o.noFloor) for (let k = 0; k < (o.stains ?? 0); k++) {
      const kind = (['decalOil', 'decalScuff', 'decalScuff', 'decalLeak'] as const)[Math.floor(rnd() * 4)], sz = kind === 'decalScuff' ? 1.5 + rnd() * 2.5 : 0.8 + rnd() * 1.6;
      this.decal(kind, [x0 + 0.8 + rnd() * (x1 - x0 - 1.6), o.floorY0 ?? y0, z0 + 0.8 + rnd() * (z1 - z0 - 1.6)], 'y', sz, sz * (0.7 + rnd() * 0.5), rnd() * 6.28);
    }
  }
  /** a thin inset of another floor material (walkway, painted bay, rubber mat). Purely visual, sits 8 mm proud. */
  floorInset(min: [number, number], max: [number, number], y: number, mat: MatName, border: MatName | null = 'steel') {
    const top = y + 0.008;
    this.box([min[0], y, min[1]], [max[0], top, max[1]], mat, false);
    this.surface([min[0], y, min[1]], [max[0], top, max[1]], mat);
    if (border) { const b = 0.05; this.box([min[0] - b, y, min[1] - b], [max[0] + b, y + 0.006, min[1]], border, false); this.box([min[0] - b, y, max[1]], [max[0] + b, y + 0.006, max[1] + b], border, false); this.box([min[0] - b, y, min[1]], [min[0], y + 0.006, max[1]], border, false); this.box([max[0], y, min[1]], [max[0] + b, y + 0.006, max[1]], border, false); }
    return top;
  }

  // ------------------------------------------------------------------ shaped rooms
  /**
   * A room of any (convex-ish) floor plan: walls along every polygon edge (angled, chamfered, faceted curves), a
   * height-field ceiling (vault, dome, gable, sawtooth... any ceil(x, z)), trim, structural ribs, wall bays and grime.
   * poly: [x, z] corners in order. Openings are given by a world point on the wall: the nearest edge is cut there.
   * Walls rise to the highest point of the ceiling, so it always meets them; the part above the ceiling is never seen.
   */
  shell(poly: [number, number][], y0: number, o: {
    wall: string; floor: string; ceil: string; ceilAt: (x: number, z: number) => number; open?: { at: [number, number]; w: number; h: number; y0?: number }[];
    noFloor?: boolean; wallY0?: number; ribs?: number; panels?: MatName[]; wainscot?: MatName; stains?: number; res?: number; conduit?: boolean;
    /** the outline may be concave (L-shapes, arcs): walls face inward by winding, the floor collider is a mesh, the ceiling is clipped to the outline */
    concave?: boolean; trimMat?: MatName;
    /** cap the walls here (a dome springs off them; the default runs every wall up to the highest ceiling point) */
    wallTop?: number;
    /** leave these ceiling cells out (a section built separately, such as one that breaks away) */
    ceilSkip?: (x: number, z: number) => boolean;
    /** [x, z] points where something heavier stands against the wall (a column): no rib within a metre of one */
    ribSkip?: [number, number][];
  }) {
    const t = WALL_T, n = poly.length, wy0 = o.wallY0 ?? y0, rnd = this.rng(poly[0]![0] * 11 + poly[0]![1] * 5 + n);
    const cx = poly.reduce((a, p) => a + p[0], 0) / n, cz = poly.reduce((a, p) => a + p[1], 0) / n;
    const xs = poly.map((p) => p[0]), zs = poly.map((p) => p[1]);
    const bx0 = Math.min(...xs) - t - 0.3, bx1 = Math.max(...xs) + t + 0.3, bz0 = Math.min(...zs) - t - 0.3, bz1 = Math.max(...zs) + t + 0.3;
    const res = o.res ?? 0.75;
    const area = poly.reduce((a, p, i) => { const q = poly[(i + 1) % n]!; return a + p[0] * q[1] - q[0] * p[1]; }, 0);
    /** inside the outline, or within `pad` of it (concave rooms clip their ceiling to this) */
    const near = (x: number, z: number, pad: number) => insidePoly(poly, x, z) || distPoly(poly, x, z) < pad;
    let top = y0;
    for (let x = bx0; x <= bx1; x += res) for (let z = bz0; z <= bz1; z += res) if (!o.concave || near(x, z, t)) top = Math.max(top, o.ceilAt(x, z));
    if (o.wallTop !== undefined) top = o.wallTop;
    const edges = poly.map((p, i) => {
      const q = poly[(i + 1) % n]!, dx = q[0] - p[0], dz = q[1] - p[1], L = Math.hypot(dx, dz);
      const d: [number, number] = [dx / L, dz / L];
      let nn: [number, number] = [-d[1], d[0]];
      const mx = (p[0] + q[0]) / 2, mz = (p[1] + q[1]) / 2;
      if (o.concave) { if (area < 0) nn = [-nn[0], -nn[1]]; }
      else if (nn[0] * (cx - mx) + nn[1] * (cz - mz) < 0) nn = [-nn[0], -nn[1]];
      return { p, q, d, n: nn, L, yaw: Math.atan2(-d[1], d[0]) };
    });
    /** box in an edge's frame: s along the wall [s0,s1], height [ya,yb], depth [d0,d1] measured INTO the room (negative = into the wall) */
    const ebox = (e: typeof edges[0], s0: number, s1: number, ya: number, yb: number, d0: number, d1: number, mat: string, collide: boolean) => {
      if (s1 - s0 < 0.01 || yb - ya < 0.01 || d1 - d0 < 0.005) return;
      const sm = (s0 + s1) / 2, dm = (d0 + d1) / 2;
      const c = new THREE.Vector3(e.p[0] + e.d[0] * sm + e.n[0] * dm, (ya + yb) / 2, e.p[1] + e.d[1] * sm + e.n[1] * dm);
      const g = new THREE.BoxGeometry(s1 - s0, yb - ya, d1 - d0);
      const q = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), e.yaw);
      g.applyQuaternion(q); g.translate(c.x, c.y, c.z);
      this.worldUV(g); this.push(mat, g);
      if (collide) this.physics.addStaticBox(c, new THREE.Vector3((s1 - s0) / 2, (yb - ya) / 2, (d1 - d0) / 2), q);
    };
    // an opening cuts the nearest edge, and every nearly collinear neighbour it overlaps: on a faceted curve a facet
    // corner can fall inside the doorway, and cutting one facet alone left the next one's wall (and rib) standing in it
    const ops = (o.open ?? []).flatMap((op) => {
      let best = 0, bd = 1e9;
      edges.forEach((e, i) => { const s = Math.max(0, Math.min(e.L, (op.at[0] - e.p[0]) * e.d[0] + (op.at[1] - e.p[1]) * e.d[1])); const px = e.p[0] + e.d[0] * s - op.at[0], pz = e.p[1] + e.d[1] * s - op.at[1]; const dd = Math.hypot(px, pz); if (dd < bd) { bd = dd; best = i; } });
      const eb = edges[best]!;
      return edges.flatMap((e, i) => {
        const s = (op.at[0] - e.p[0]) * e.d[0] + (op.at[1] - e.p[1]) * e.d[1], off = Math.abs((op.at[0] - e.p[0]) * e.n[0] + (op.at[1] - e.p[1]) * e.n[1]);
        const hit = i === best || (e.d[0] * eb.d[0] + e.d[1] * eb.d[1] > 0.9 && off < 0.4 && s > -op.w / 2 && s < e.L + op.w / 2);
        return hit ? [{ e: i, c: i === best ? Math.max(0, Math.min(e.L, s)) : s, w: op.w, h: op.h, y0: op.y0 ?? 0 }] : [];
      });
    });
    const conduitY = Math.min(...edges.map((e) => Math.min(o.ceilAt(e.p[0] + e.n[0] * 0.3, e.p[1] + e.n[1] * 0.3), o.ceilAt(e.q[0] + e.n[0] * 0.3, e.q[1] + e.n[1] * 0.3)))) - 0.75;
    edges.forEach((e, i) => {
      const eo = ops.filter((op) => op.e === i).sort((a, b) => a.c - b.c);
      const ext = t; // run past the corners so angled joints close on the outside
      const piece = (s0: number, s1: number, ya: number, yb: number) => {
        this.structuralNow = new THREE.Vector3(e.n[0], 0, e.n[1]); ebox(e, s0, s1, ya, yb, -t, 0, o.wall, true); this.structuralNow = null;
        const c0 = Math.max(s0, 0.05), c1 = Math.min(s1, e.L - 0.05);
        if (c1 - c0 < 0.1) return;
        if (ya === wy0) { ebox(e, c0, c1, ya, ya + 0.32, 0, 0.06, 'hullDark', false); if (o.wainscot && yb - ya > 1.3) { ebox(e, c0, c1, ya + 0.32, ya + 1.1, 0, 0.035, o.wainscot, false); ebox(e, c0, c1, ya + 1.1, ya + 1.16, 0, 0.06, 'steel', false); } }
        if (o.conduit !== false && ya <= conduitY - 0.2 && yb >= conduitY + 0.2) { ebox(e, c0, c1, conduitY - 0.07, conduitY + 0.07, 0, 0.16, 'pipe', false); ebox(e, c0, c1, conduitY - 0.11, conduitY - 0.07, 0, 0.18, 'steel', false); }
      };
      let cur = -ext;
      for (const op of eo) {
        const b0 = Math.max(-ext, op.c - op.w / 2), b1 = Math.min(e.L + ext, op.c + op.w / 2), py0 = y0 + op.y0;
        piece(cur, b0, wy0, top); piece(b0, b1, py0 + op.h, top); if (py0 > wy0) piece(b0, b1, wy0, py0);
        cur = b1;
      }
      piece(cur, e.L + ext, wy0, top);
      // ribs + bays
      const ribs = o.ribs ?? 0;
      if (ribs > 0) {
        const marks: number[] = []; for (let s = 1.2; s < e.L - 0.9; s += ribs) marks.push(s);
        if (marks.length === 0 && e.L > 2.6) marks.push(e.L / 2);
        for (const s of marks) {
          if (eo.some((op) => Math.abs(s - op.c) < op.w / 2 + 0.6)) continue;
          if (o.ribSkip?.some(([x, z]) => Math.hypot(e.p[0] + e.d[0] * s - x, e.p[1] + e.d[1] * s - z) < 1)) continue;
          const hTop = Math.min(o.ceilAt(e.p[0] + e.d[0] * s + e.n[0] * 0.2, e.p[1] + e.d[1] * s + e.n[1] * 0.2), top);
          ebox(e, s - 0.3, s + 0.3, wy0, hTop, 0, 0.07, 'hullDark', false); ebox(e, s - 0.17, s + 0.17, wy0, hTop, 0.07, 0.25, 'hullDark', true);
          ebox(e, s - 0.35, s + 0.35, wy0, wy0 + 0.42, 0, 0.32, 'steel', false); ebox(e, s - 0.32, s + 0.32, hTop - 0.5, hTop, 0, 0.36, 'steel', false);
        }
        if (o.panels?.length) for (let k = 0; k < marks.length - 1; k++) {
          const p0 = marks[k]! + 0.45, p1 = marks[k + 1]! - 0.45;
          if (eo.some((op) => op.c + op.w / 2 > p0 - 0.3 && op.c - op.w / 2 < p1 + 0.3)) continue;
          const bot = wy0 + (o.wainscot ? 1.3 : 0.5), tp = conduitY - 0.3;
          if (tp - bot < 0.8) continue;
          ebox(e, p0, p1, bot, tp, 0, 0.04, o.panels[Math.floor(rnd() * o.panels.length)]!, false);
          ebox(e, p0, p1, tp, tp + 0.06, 0, 0.07, 'steel', false); ebox(e, p0, p1, bot - 0.06, bot, 0, 0.07, 'steel', false);
        }
      }
      for (let k = 0; k < (o.stains ?? 0) / n; k++) {
        const sa = 0.8 + rnd() * (e.L - 1.6);
        if (eo.some((op) => Math.abs(sa - op.c) < op.w / 2 + 0.8)) continue;
        const hh = 1.5 + rnd() * 2.5, cy = conduitY - 0.2 - hh / 2, w = 0.5 + rnd() * 0.8;
        const g = new THREE.PlaneGeometry(w, hh); g.rotateY(Math.atan2(e.n[0], e.n[1])); g.translate(e.p[0] + e.d[0] * sa + e.n[0] * 0.05, cy, e.p[1] + e.d[1] * sa + e.n[1] * 0.05);
        this.push('decalStreak', g);
      }
    });
    // floor slab cut to the plan
    if (!o.noFloor) {
      const sh = new THREE.Shape(); poly.forEach(([x, z], i) => (i ? sh.lineTo(x, -z) : sh.moveTo(x, -z))); sh.closePath();
      const g = new THREE.ExtrudeGeometry(sh, { depth: t, bevelEnabled: false }); g.rotateX(-Math.PI / 2); g.translate(0, y0 - t, 0);
      this.structuralNow = new THREE.Vector3(0, 1, 0); this.solid(o.floor, g, o.concave ? 'mesh' : 'hull'); this.structuralNow = null;
      for (let k = 0; k < (o.stains ?? 0); k++) {
        const kind = (['decalOil', 'decalScuff', 'decalScuff', 'decalLeak'] as const)[Math.floor(rnd() * 4)], sz = kind === 'decalScuff' ? 1.5 + rnd() * 2.5 : 0.8 + rnd() * 1.6;
        const px = cx + (rnd() - 0.5) * (Math.max(...xs) - Math.min(...xs)) * 0.75, pz = cz + (rnd() - 0.5) * (Math.max(...zs) - Math.min(...zs)) * 0.75;
        if (o.concave && !insidePoly(poly, px, pz)) continue;
        this.decal(kind, [px, y0, pz], 'y', sz, sz * (0.7 + rnd() * 0.5), rnd() * 6.28);
      }
    }
    // height-field ceiling over the whole footprint (facing down), with a collider so shots stop on it
    const nx = Math.ceil((bx1 - bx0) / res), nz = Math.ceil((bz1 - bz0) / res), pos: number[] = [];
    const H = (x: number, z: number) => o.ceilAt(x, z);
    for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) {
      const x0 = bx0 + i * res, x1 = x0 + res, z0 = bz0 + j * res, z1 = z0 + res;
      if (o.concave && !near(x0 + res / 2, z0 + res / 2, res * 0.75 + t)) continue;
      if (o.ceilSkip?.(x0 + res / 2, z0 + res / 2)) continue;
      const a = [x0, H(x0, z0), z0], b = [x1, H(x1, z0), z0], c = [x1, H(x1, z1), z1], d = [x0, H(x0, z1), z1];
      pos.push(...a, ...b, ...c, ...a, ...c, ...d);
    }
    const cg = new THREE.BufferGeometry(); cg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    cg.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array((pos.length / 3) * 2), 2)); cg.computeVertexNormals();
    this.worldUV(cg); this.structuralNow = new THREE.Vector3(0, -1, 0); this.push(o.ceil, cg); this.structuralNow = null; if (pos.length) this.physics.addStaticTrimesh(cg);
  }
  /** a structural beam hugging a ceiling surface from (x0,z0) to (x1,z1), sampled every `step` m, hanging `drop` below it */
  ceilingRib(ceilAt: (x: number, z: number) => number, a: [number, number], b: [number, number], w = 0.3, d = 0.35, mat: MatName = 'hullDark', step = 0.6) {
    const L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(2, Math.ceil(L / step));
    for (let i = 0; i < n; i++) {
      const t0 = i / n, t1 = (i + 1) / n;
      const p0 = new THREE.Vector3(a[0] + (b[0] - a[0]) * t0, 0, a[1] + (b[1] - a[1]) * t0), p1 = new THREE.Vector3(a[0] + (b[0] - a[0]) * t1, 0, a[1] + (b[1] - a[1]) * t1);
      p0.y = ceilAt(p0.x, p0.z) - d / 2; p1.y = ceilAt(p1.x, p1.z) - d / 2;
      const dir = p1.clone().sub(p0), len = dir.length() + 0.04;
      const g = new THREE.BoxGeometry(w, d, len);
      const m = new THREE.Matrix4().lookAt(new THREE.Vector3(), dir, new THREE.Vector3(0, 1, 0));
      g.applyMatrix4(m); g.translate((p0.x + p1.x) / 2, (p0.y + p1.y) / 2, (p0.z + p1.z) / 2);
      this.worldUV(g); this.push(mat, g);
    }
  }

  /**
   * door frame dressing: steel jambs + glowing access strip colour-coded by card. The wall opening is cut exactly w x h,
   * so the frame stands LIP proud of the cut on every inner face: it wraps the wall's end instead of sharing its plane
   * (coplanar faces z-fight: the old doorway shimmer).
   * It also lays the sill you walk on. Rooms are cut to their own plans, and what is left between two of them is a slot
   * you fall through: the atrium's side doors had 0.9 m of nothing under them. Collider only: draw your own threshold.
   */
  doorFrame(pos: V3, axis: 'x' | 'z', w: number, h: number, color: number, k = 6) {
    const [x, y, z] = pos;
    const jt = 0.25, hw = w / 2, LIP = 0.04, d = 0.6;
    // build in the door's own frame (u along the leaf, v through the wall), then map to world
    const at = (u: number, yy: number, vv: number): V3 => (axis === 'x' ? [x + u, yy, z + vv] : [x + vv, yy, z + u]);
    const box = (u0: number, u1: number, y0: number, y1: number, v0: number, v1: number) => {
      const a = at(u0, y0, v0), b = at(u1, y1, v1);
      this.box([Math.min(a[0], b[0]), y0, Math.min(a[2], b[2])], [Math.max(a[0], b[0]), y1, Math.max(a[2], b[2])], 'steel');
    };
    const strip = (u0: number, u1: number, y0: number, y1: number, v0: number, v1: number, kk: number) => {
      const a = at(u0, y0, v0), b = at(u1, y1, v1);
      this.strip([Math.min(a[0], b[0]), y0, Math.min(a[2], b[2])], [Math.max(a[0], b[0]), y1, Math.max(a[2], b[2])], color, kk);
    };
    box(-hw - jt, -hw + LIP, y, y + h + jt, -d, d);
    box(hw - LIP, hw + jt, y, y + h + jt, -d, d);
    box(-hw - jt, hw + jt, y + h - LIP, y + h + jt, -d, d);
    const across: V3 = axis === 'x' ? [hw + jt, 0.15, d] : [d, 0.15, hw + jt];
    this.physics_box([x, y - 0.15, z], across);
    for (const s of [-1, 1]) {
      const v0 = s < 0 ? -d - 0.02 : d, v1 = v0 + 0.02;
      strip(-hw - 0.05, hw + 0.05, y + h + 0.05, y + h + 0.12, v0, v1, k);
      for (const u of [-hw - jt - 0.02, hw + jt - 0.06]) strip(u, u + 0.08, y + 0.1, y + h, v0, v1, k * 0.8);
    }
  }

  /**
   * Spatial cell size (m) for merging. Geometry is merged per material per cell, so the parts of a big level that are
   * off-screen are frustum-culled (and skipped by the shadow passes). Small material sets (trim, emissive strips) stay
   * as one mesh: culling them would cost more draw calls than it saves.
   */
  cell = 32;
  /** Keep door-adjacent static geometry in the adjoining zones on compartmentalized decks. */
  localDoorFrames = false;
  private geometryBatches = new WeakMap<THREE.BufferGeometry, { batch?: string; castShadow?: boolean; ownRoom?: boolean }>();
  /** materials a level asks for that the shared set may not have generated yet */
  materialNames() { return [...this.geos.keys(), ...this.pendants.flatMap((p) => p.parts.map(([m]) => m)), ...[...this.derived.values()].map((d) => d.base)]; }

  /** how the last build() resolved coplanar overlaps (pieces moved, ms, and whether it knew how) */
  coplanar = { moved: 0, ms: 0, baked: false };
  /** A material that wears several finishes (the ring kit) names each piece's in `userData.skin`: two of them in one plane fight. */
  /** what the build worked out about this level's geometry, and who to tell when it had to be done here */
  bake?: { from: Bake | null; keep?: (made: Bake) => void };
  /** everything static, in the order it was pushed */
  staticPieces() {
    const pieces: Piece[] = [];
    for (const [mat, list] of this.geos) for (const g of list) { 
      const inner = this.structural.get(g), { batch, castShadow, ownRoom } = this.geometryBatches.get(g) ?? {};
      pieces.push({ mat: g.userData.skin ?? mat, g, structural: !!inner, inner, lot: `${mat} ${this.owners.get(g)} ${batch} ${castShadow} ${ownRoom} ${this.cell}` });
    }
    return pieces;
  }
  /** Every steady strip and lens in one material, its colour on its own vertices: a room full of small lights costs one draw.
   * Call it when the level has been built. A lamp that flickers, and what its material lights, keeps its own. */
  gatherGlows() {
    const all: THREE.BufferGeometry[] = [];
    for (const [mat, list] of [...this.geos]) {
      const [, hex, k] = /^emi_([0-9a-f]+)_([\d.]+)$/.exec(mat) ?? []; if (!hex) continue;
      const { r, g: green, b } = new THREE.Color(parseInt(hex, 16)).multiplyScalar(+k!);
      for (const g of list) {
        whenMade(g, (made) => {
          const n = made.getAttribute('position').count, colour = new Float32Array(n * 3);
          for (let i = 0; i < n; i++) colour.set([r, green, b], i * 3);
          made.setAttribute('color', new THREE.BufferAttribute(colour, 3));
        });
        g.userData.skin ??= mat; all.push(g);
      }
      this.geos.delete(mat);
    }
    if (all.length) this.geos.set(this.derive(ONE_GLOW, 'steel', glowMaterial), all);
  }
  /** which pieces share a mesh, in the order the meshes are drawn */
  private lots(pieces: Piece[]): Lot[] {
    const pvs = this.data.zones.some((z) => z.sees), lots: Lot[] = [];
    // A hatch's frame stays with its own room: splitting it off would cost that room a draw call per material.
    const portals = pvs ? this.data.doors.filter(({ hatch }) => !hatch).map((door) => ({
      pos: door.pos,
      zones: this.localDoorFrames ? [...new Set(doorZones(this.data.zones, door))].sort().join(',') : '',
    })) : [];
    let i = 0;
    for (const [mat, { length }] of this.geos) {
      const all = Array.from({ length }, (_, k) => i + k).filter((k) => pieces[k]!.g.getAttribute('position').count), list = all.map((k) => pieces[k]!.g); i += length;
      if (!all.length) continue;
      let verts = 0; for (const g of list) verts += g.getAttribute('position').count;
      const buckets = new Map<string, Lot>();
      // (a CellMesh culls its own cells)
      const byCell = verts >= 24000 && this.cell > 0 && !list.some((g) => g instanceof Tiered);
      // with zone visibility doing the coarse culling, cells only need to split the biggest zones: twice the size
      const cell = pvs ? this.cell * 2 : this.cell;
      if (!byCell && !pvs && !list.some((g) => this.geometryBatches.has(g))) buckets.set('*', { mat, cast: true, of: all });
      else list.forEach((g, n) => {
        g.computeBoundingBox(); const bb = g.boundingBox!, cx = (bb.min.x + bb.max.x) / 2, cy = (bb.min.y + bb.max.y) / 2, cz = (bb.min.z + bb.max.z) / 2;
        // Door frames and the walls around them are visible from either side.
        const portal = portals.find(({ pos }) => Math.abs(pos[0] - cx) < 2.2 && Math.abs(pos[2] - cz) < 2.2 && Math.abs(pos[1] - cy) < 4);
        const batch = this.geometryBatches.get(g), owner = this.owners.get(g);
        const zone = (batch?.ownRoom ? owner : undefined) ?? portal?.zones ?? owner ?? (pvs ? zoneFor(this.data.zones, cx, cy, cz) : '');
        const cast = batch?.castShadow !== false;
        const key = zone + '|' + (batch ? `batch:${batch.batch}:${cast}` : byCell ? `${Math.floor(cx / cell)},${Math.floor(cz / cell)}` : '*');
        let lot = buckets.get(key); if (!lot) buckets.set(key, (lot = { mat, zone: pvs ? zone : undefined, batch: batch?.batch, cast, of: [] })); lot.of.push(all[n]!);
      });
      lots.push(...buckets.values());
    }
    return lots;
  }
  private materialOf(mat: string, materials: Record<string, THREE.Material>) {
    const d = this.derived.get(mat), had = materials[mat];
    if (d && had?.userData.level !== undefined && had.userData.level !== this.level) {
      for (const t of (had.userData.owns ?? []) as THREE.Texture[]) t.dispose();
      had.dispose(); delete materials[mat];
    }
    const m = materials[mat] ?? this.emissive.get(mat) ?? (d && materials[d.base] ? (materials[mat] = d.make(materials[d.base] as THREE.MeshStandardMaterial)) : undefined);
    if (d && m && m !== had) m.userData.level = this.level;
    if (!m) throw new Error('missing material ' + mat);
    return m;
  }
  /** One mesh per lot, in place and in its material, with nothing in it yet. */
  frame(materials: Record<string, THREE.Material>, lots: readonly (Omit<Lot, 'of'> & { frame: Frame })[]): THREE.Group {
    const group = new THREE.Group();
    for (const { mat, zone, batch, cast, frame } of lots) {
      const mesh = emptyMesh(frame, this.materialOf(mat, materials));
      setLevelMeshShadows(mesh, cast);
      if (batch) mesh.userData.batch = batch;
      mesh.matrixAutoUpdate = false;
      mesh.name = mat;
      if (zone !== undefined) mesh.userData.zone = zone;
      // The AO pass draws every see-through mesh once more, to leave it unshaded. What lies on a surface is shaded with it.
      if (LIES_ON.test((mesh.material as THREE.Material).name)) mesh.userData.treatAsOpaque = true;
      group.add(mesh);
    }
    return group;
  }
  /** Everything static, as meshes. */
  build(materials: Record<string, THREE.Material>): THREE.Group {
    const { lots, loads } = this.prepare(), group = this.frame(materials, lots.map((lot, i) => ({ ...lot, frame: frameOf(loads[i]!) })));
    group.children.forEach((m, i) => fillMesh(m as THREE.Mesh, loads[i]!));
    return group;
  }
  /** The work of `build` that needs no page and no materials. `whole`: note down what a crew needs to share it out (level-crew.ts). */
  prepare(whole = this.crewed) {
    // no two surfaces share a plane: details stand proud of structure, adjoining structure yields (game/coplanar.ts)
    const t0 = performance.now(), pieces = this.staticPieces(), known = readMoves(this.bake?.from, pieces), log: Move[] = [];
    const mark = !known && this.bake?.keep ? markPieces(pieces) : null;
    if (known) known.forEach((m) => move(pieces, m)); else resolveCoplanar(pieces, undefined, log);
    this.coplanar = { moved: new Set((known ?? log).map((m) => m.pi)).size, ms: Math.round(performance.now() - t0), baked: !!known };
    const lots = this.lots(pieces), loads = lots.map((lot) => pack(lot.of.map((i) => pieces[i]!.g)));
    if (mark) this.bake!.keep!(writeBake(pieces, mark, log, whole ? lots.map((lot, i) => ({ ...lot, frame: frameOf(loads[i]!) })) : undefined));
    return { lots, loads };
  }
  /** this level is built by a crew when there is a bake to share it out by */
  crewed = false;
}

export function doorZones(zones: Zone[], door: DoorDef) {
  const [x, y, z] = door.pos;
  return [-2.5, 2.5].map((k) => zoneFor(zones, door.axis === 'z' ? x + k : x, y, door.axis === 'x' ? z + k : z));
}

/** the zone a point belongs to for drawing: the first box it is in, else the nearest box within 16 m, else '' (always drawn) */
export function zoneFor(zones: Zone[], x: number, y: number, z: number): string {
  let best = '', bd = 16;
  for (const zz of zones) {
    if (zz.plan && !insidePoly(zz.plan, x, z)) continue;
    const dx = Math.max(zz.min[0] - x, 0, x - zz.max[0]), dy = Math.max(zz.min[1] - y, 0, y - zz.max[1]), dz = Math.max(zz.min[2] - z, 0, z - zz.max[2]);
    const d = Math.hypot(dx, dy, dz);
    if (d <= 0.5) return zz.id;
    if (d < bd) { bd = d; best = zz.id; }
  }
  return best;
}
/** point in polygon (x, z outline), even-odd rule. Asked hundreds of thousands of times in a load: nothing here allocates */
export function insidePoly(poly: readonly (readonly [number, number])[], x: number, z: number) {
  let inside = false, b = poly[poly.length - 1]!;
  for (let i = 0; i < poly.length; i++) {
    const a = poly[i]!, zi = a[1], zj = b[1];
    if ((zi > z) !== (zj > z) && x < ((b[0] - a[0]) * (z - zi)) / (zj - zi) + a[0]) inside = !inside;
    b = a;
  }
  return inside;
}
/** distance from a point to the nearest edge of an outline */
export function distPoly(poly: readonly (readonly [number, number])[], x: number, z: number) {
  let best = Infinity;
  for (let i = 0; i < poly.length; i++) {
    const a = poly[i]!, b = poly[(i + 1) % poly.length]!, ax = a[0], az = a[1], dx = b[0] - ax, dz = b[1] - az, L2 = dx * dx + dz * dz;
    const t = L2 > 0 ? Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / L2)) : 0;
    best = Math.min(best, Math.hypot(ax + dx * t - x, az + dz * t - z));
  }
  return best;
}
