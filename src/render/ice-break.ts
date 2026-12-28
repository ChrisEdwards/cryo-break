// A section of ice that gives way. It stands as part of the sheet; `strain()` bends it down under a load; `shatter()` lets
// it go: slab after slab tips up, nearest the load first, drops, turns over in the air, lands, rocks and lies still or goes
// to pieces, with rubble round it.
// Everything is one mesh for the slabs and one for the rubble. Nothing here collides: the level's own collider goes when
// the ice does, and where the slabs come to rest is chosen so the ways through stay clear.
import * as THREE from 'three';
import { icicleLoop, icicles } from './icicles';
import { iceRim, iceSlab, mergeIce, type Loop, type Slab } from './ice-sheet';
import { makeRng } from './materials/noise';
import { refracts } from './scene-snapshot';

export interface IceBreakDef {
  slabs: Slab[]; rim: Loop;
  /** Top of the ice, its thickness as built, and the metres of ice it should look like it has. */
  y: number; thickness: number; depth: number;
  /** The floor it lands on. */
  floor: number;
  /** Where each slab may come to rest: a place for it, or null for one that breaks up completely. */
  settle(slab: Slab, random: () => number): { x: number; z: number; tilt: number; lift: number } | null;
  /** Rubble stays outside these places. */
  clear?(x: number, z: number): boolean;
  rubble?: number;
  material: THREE.Material;
  seed: number;
}

/** How far from the load a slab still bends with it, and how deep the middle sinks, in metres. */
export const BENDS = 5.6, SINKS = 0.42;
/** Seconds a slab spends tipping up on its far edge before it lets go. */
const TIPS = 0.26, TIP = 0.62;
const GRAVITY = 19, UP = new THREE.Vector3(0, 1, 0);
interface Piece {
  from: number; to: number; centre: THREE.Vector3; delay: number; axis: THREE.Vector3; spin: number; drift: THREE.Vector3;
  rest: { at: THREE.Vector3; turn: THREE.Quaternion } | null; land: number; landed: boolean; size: number; drop: number;
  /** Its own share of chance: when it goes, how it shivers. */
  lot: number;
  /** Bent under the load: how far down, and how far round `axis`. */
  sag: number; lean: number;
}
interface Crumb { from: THREE.Vector3; vel: THREE.Vector3; axis: THREE.Vector3; spin: number; delay: number; scale: THREE.Vector3; floor: number; rest: number }

export class IceBreak {
  /** The standing section and then its slabs. Its origin is the middle of the section. */
  readonly mesh: THREE.Mesh;
  /** The jagged edge it leaves, and what lies on the floor afterwards. Hidden until then. */
  readonly debris = new THREE.Group();
  private pieces: Piece[] = [];
  private crumbs: Crumb[] = [];
  private rubble: THREE.InstancedMesh;
  private home: Float32Array; private homeNormal: Float32Array;
  private time = -1; private end = 0;
  /** Told of each slab as it lands: where, how wide it is, and whether it went to pieces. */
  onLand?: (at: THREE.Vector3, size: number, broke: boolean) => void;
  private middle = new THREE.Vector3();

