// No two surfaces in one plane: a regression gate for z-fighting (the doorway, jamb and window-sill shimmer). Every
// level is built (LevelBuilder.build resolves coplanar overlaps, game/coplanar.ts), then scanned again; what is still
// shared, and could be seen by a camera standing in the level, must stay under a few hand-widths in all.
import { describe, it, expect, beforeAll } from 'vitest';
import * as THREE from 'three';
import { Physics } from '../src/game/physics';
import { LevelBuilder } from '../src/game/level';
import { LEVELS } from '../src/levels';
import { hydroponics } from '../src/levels/hydroponics';
import { coplanarOverlaps, resolveCoplanar, type Piece } from '../src/game/coplanar';
import { ladderGeometry } from '../src/render/ladder';
import { visibleZFights, type ZFight } from '../src/dev/zfight-visible';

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
  it('leaves the underside of a crate standing on a floor alone', () => {
    const floor: Piece = { mat: 'concrete', g: box(-5, -0.5, -5, 5, 0, 5) };
    const crate: Piece = { mat: 'hullDark', g: box(-0.5, 0, -0.5, 0.5, 1, 0.5) }, foot: Piece = { mat: 'steel', g: box(-0.6, 0, -0.6, -0.4, 0.05, -0.4) };
    resolveCoplanar([floor, crate, foot]);
    crate.g.computeBoundingBox(); expect(crate.g.boundingBox!.min.y).toBe(0);
  });
});

// Hydroponics is still a blockout outside the campaign list, so it joins the gate by name.
for (const def of [...LEVELS, hydroponics]) describe(`Level ${def.number} (${def.id}): no z-fighting`, () => {
  let visible: ZFight[] = [], moved = 0;
  beforeAll(async () => {
    const physics = new Physics(); await physics.init();
    const b = new LevelBuilder(physics); def.build(b);
    b.build(new Proxy({}, { get: () => new THREE.MeshBasicMaterial() }) as Record<string, THREE.Material>); physics.world.step();
    moved = b.coplanar.moved;
    const pieces: Piece[] = []; for (const [mat, list] of b.geometry()) for (const g of list) pieces.push({ mat, g });
    const left = coplanarOverlaps(pieces).map((o) => ({ a: pieces[o.i]!.mat, b: pieces[o.j]!.mat, at: o.at.toArray() as [number, number, number], normal: o.n.toArray() as [number, number, number], area: o.area }));
    visible = visibleZFights(physics, left).sort((x, y) => y.area - x.area);
  }, 120000);
  it('the build separated its coplanar surfaces', () => expect(moved).toBeGreaterThan(0));
  it('what the player can see shares no plane (under 0.1 m2 in all, no patch over 0.05 m2)', () => {
    const list = visible.slice(0, 5).map((f) => `${f.a}/${f.b} at ${f.at.map((v) => v.toFixed(1))} ${(f.area * 1e4).toFixed(0)} cm2`).join('; ');
    expect(visible.reduce((s, f) => s + f.area, 0), list).toBeLessThan(0.1);
    expect(visible[0]?.area ?? 0, list).toBeLessThan(0.05);
  });
});
