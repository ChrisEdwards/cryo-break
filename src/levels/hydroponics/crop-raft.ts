// A floating crop raft: a white moulded deck with a lip and hand grips, net pots in rows, and a mat of roots hanging
// under it. Eleven years locked into ice.
import * as THREE from 'three';
import type { LevelBuilder } from '../../game/level';
import type { FoliagePlanting } from '../../render/foliage';
import { plantRandom } from '../../render/foliage-species';
import { hoarfrost } from '../../render/materials/hoarfrost';

export interface CropRaft {
  /** Where its middle lies, and which way it was pointing when the water froze. */
  x: number; z: number; yaw: number;
  /** How far it is tipped, end to end and side to side, in radians. */
  pitch?: number; roll?: number;
  /** Plants along it and across it. */
  rows?: [number, number];
  /** Only its roots show: it is frozen in under a floor. */
  sunk?: boolean;
  crop?: 'lettuce' | 'romaine' | 'basil'; seed: number;
}
export const RAFT_PITCH = 0.46, RAFT_BORDER = 0.36;
const PLASTIC = 'raft-plastic', POT = 'raft-pot', ROOTS = 'raft-roots';
const TOP = 0.085, DRAFT = 0.4;

export const raftSize = ({ rows: [n, m] = [7, 4] }: CropRaft): [number, number] =>
  [(n - 1) * RAFT_PITCH + RAFT_BORDER * 2, (m - 1) * RAFT_PITCH + RAFT_BORDER * 2];
export function raftOutline(raft: CropRaft): [number, number][] {
  const [w, d] = raftSize(raft), c = Math.cos(raft.yaw), s = Math.sin(raft.yaw);
  return [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([i, j]): [number, number] => {
    const x = i * w / 2, z = j * d / 2;
    return [raft.x + x * c + z * s, raft.z - x * s + z * c];
  });
}

/** Bevels leave slivers with no area, so no normal, and a normal of nothing shades as NaN. */
function whole(geometry: THREE.BufferGeometry) {
  const g = geometry.index ? geometry.toNonIndexed() : geometry, p = g.getAttribute('position'), keep: number[] = [], [a, b, c] = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
  for (let i = 0; i < p.count; i += 3) {
    a.fromBufferAttribute(p, i); b.fromBufferAttribute(p, i + 1).sub(a); c.fromBufferAttribute(p, i + 2).sub(a);
    if (b.cross(c).lengthSq() > 1e-14) keep.push(i, i + 1, i + 2);
  }
  return keep.length === p.count ? g : g.setIndex(keep).toNonIndexed();
}

function rounded<T extends THREE.Path>(path: T, w: number, d: number, r: number) {
  const [x, y] = [w / 2, d / 2];
  path.moveTo(-x + r, -y); path.lineTo(x - r, -y); path.quadraticCurveTo(x, -y, x, -y + r);
  path.lineTo(x, y - r); path.quadraticCurveTo(x, y, x - r, y); path.lineTo(-x + r, y);
  path.quadraticCurveTo(-x, y, -x, y - r); path.lineTo(-x, -y + r); path.quadraticCurveTo(-x, -y, -x + r, -y);
  return path;
}

export function raftMaterials(b: LevelBuilder) {
  b.derive(PLASTIC, 'steel', () => hoarfrost(new THREE.MeshStandardMaterial({ color: 0xcfd6d3, roughness: 0.46, metalness: 0 }),
    { cover: 0.1, up: 0.36, scale: 1.1, relief: 0.8 }));
  b.derive(POT, 'steel', () => new THREE.MeshStandardMaterial({ color: 0x1c211f, roughness: 0.9 }));
  b.derive(ROOTS, 'steel', () => new THREE.MeshStandardMaterial({ color: 0x4a4a38, roughness: 1 }));
}