  constructor(private def: IceBreakDef) {
    const { slabs, rim, y, thickness, depth, floor, seed, material } = def, random = makeRng(seed);
    const n = slabs.length;
    this.middle.set(slabs.reduce((s, k) => s + k.centre[0] / n, 0), y - thickness / 2, slabs.reduce((s, k) => s + k.centre[1] / n, 0));
    const parts = slabs.map((slab, i) => iceSlab(slab, y, thickness, depth, seed + i));
    let from = 0;
    slabs.forEach((slab, i) => {
      const count = parts[i].getAttribute('position').count, centre = new THREE.Vector3(slab.centre[0], y - thickness / 2, slab.centre[1]).sub(this.middle);
      const half = thickness * 0.5, place = def.settle(slab, random);
      let rest: Piece['rest'] = null;
      if (place) {
        const lean = random() * 6.28, turn = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(Math.cos(lean), 0, Math.sin(lean)), place.tilt)
          .multiply(new THREE.Quaternion().setFromAxisAngle(UP, (random() - 0.5) * 1.6));
        rest = { at: new THREE.Vector3(place.x, floor + half + place.lift + Math.sin(place.tilt) * Math.sqrt(slab.area) * 0.42, place.z).sub(this.middle), turn };
      }
      this.pieces.push({
        from, to: from + count, centre, delay: 0, axis: new THREE.Vector3(1, 0, 0), spin: 0.7 + random() * 1.5, rest, size: Math.sqrt(slab.area),
        drift: rest ? rest.at.clone().sub(centre).setY(0) : new THREE.Vector3((random() - 0.5) * 0.7, 0, (random() - 0.5) * 0.7),
        land: 0, landed: false, drop: y - thickness / 2 - (rest ? rest.at.y + this.middle.y : floor + half), lot: random(), sag: 0, lean: 0,
      });
      from += count;
    });
    const merged = mergeIce(parts);
    merged.translate(-this.middle.x, -this.middle.y, -this.middle.z);
    this.home = (merged.getAttribute('position').array as Float32Array).slice();
    this.homeNormal = (merged.getAttribute('normal').array as Float32Array).slice();
    for (const name of ['position', 'normal']) (merged.getAttribute(name) as THREE.BufferAttribute).setUsage(THREE.DynamicDrawUsage);
    // It falls out of its first bounds.
    merged.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, (floor - y) / 2, 0), 9);
    this.mesh = refracts(new THREE.Mesh(merged, material), 1);
    this.mesh.name = 'Breakable ice';
    this.mesh.position.copy(this.middle);

    const edge = refracts(new THREE.Mesh(iceRim(rim, y - 0.003, thickness, depth, seed + 91), material), 1);
    edge.name = 'Broken edge';
    const chunk = new THREE.DodecahedronGeometry(0.5, 0), p = chunk.getAttribute('position'), count = p.count;
    for (let i = 0; i < count; i++) p.setXYZ(i, p.getX(i), p.getY(i) * 0.7, p.getZ(i) * 0.86);
    chunk.computeVertexNormals();
    chunk.setAttribute('aRest', p.clone());
    chunk.setAttribute('aIce', new THREE.Float32BufferAttribute(Array.from({ length: count }, (_, i) => [i % 5 ? 0.2 : 0.8, depth * 0.4, 0.8, 1]).flat(), 4));
    this.rubble = refracts(new THREE.InstancedMesh(chunk, material, def.rubble ?? 150), 1) as THREE.InstancedMesh;
    this.rubble.frustumCulled = false;
    this.rubble.name = 'Ice rubble';
    for (let i = 0; i < this.rubble.count; i++) {
      const slab = slabs[Math.floor(random() * n)], size = 0.035 + 0.24 * random() ** 3.2, a = random() * 6.28, throwBy = 0.4 + 1.5 * random();
      const at = new THREE.Vector3(slab.centre[0] + (random() - 0.5) * slab.area ** 0.5, y - thickness, slab.centre[1] + (random() - 0.5) * slab.area ** 0.5);
      const vel = new THREE.Vector3(Math.cos(a) * throwBy, 0.4 + random() * 1.7, Math.sin(a) * throwBy);
      if (def.clear?.(at.x + vel.x * 0.7, at.z + vel.z * 0.7) && size > 0.09) vel.multiplyScalar(-1.6).setY(1);
      this.crumbs.push({ from: at, vel, axis: new THREE.Vector3(random() - 0.5, random() - 0.5, random() - 0.5).normalize(), spin: 3 + random() * 9,
        delay: 0.02 + random() * 0.6, scale: new THREE.Vector3(size * (0.8 + random() * 0.8), size * (0.5 + random() * 0.6), size), floor: floor + size * 0.22, rest: random() * 6.28 });
    }
    // Water that ran to the edge while the sheet held: clear icicles in clumps, bare lip between them.
    const hang = icicleLoop(rim, y - thickness * 0.94, random, { gap: [0.05, 0.16], length: [0.05, 0.22], big: 0.13, bigLength: [0.28, 0.6],
      skip: (x, _y, z) => Math.sin(x * 2.3 + seed) + Math.sin(z * 2.9 + seed * 2) + Math.sin((x - z) * 5.1) * 0.5 < 0.25 });
    this.debris.add(edge, this.rubble, icicles(hang, { seed }));
    this.debris.visible = false;
    this.load(this.middle.x, this.middle.z);
  }

  /** The weight is here: what is nearest it goes first, and every slab hinges down on the side toward it. */
  private load(x: number, z: number) {
    for (const piece of this.pieces) {
      const toward = new THREE.Vector3(x - this.middle.x - piece.centre.x, 0, z - this.middle.z - piece.centre.z), far = toward.length();
      if (far > 0.05) piece.axis.crossVectors(UP, toward).normalize();
      piece.delay = 0.02 + far * 0.064 + piece.lot * 0.13;
      piece.land = piece.delay + Math.sqrt(2 * (piece.drop - piece.sag) / GRAVITY);
    }
    this.end = Math.max(...this.pieces.map(({ land }) => land)) + 1.2;
  }

  get broken() { return this.time >= 0; }
  /** Bend it under a weight at `at`: 0 flat, 1 about to go. `shake` is the shiver of slabs already loose from each other. */
  strain(at: { x: number; z: number }, k: number, shake = 0) {
    if (this.time >= 0) return;
    for (const piece of this.pieces) {
      const far = Math.hypot(at.x - this.middle.x - piece.centre.x, at.z - this.middle.z - piece.centre.z), near = Math.max(0, 1 - far / BENDS);
      piece.sag = SINKS * k * near ** 1.25 + shake * 0.014 * Math.sin(shake * 260 + piece.lot * 40);
      piece.lean = k * Math.min(0.13, far * 0.09) * near ** 0.5 * (0.7 + 0.6 * piece.lot);
    }
    this.load(at.x, at.z);
    this.pose(-1);
  }
  shatter() {
    if (this.time >= 0) return;
    this.time = 0;
    this.debris.visible = true;
    this.pose(0);
  }
  update(dt: number) {
    if (this.time < 0 || this.time > this.end) return;
    this.time += dt;
    this.pose(this.time);
  }

  private pose(t: number) {
    const geometry = this.mesh.geometry, at = geometry.getAttribute('position') as THREE.BufferAttribute, normal = geometry.getAttribute('normal') as THREE.BufferAttribute;
    const p = at.array as Float32Array, q = normal.array as Float32Array, turn = new THREE.Quaternion(), where = new THREE.Vector3(), v = new THREE.Vector3();
    for (const piece of this.pieces) {
      const { centre, delay, land, rest, axis, spin, drift, sag, lean } = piece, air = Math.max(0, Math.min(t, land) - delay), k = land > delay ? air / (land - delay) : 1;
      where.copy(centre).addScaledVector(drift, k);
      where.y -= sag + 0.5 * GRAVITY * air * air;
      // Its near edge is gone from under it: it tips toward the load, the far edge kicks up, and then it drops.
      const tips = Math.max(0, Math.min(1, (t - delay + TIPS) / TIPS)) ** 2 * TIP;
      where.y += Math.sin(tips) * piece.size * 0.42 * (1 - Math.min(1, air * 3));
      turn.setFromAxisAngle(axis, lean + tips + spin * air * (0.5 + air));
      let size = 1;
      if (t > land) {
        if (!piece.landed) { piece.landed = true; this.onLand?.(where.clone().add(this.middle), piece.size, !rest); }
        const s = t - land;
        if (rest) {
          // Down flat in a quarter of a second, with a rock that dies away.
          turn.slerp(rest.turn, 1 - Math.exp(-s * 13));
          where.lerp(rest.at, 1 - Math.exp(-s * 16));
          where.y += Math.abs(Math.sin(s * 13)) * 0.09 * Math.exp(-s * 6.5) * (s < 1.15 ? 1 : 0);
        } else size = 0; // it went to pieces: the rubble is what is left of it
      }
      for (let i = piece.from * 3; i < piece.to * 3; i += 3) {
        v.set(this.home[i] - centre.x, this.home[i + 1] - centre.y, this.home[i + 2] - centre.z).multiplyScalar(size).applyQuaternion(turn).add(where);
        p[i] = v.x; p[i + 1] = v.y; p[i + 2] = v.z;
        v.set(this.homeNormal[i], this.homeNormal[i + 1], this.homeNormal[i + 2]).applyQuaternion(turn);
        q[i] = v.x; q[i + 1] = v.y; q[i + 2] = v.z;
      }
    }
    at.needsUpdate = normal.needsUpdate = true;
    if (t < 0) return; // only bent: no rubble yet
    const m = new THREE.Matrix4();
    this.crumbs.forEach(({ from, vel, axis, spin, delay, scale, floor, rest }, i) => {
      const s = Math.max(0, t - delay), fall = (vel.y + Math.sqrt(vel.y ** 2 + 2 * GRAVITY * Math.max(0, from.y - floor))) / GRAVITY, a = Math.min(s, fall);
      where.set(from.x + vel.x * a, from.y + vel.y * a - 0.5 * GRAVITY * a * a, from.z + vel.z * a);
      // Slide on a little after it lands.
      const on = Math.max(0, s - fall), slide = (1 - Math.exp(-on * 4)) * 0.16;
      where.x += vel.x * slide; where.z += vel.z * slide;
      turn.setFromAxisAngle(axis, spin * a);
      if (on > 0) turn.slerp(new THREE.Quaternion().setFromAxisAngle(UP, rest), 1 - Math.exp(-on * 9));
      this.rubble.setMatrixAt(i, m.compose(where, turn, s > 0 ? scale : v.set(0, 0, 0)));
    });
    this.rubble.instanceMatrix.needsUpdate = true;
  }
}
