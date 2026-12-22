import * as THREE from 'three';

/** Index a triangle soup: vertices that match in every attribute, bit for bit, are stored once. Three's `mergeVertices`
 * builds a string per vertex; this hashes the raw words, about 0.1 µs each, so whole rooms can go through it. */
export function weld(g: THREE.BufferGeometry): THREE.BufferGeometry {
  if (g.index) return g;
  const attrs = Object.entries(g.attributes) as [string, THREE.BufferAttribute][], n = attrs[0]![1].count;
  if (attrs.some(([, a]) => (a.itemSize * a.array.BYTES_PER_ELEMENT) % 4 || a.array.byteOffset % 4)) return g;
  const words = attrs.map(([, a]) => ({ w: a.itemSize * a.array.BYTES_PER_ELEMENT / 4, u: new Uint32Array(a.array.buffer, a.array.byteOffset, a.count * a.itemSize * a.array.BYTES_PER_ELEMENT / 4) }));
  let size = 1024; while (size < n * 1.6) size *= 2;
  const table = new Int32Array(size).fill(-1), kept = new Uint32Array(n), index = n > 65535 ? new Uint32Array(n) : new Uint16Array(n), mask = size - 1;
  let count = 0;
  for (let i = 0; i < n; i++) {
    let h = 0x811c9dc5;
    for (const { w, u } of words) for (let k = i * w, e = k + w; k < e; k++) { h = Math.imul(h ^ u[k]!, 0x01000193); h ^= h >>> 15; }
    let slot = h & mask, found = -1;
    while (table[slot]! >= 0) {
      const at = table[slot]!, j = kept[at]!; let same = true;
      for (const { w, u } of words) { for (let k = 0; k < w; k++) if (u[i * w + k] !== u[j * w + k]) { same = false; break; } if (!same) break; }
      if (same) { found = at; break; }
      slot = (slot + 1) & mask;
    }
    if (found < 0) { found = count; kept[count] = i; table[slot] = count++; }
    index[i] = found;
  }
  const out = new THREE.BufferGeometry();
  attrs.forEach(([name, a], m) => {
    const { w, u } = words[m]!, to = new Uint32Array(count * w);
    for (let i = 0; i < count; i++) for (let k = 0; k < w; k++) to[i * w + k] = u[kept[i]! * w + k]!;
    const Type = a.array.constructor as new (b: ArrayBuffer) => THREE.TypedArray;
    out.setAttribute(name, new THREE.BufferAttribute(new Type(to.buffer), a.itemSize, a.normalized));
  });
  out.setIndex(new THREE.BufferAttribute(index, 1));
  out.userData = g.userData;
  return out;
}
