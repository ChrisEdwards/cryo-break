// A section of ice that gives way. It stands as part of the sheet until `shatter()`: then the cracks run out from where
// it was hit, slab after slab drops, turns over in the air, lands, rocks and lies still, with smaller pieces round it.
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
  onLand?(at: THREE.Vector3, size: number): void;
}

const GRAVITY = 15, UP = new THREE.Vector3(0, 1, 0);
interface Piece {
  from: number; to: number; centre: THREE.Vector3; delay: number; axis: THREE.Vector3; spin: number; drift: THREE.Vector3;
  rest: { at: THREE.Vector3; turn: THREE.Quaternion } | null; land: number; landed: boolean; size: number;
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
  private middle = new THREE.Vector3();

  constructor(private def: IceBreakDef) {
    const { slabs, rim, y, thickness, depth, floor, seed, material } = def, random = makeRng(seed);
    const n = slabs.length;
    this.middle.set(slabs.reduce((s, k) => s + k.centre[0] / n, 0), y - thickness / 2, slabs.reduce((s, k) => s + k.centre[1] / n, 0));
    const parts = slabs.map((slab, i) => iceSlab(slab, y, thickness, depth, seed + i));
    let from = 0;
    slabs.forEach((slab, i) => {
      const count = parts[i].getAttribute('position').count, centre = new THREE.Vector3(slab.centre[0], y - thickness / 2, slab.centre[1]).sub(this.middle);
      const out = centre.clone().setY(0), far = out.length(), place = def.settle(slab, random);
      // Slabs hinge down off the unbroken side, so the inner edge drops first.
      const axis = far > 0.1 ? new THREE.Vector3(-out.z, 0, out.x).normalize() : new THREE.Vector3(1, 0, 0);
      const half = thickness * 0.5;
      let rest: Piece['rest'] = null;
      if (place) {
        const lean = random() * 6.28, turn = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(Math.cos(lean), 0, Math.sin(lean)), place.tilt)
          .multiply(new THREE.Quaternion().setFromAxisAngle(UP, (random() - 0.5) * 1.6));
        rest = { at: new THREE.Vector3(place.x, floor + half + place.lift + Math.sin(place.tilt) * Math.sqrt(slab.area) * 0.42, place.z).sub(this.middle), turn };
      }
      const delay = 0.05 + far * 0.075 + random() * 0.16, drop = y - thickness / 2 - (rest ? rest.at.y + this.middle.y : floor + half);
      this.pieces.push({
        from, to: from + count, centre, delay, axis, spin: 0.7 + random() * 1.5, rest, size: Math.sqrt(slab.area),
        drift: (rest ? rest.at.clone().sub(centre).setY(0) : out.clone().normalize().multiplyScalar(-0.5 * random())),
        land: delay + Math.sqrt(2 * drop / GRAVITY), landed: false,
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
    this.end = Math.max(...this.pieces.map(({ land }) => land)) + 1.2;
  }

  get broken() { return this.time >= 0; }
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
      const { centre, delay, land, rest, axis, spin, drift } = piece, air = Math.max(0, Math.min(t, land) - delay), k = land > delay ? air / (land - delay) : 1;
      where.copy(centre).addScaledVector(drift, k);
      where.y -= 0.5 * GRAVITY * air * air;
      turn.setFromAxisAngle(axis, -spin * air * (0.5 + air));
      let size = 1;
      if (t > land) {
        if (!piece.landed) { piece.landed = true; this.def.onLand?.(where.clone().add(this.middle), piece.size); }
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
