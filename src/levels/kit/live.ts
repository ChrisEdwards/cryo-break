// A kit Part as something that moves: your pod's capsule, a lap bar. Built on the page from the level's own materials, one
// mesh to a material, with its lenses as well as its paint (Part.bake gives the painted shapes alone). No kit labels.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import type { LevelBuilder } from '../../game/level';
import { ensureMaterials } from '../../render/materials';
import { cook } from '../../render/later';
import { DECAL } from '../../render/materials/ring-extras';
import { RING, ridingRing } from '../../render/materials/ring';
import { norm } from '../../render/models';
import type { Part } from './paint';

export function liveGroup(part: Part, mats: Record<string, THREE.Material>): THREE.Group {
  const by = new Map<string, { gs: THREE.BufferGeometry[]; cast: boolean }>(), base = new Map<string, [string, (m: THREE.MeshStandardMaterial) => THREE.Material]>();
  const sink = {
    geo(mat: string, g: THREE.BufferGeometry, o?: { castShadow?: boolean }) {
      if (mat === DECAL) throw new Error('liveGroup: kit labels live on the level\'s own sheet. Place them with the level, or use a print of your own');
      const cast = o?.castShadow !== false, key = mat + cast, lot = by.get(key) ?? by.set(key, { gs: [], cast }).get(key)!;
      lot.gs.push(plain(norm(cook(g), 1)));
    },
    derive(name: string, from: string, make: (m: THREE.MeshStandardMaterial) => THREE.Material) { base.set(name, [from, make]); return name; },
    lamp() {},
  };
  part.place(sink as unknown as LevelBuilder, new THREE.Matrix4());
  const group = new THREE.Group();
  for (const [key, { gs, cast }] of by) {
    const name = key.replace(/(true|false)$/, ''), from = base.get(name);
    if (!mats[name] && from) { ensureMaterials(mats, [from[0]]); mats[name] = from[1](mats[from[0]] as THREE.MeshStandardMaterial); }
    if (!mats[name]) throw new Error('missing material ' + name);
    const mesh = new THREE.Mesh(gs.length === 1 ? gs[0] : mergeGeometries(gs, false)!, mats[name]);
    mesh.castShadow = cast; mesh.receiveShadow = true; mesh.name = name;
    group.add(mesh);
  }
  return group;
}
/** Make the wear and frost on kit pieces travel with them. Keep the vector you get back at how far they have gone. */
export function rides(o: THREE.Object3D): THREE.Vector3 {
  const ride = new THREE.Vector3(), made = new Map<THREE.Material, THREE.Material>();
  o.traverse((m) => { if (!(m instanceof THREE.Mesh) || Array.isArray(m.material) || m.material.name !== RING) return; const own = made.get(m.material) ?? ridingRing(m.material, ride); made.set(m.material, own); m.material = own; });
  return ride;
}
/** A Part's painted shapes as one plain geometry, for something that has to fall to pieces (FractDef.chunks). */
export const loose = (part: Part) => plain(norm(cook(part.bake()), 1));
/** its attributes and nothing else: no tiers, so that lots of it merge */
function plain(from: THREE.BufferGeometry) {
  const g = new THREE.BufferGeometry(), s = from.index ? from.toNonIndexed() : from;
  for (const k of ['position', 'normal', 'uv', 'color']) if (s.getAttribute(k)) g.setAttribute(k, s.getAttribute(k));
  return g;
}
