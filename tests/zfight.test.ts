// No two surfaces in one plane: a regression gate for z-fighting (the doorway, jamb and window-sill shimmer). Every
// level is built (LevelBuilder.build resolves coplanar overlaps, game/coplanar.ts), then scanned again with its doors
// (shut and open) and its live meshes in place, which nothing resolves; what is still
// shared, and could be seen by a camera standing in the level, must stay under a few hand-widths in all.
import { describe, it, expect, beforeAll } from 'vitest';
import * as THREE from 'three';
import { Physics } from '../src/game/physics';
import { LevelBuilder } from '../src/game/level';
import { EVERY_LEVEL } from '../src/dev/every-level';
import { coplanarOverlaps, resolveCoplanar, type Piece } from '../src/game/coplanar';
import { ladderGeometry } from '../src/render/ladder';
import { doorLeaf, doorPlace } from '../src/render/door-leaf';
import { visibleZFights, type ZFight } from '../src/dev/zfight-visible';
import { labelsLost } from '../src/levels/kit/labels';

describe('coplanar resolution (unit)', () => {
  const box = (x0: number, y0: number, z0: number, x1: number, y1: number, z1: number) => { const g = new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0).toNonIndexed(); g.translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2); return g; };
  it('finds a plate flush with a floor, and lifts the plate (detail stands proud of structure)', () => {
    const floor: Piece = { mat: 'concrete', g: box(-5, -0.5, -5, 5, 0, 5), structural: true, inner: new THREE.Vector3(0, 1, 0) };
    const plate: Piece = { mat: 'steel', g: box(-1, -0.05, -1, 1, 0, 1) };
    expect(coplanarOverlaps([floor, plate]).length).toBe(1);
    resolveCoplanar([floor, plate]);
    plate.g.computeBoundingBox(); floor.g.computeBoundingBox();
    expect(plate.g.boundingBox!.max.y).toBeCloseTo(0.004, 4);
    expect(floor.g.boundingBox!.max.y).toBe(0);
    expect(coplanarOverlaps([floor, plate]).length).toBe(0);
  });
  it('stacks of three come apart in order: slab, plate, grating', () => {
    const slab: Piece = { mat: 'concrete', g: box(-5, -0.5, -5, 5, 0, 5) }, plate: Piece = { mat: 'steel', g: box(-2, -0.05, -2, 2, 0, 2) }, grate: Piece = { mat: 'grate', g: box(-1, -0.02, -1, 1, 0, 1) };
    resolveCoplanar([slab, plate, grate]);
    const top = (p: Piece) => { p.g.computeBoundingBox(); return p.g.boundingBox!.max.y; };
    expect(top(slab)).toBe(0); expect(top(plate)).toBeCloseTo(0.004, 4); expect(top(grate)).toBeCloseTo(0.008, 4);
  });
  it('a room\'s own wall face wins over the back of the room next door', () => {
    // room A's wall faces +z at z=0; room B's (smaller) wall shares that plane with its back face
    const a: Piece = { mat: 'concrete', g: box(-5, 0, -0.5, 5, 4, 0), structural: true, inner: new THREE.Vector3(0, 0, 1) };
    const b: Piece = { mat: 'brick', g: box(-1, 0, -0.5, 1, 3, 0), structural: true, inner: new THREE.Vector3(0, 0, -1) };
    resolveCoplanar([a, b]);
    a.g.computeBoundingBox();
    expect(a.g.boundingBox!.max.z).toBe(0); // A's face stays where it was
    // B's back face stepped behind A's face (only that face's vertices moved: B's sides still reach the plane)
    const pz = b.g.getAttribute('position'), nz = b.g.getAttribute('normal'); let back = -1;
    for (let i = 0; i < pz.count; i++) if (nz.getZ(i) > 0.9) back = Math.max(back, pz.getZ(i));
    expect(back).toBeCloseTo(-0.004, 4);
    expect(coplanarOverlaps([a, b]).length).toBe(0);
  });
  it('tells a ladder\'s grips from its rungs, however far out it stands and whichever way it faces', () => {
    for (const yaw of [0, Math.PI / 2, 2.0071]) {
      const pieces: Piece[] = [];
      ladderGeometry(8.4, false, (mat, g) => pieces.push({ mat, g: g.rotateY(yaw).translate(100, 20, -56) }));
      expect(coplanarOverlaps(pieces).filter((o) => pieces[o.i]!.mat === 'rubber' || pieces[o.j]!.mat === 'rubber'), `yaw ${yaw}`).toHaveLength(0);
    }
  });
  it('separates a far-off pair though a bent facet, a hair off level, shares their plane', () => {
    const far = (g: THREE.BufferGeometry) => g.translate(100, 0, -100), tilt = 0.0008, on = (x: number) => 2 + (x - 100) * tilt + 100 * tilt;
    const bent = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0, 0, 0, 1, 1, 0, 0].map((v, i, all) => i % 3 === 1 ? on(all[i - 1]!) : v), 3));
    const facet: Piece = { mat: 'foil', g: bent }, floor: Piece = { mat: 'concrete', g: far(box(-5, 1, -5, 5, 2, 5)), structural: true, inner: new THREE.Vector3(0, 1, 0) }, sill: Piece = { mat: 'steel', g: far(box(-1, 1.9, -1, 1, 2, 1)), structural: true, inner: new THREE.Vector3(0, 1, 0) };
    resolveCoplanar([facet, floor, sill]);
    const at = sill.g.getAttribute('position'), n = sill.g.getAttribute('normal');
    expect(Math.max(...Array.from({ length: at.count }, (_, i) => n.getY(i) > 0.9 ? at.getY(i) : 0))).toBeCloseTo(1.996, 3);
  });
  it('finds a pair however many other planes lie a hair above and below it', () => {
    // A floor with trims stepped 1.5 mm apart beneath it: the run of planes that hid the Pump Hall's flickering sill.
    const steps: Piece[] = [1, 2, 3, 4, 5].map((k) => ({ mat: k % 2 ? 'steel' : 'rubber', g: box(k * 3, 1, 0, k * 3 + 1, 2 - k * 0.0015, 1) }));
    const floor: Piece = { mat: 'concrete', g: box(-5, 1.5, -5, 0, 2, 0) }, sill: Piece = { mat: 'steel', g: box(-1, 1.9, -1, 1, 2, 1) };
    const pieces = [...steps.reverse(), floor, sill], pair = (list: Piece[]) => coplanarOverlaps(list).filter((o) => list[o.i] === floor && list[o.j] === sill && o.n.y > 0.9);
    expect(pair(pieces)).toHaveLength(1);
    resolveCoplanar(pieces);
    expect(pair(pieces)).toHaveLength(0);
  });
  it('leaves the underside of a crate standing on a floor alone', () => {
    const floor: Piece = { mat: 'concrete', g: box(-5, -0.5, -5, 5, 0, 5) };
    const crate: Piece = { mat: 'hullDark', g: box(-0.5, 0, -0.5, 0.5, 1, 0.5) }, foot: Piece = { mat: 'steel', g: box(-0.6, 0, -0.6, -0.4, 0.05, -0.4) };
    resolveCoplanar([floor, crate, foot]);
    crate.g.computeBoundingBox(); expect(crate.g.boundingBox!.min.y).toBe(0);
  });
});