/** `y` is the top of the ice. Rafts are scenery at ankle height: they carry no collider. */
export function cropRafts(b: LevelBuilder, rafts: CropRaft[], y: number, batch: string) {
  const plantings: FoliagePlanting[] = [];
  for (const raft of rafts) {
    const random = plantRandom(raft.seed), [w, d] = raftSize(raft), [n, m] = raft.rows ?? [7, 4];
    const pose = new THREE.Matrix4().compose(new THREE.Vector3(raft.x, y, raft.z),
      new THREE.Quaternion().setFromEuler(new THREE.Euler(raft.roll ?? 0, raft.yaw, raft.pitch ?? 0, 'YXZ')), new THREE.Vector3(1, 1, 1));
    const put = (mat: string, g: THREE.BufferGeometry) => b.geo(mat, whole(g).applyMatrix4(pose), { batch, castShadow: false });
    const holes: [number, number][] = [];
    for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) holes.push([(i - (n - 1) / 2) * RAFT_PITCH, (j - (m - 1) / 2) * RAFT_PITCH]);
    if (!raft.sunk) {
    // Deck, with a hole for every pot and a slot at each end to lift it by.
    const deck = rounded(new THREE.Shape(), w - 0.12, d - 0.12, 0.09);
    for (const [px, pz] of holes) { const hole = new THREE.Path(); hole.absarc(px, pz, 0.088, 0, Math.PI * 2, true); deck.holes.push(hole); }
    for (const side of [-1, 1]) {
      const slot = new THREE.Path(), sx = side * (w / 2 - 0.17);
      slot.absellipse(sx, 0, 0.034, 0.13, 0, Math.PI * 2, true); deck.holes.push(slot);
    }
    put(PLASTIC, new THREE.ExtrudeGeometry(deck, { depth: 0.05, bevelEnabled: false, curveSegments: 5 }).rotateX(-Math.PI / 2).translate(0, TOP - 0.075, 0));
    // The lip: a soft-edged ring standing 25 mm over the deck, and the hull under it.
    const lip = rounded(new THREE.Shape(), w - 0.03, d - 0.03, 0.13);
    lip.holes.push(rounded(new THREE.Path(), w - 0.15, d - 0.15, 0.08));
    put(PLASTIC, new THREE.ExtrudeGeometry(lip, { depth: TOP + 0.03, bevelEnabled: true, bevelSize: 0.015, bevelThickness: 0.015, bevelSegments: 2, curveSegments: 4 })
      .rotateX(-Math.PI / 2).translate(0, -0.045, 0));
    // Moulded ribs across the deck.
    for (let i = 1; i < n; i += 2) put(PLASTIC, new THREE.BoxGeometry(0.035, 0.022, d - 0.16).translate((i - n / 2) * RAFT_PITCH, TOP - 0.018, 0));
    }
    // Root mat: grown together, ragged round the edge, sagging out through the underside of the ice.
    const mat = new THREE.SphereGeometry(1, 34, 9, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), p = mat.getAttribute('position');
    const lump = (x: number, z: number, k: number) => Math.sin(x * 3.1 * k + raft.seed) * Math.sin(z * 3.7 * k + raft.seed * 2.3);
    for (let i = 0; i < p.count; i++) {
      const u = p.getX(i), v = p.getZ(i), r = Math.hypot(u, v), box = r > 0.001 ? r / Math.max(Math.abs(u), Math.abs(v)) : 1;
      // A rounded rectangle from a disc, then pushed in and out.
      const k = (1 + (box - 1) * 0.72) * (1 + 0.09 * lump(u * 2, v * 2, 1.7) + 0.05 * lump(v * 3, u * 3, 2.6));
      const x = u * k * (w / 2 + 0.07), z = v * k * (d / 2 + 0.07);
      p.setXYZ(i, x, -0.05 - (1 - r ** 7) * (DRAFT - 0.05) * (1 + 0.22 * lump(x, z, 1.3) + 0.14 * lump(z, x, 3.4)), z);
    }
    mat.computeVertexNormals();
    if (!raft.sunk) put(ROOTS, mat);
    if (!raft.sunk) for (const [px, pz] of holes) {
      put(POT, new THREE.CylinderGeometry(0.087, 0.066, 0.075, 9, 1).translate(px, TOP - 0.075, pz));
      if (random() < 0.07) continue; // an empty pot here and there
      const at = new THREE.Vector3(px, TOP - 0.035, pz).applyMatrix4(pose);
      plantings.push({ species: raft.crop ?? 'lettuce', pos: [at.x, at.y, at.z], yaw: random() * Math.PI * 2, height: 0.33 + random() * 0.11,
        spread: 0.95 + random() * 0.2, seed: raft.seed * 131 + plantings.length });
    }
    // Strands that hung on down through the water and froze there, crooked and tapering.
    const at: number[] = [];
    for (let i = 0; i < n * m * 5; i++) {
      const x = (random() - 0.5) * (w - 0.25), z = (random() - 0.5) * (d - 0.25), length = 0.07 + 0.36 * random() ** 2.4, a = random() * 6.28, r = 0.006 + 0.012 * random();
      const top = -DRAFT * 0.82, bend = 0.05 * random(), joints = [0, 0.4, 0.75, 1].map((t) => [x + Math.cos(a) * bend * Math.sin(t * 5), top - length * t, z + Math.sin(a) * bend * t * 2, r * (1 - t * 0.9)]);
      for (let j = 0; j < 3; j++) for (let k = 0; k < 3; k++) {
        const [c0, s0, c1, s1] = [Math.cos(k * 2.094), Math.sin(k * 2.094), Math.cos((k + 1) * 2.094), Math.sin((k + 1) * 2.094)], [p0, p1] = [joints[j], joints[j + 1]];
        const q = (p: number[], c: number, s: number) => [p[0] + c * p[3], p[1], p[2] + s * p[3]];
        const [A, B, C, D] = [q(p0, c0, s0), q(p0, c1, s1), q(p1, c0, s0), q(p1, c1, s1)];
        at.push(...A, ...B, ...C, ...B, ...D, ...C);
      }
    }
    const strands = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(at, 3));
    strands.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(at.length / 3 * 2), 2));
    strands.computeVertexNormals();
    put(ROOTS, strands);
  }
  return plantings;
}
