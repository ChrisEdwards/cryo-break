// The coplanar moves a build works out beforehand (game/level-bake.ts) must be the ones the search would make, and must
// be refused by any geometry but the one they were made for.
import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { resolveCoplanar, move, type Move, type Piece } from '../src/game/coplanar';
import { markPieces, readMoves, writeBake, type Bake } from '../src/game/level-bake';

const box = (x0: number, y0: number, z0: number, x1: number, y1: number, z1: number) => new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0).toNonIndexed().translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
/** a floor with plates let into it, and two rooms' walls back to back: whole moves and single faces */
const scene = (nudge = 0): Piece[] => [
  { mat: 'concrete', g: box(-5, -0.5, -5, 5, 0, 5), structural: true, inner: new THREE.Vector3(0, 1, 0) },
  ...Array.from({ length: 90 }, (_, i): Piece => ({ mat: i % 2 ? 'steel' : 'brass', g: box(-4.5 + (i % 10) * 0.9 + (i === 77 ? nudge : 0), -0.05, -4 + Math.floor(i / 10) * 0.9, -4 + (i % 10) * 0.9 + (i === 77 ? nudge : 0), 0, -3.5 + Math.floor(i / 10) * 0.9) })),
  { mat: 'concrete', g: box(-5, 0, -5.5, 5, 4, -5), structural: true, inner: new THREE.Vector3(0, 0, 1) },
  { mat: 'brick', g: box(-1, 0, -5.5, 1, 3, -5), structural: true, inner: new THREE.Vector3(0, 0, -1) },
];
const corners = (pieces: Piece[]) => pieces.map(({ g }) => [...g.getAttribute('position').array]);
const shipped = (pieces: Piece[]) => { const marks = markPieces(pieces), log: Move[] = []; resolveCoplanar(pieces, undefined, log); return JSON.parse(JSON.stringify(writeBake(pieces, marks, log))) as Bake; };

describe('moves worked out beforehand', () => {
  it('are the ones the search makes', () => {
    const searched = scene(), known = scene(), bake = shipped(scene());
    expect(resolveCoplanar(searched)).toBeGreaterThan(80);
    const moves = readMoves(bake, known);
    expect(moves!.some((m) => m.tris)).toBe(true); expect(moves!.some((m) => !m.tris)).toBe(true);
    moves!.forEach((m) => move(known, m));
    expect(corners(known)).toEqual(corners(searched));
  });
  it('are refused when a plate moved by a millimetre, changed its paint, or went away', () => {
    const bake = shipped(scene()), painted = scene(); painted[40]!.mat = 'gold';
    expect(readMoves(bake, scene())).not.toBeNull();
    expect(readMoves(bake, scene(0.001))).toBeNull();
    expect(readMoves(bake, painted)).toBeNull();
    expect(readMoves(bake, scene().slice(1))).toBeNull();
    expect(readMoves(null, scene())).toBeNull();
  });
  it('put up with a face cut along its other diagonal, unless a move names its triangles or the bake is exact', () => {
    // the top of piece `pi`, its two triangles started from another corner: same count, same outline
    const recut = (pi: number) => { const all = scene(), a = all[pi]!.g.getAttribute('position').array as Float32Array, q = [0, 1, 2, 4].map((k) => [...a.slice(36 + k * 3, 39 + k * 3)]); [q[0]!, q[1]!, q[3]!, q[0]!, q[3]!, q[2]!].forEach((c, k) => a.set(c, 36 + k * 3)); return all; };
    const bake = shipped(scene());
    expect(readMoves(bake, recut(40))).not.toBeNull();
    expect(readMoves({ ...bake, exact: true }, recut(40))).toBeNull();
    expect(readMoves(bake, recut(92))).toBeNull();
  });
});
