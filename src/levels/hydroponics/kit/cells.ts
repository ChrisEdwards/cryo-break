// Say which paints throw shadows: a lamp draws every caster six times over, so let the big shapes cast and leave foil, bolts
// and trim out of it. What isn't a kit shape is also filed by where it stands, so that what is behind you isn't drawn.
import * as THREE from 'three';
import type { LevelBuilder } from '../../../game/level';
import { ICE } from '../../../render/materials/ring-extras';
import { RING } from '../../../render/materials/ring';
import { Tiered } from '../../../render/tiers';
import type { Paint } from './paint';

/** `cell` names the place a point belongs to; ice comes with `ice` set, and is best cut coarser. */
export function inCells(b: LevelBuilder, cell: (x: number, y: number, z: number, ice: boolean) => string, casts: readonly Paint[], build: () => void) {
  const geo = b.geo, mid = new THREE.Vector3(), size = new THREE.Vector3(), casters = new Set<string>(casts);
  b.geo = (mat, g, o) => {
    const ice = mat === ICE;
    // What already has a draw call of its own keeps it.
    if ((mat !== RING && !ice) || (o?.batch && o.batch !== 'ring-quiet')) return geo.call(b, mat, g, o);
    const castShadow = !ice && o?.castShadow !== false && casters.has(String(g.userData.skin ?? '').split(':')[1]!);
    const send = (piece: THREE.BufferGeometry, key: string) => geo.call(b, mat, piece, { ...o, batch: `${key}${castShadow ? ' casts' : ''}`, castShadow });
    // A kit shape is culled by its own cells, and cutting it up would lose its coarse version (render/tiers.ts).
    if (g instanceof Tiered) return send(g, ice ? 'kit-ice' : 'kit');
    g.computeBoundingBox(); g.boundingBox!.getCenter(mid); g.boundingBox!.getSize(size);
    if (Math.max(size.x, size.y, size.z) < 6) return send(g, cell(mid.x, mid.y, mid.z, ice));
    // Something that goes round the room: deal out its triangles.
    const loose = g.index ? g.toNonIndexed() : g, p = loose.getAttribute('position'), bins = new Map<string, number[]>();
    const at = (i: number, k: 'getX' | 'getY' | 'getZ') => (p[k](i) + p[k](i + 1) + p[k](i + 2)) / 3;
    for (let i = 0; i < p.count; i += 3) { const key = cell(at(i, 'getX'), at(i, 'getY'), at(i, 'getZ'), ice), bin = bins.get(key); if (bin) bin.push(i, i + 1, i + 2); else bins.set(key, [i, i + 1, i + 2]); }
    for (const [key, list] of bins) {
      const piece = new THREE.BufferGeometry().setIndex(list);
      for (const [name, a] of Object.entries(loose.attributes)) piece.setAttribute(name, a);
      const cut = piece.toNonIndexed(); cut.userData = { ...g.userData }; send(cut, key);
    }
  };
  try { build(); } finally { b.geo = geo; }
}