/** What a level had when it was first looked at: square metres in all, and the largest patch. Lower it as they are mended (docs/level-3/blockout.md). A new level starts clean. */
const KNOWN: Record<string, [all: number, patch: number]> = { 'foundry-refit': [18.7, 5.53] };
const still = new THREE.MeshBasicMaterial();
for (const def of EVERY_LEVEL) describe(`Level ${def.number} (${def.id}): no z-fighting`, () => {
  const [all, patch] = KNOWN[def.id] ?? [0.1, 0.05], hidden = new Set<number>();
  let visible: ZFight[] = [], moved = 0, lost = 0, hung: string[] = [];
  beforeAll(async () => {
    const physics = new Physics(); await physics.init();
    const b = new LevelBuilder(physics); def.build(b);
    b.build(new Proxy({}, { get: () => new THREE.MeshBasicMaterial() }) as Record<string, THREE.Material>); physics.world.step();
    moved = b.coplanar.moved; lost = labelsLost(b);
    const pieces: Piece[] = []; for (const [mat, list] of b.geometry()) for (const g of list) pieces.push({ mat: g.userData.skin ?? mat, g });
    // A wall drawn across a doorway has no collider to give it away: you walk through it, and nobody sees the next room.
    const cast = new THREE.Raycaster(), both = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide });
    for (const { id, pos, size, axis, hatch } of b.data.doors) if (!hatch) {
      const at = new THREE.Vector3(...pos), way = axis === 'x' ? new THREE.Vector3(0, 0, 1) : new THREE.Vector3(1, 0, 0), side = axis === 'x' ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(0, 0, 1), w = axis === 'x' ? size[0] : size[2], reach = 1.2;
      const box = new THREE.Box3().setFromCenterAndSize(at, new THREE.Vector3(...size)).expandByVector(way.clone().multiplyScalar(reach));
      for (const { mat, g } of pieces) {
        if (!g.boundingBox) g.computeBoundingBox();
        if (!g.boundingBox!.intersectsBox(box)) continue;
        const mesh = new THREE.Mesh(g, both);
        let hits = 0;
        for (const u of [-0.3, 0, 0.3]) for (const v of [-0.25, 0, 0.25]) {
          cast.set(at.clone().addScaledVector(side, u * w).addScaledVector(way, -reach).setY(at.y + v * size[1]), way); cast.far = 2 * reach;
          if (cast.intersectObject(mesh, false).length) hits++;
        }
        if (hits > 4) hung.push(`${id}: ${mat} (${hits} of 9)`);
      }
    }
    // What the merged geometry never holds: ice, water and machines with their own meshes, and every door leaf, shut and open.
    const own = (root: THREE.Object3D, name: string) => {
      root.updateWorldMatrix(true, true);
      root.traverse((o) => { if (!(o instanceof THREE.Mesh) || o instanceof THREE.InstancedMesh) return; for (let u: THREE.Object3D | null = o; u; u = u.parent) if (!u.visible) hidden.add(pieces.length); pieces.push({ mat: `${name} (${(o.material as THREE.Material).uuid ?? 'mixed'})`, g: o.geometry.clone().applyMatrix4(o.matrixWorld) }); });
    };
    for (const { object } of b.data.live) own(object, 'live');
    const mats = new Proxy({}, { get: () => still }) as Record<string, THREE.Material>;
    for (const door of b.data.doors) for (const open of [0, 1]) {
      const frame = new THREE.Group(); frame.add(doorLeaf(mats, door)); doorPlace(door, open, frame.position);
      own(frame, `door ${door.id} ${open ? 'open' : 'shut'}`);
    }
    // Stages of one machine that take turns (the pipe collar, whole and burst): both hidden now, and never seen together.
    const staged = (o: { i: number; j: number }) => hidden.has(o.i) && hidden.has(o.j);
    const doors = (o: { i: number; j: number }) => pieces[o.i]!.mat.startsWith('door') && pieces[o.j]!.mat.startsWith('door');
    const left = coplanarOverlaps(pieces).filter((o) => !doors(o) && !staged(o)).map((o) => ({ a: pieces[o.i]!.mat, b: pieces[o.j]!.mat, at: o.at.toArray() as [number, number, number], normal: o.n.toArray() as [number, number, number], area: o.area }));
    visible = visibleZFights(physics, left).sort((x, y) => y.area - x.area);
  });
  it('every printed label has its own place on the sheet', () => expect(lost).toBe(0));
  it('nothing is drawn across an open doorway', () => expect(hung).toEqual([]));
  it('the build separated its coplanar surfaces', () => expect(moved).toBeGreaterThan(0));
  it(`what the player can see shares no plane (under ${all} m2 in all, no patch over ${patch} m2)`, () => {
    const list = visible.slice(0, 5).map((f) => `${f.a}/${f.b} at ${f.at.map((v) => v.toFixed(1))} ${(f.area * 1e4).toFixed(0)} cm2`).join('; ');
    expect(visible.reduce((s, f) => s + f.area, 0), list).toBeLessThan(all);
    expect(visible[0]?.area ?? 0, list).toBeLessThan(patch);
  });
});
