// Put a painted shape into the level. Everything in the ring material goes through here.
import * as THREE from 'three';
import { DRY, RING, RING_FINE, SHADE, fineRing, paintByte, ringMaterial } from '../../render/materials/ring';
import type { RingPaintName } from '../../render/materials/ring-paints';
import type { LevelBuilder } from '../../game/level';
import { DECAL, ICE, LENS, LENS_GAIN, WASH, clearIceMaterial, lensMaterial, washMaterial } from '../../render/materials/ring-extras';
import { decalQuad, type Decal } from './labels';
import { cook, reachOf, unmade, whenMade } from '../../render/later';
import { eachTier, keepLonger, Tiered, tiered } from '../../render/tiers';
import { join, move, type G } from './shape';

export type Paint = RingPaintName;
export interface Coat {
  /** Tone of this piece against its neighbours, around 1. */
  shade?: number;
  /** 0..1: rime, then frost that hides the paint at 1. */
  frost?: number;
  /** 0..1: condensation. Ignored where there is frost. */
  wet?: number;
  /** Scales the rubbing on edges. */
  wear?: number;
  /** Metres to slide the texture, so that neighbours don't match. `true` picks a spot from the piece's own place. */
  slide?: [number, number] | true;
  shadow?: boolean;
  /** A thin tube's radius in metres: it is never drawn finer than a pixel (`fineRing`). One draw a room for them all. */
  fine?: number;
  /** Own draw call: something a script moves or hides. */
  batch?: string;
}

/** Run blockout code for its colliders alone: what it would have drawn is dropped, whichever builder call drew it (shells,
 * boxes, ramps and door frames as well as `geo`). Wrap a room's walls, slabs and inclines in this once the kit has
 * dressed them, and the walking, the footsteps and the shooting stay exactly as they were. */
export function collidersOnly(b: LevelBuilder, build: () => void) {
  const sink = b as unknown as { push?: (mat: string, g: THREE.BufferGeometry) => void }, own = Object.hasOwn(sink, 'push'), push = sink.push;
  const { geo, strip } = b;
  b.geo = () => {}; b.strip = () => {}; sink.push = () => {};
  try { build(); } finally { b.geo = geo; b.strip = strip; if (own) sink.push = push; else delete sink.push; }
}

const seen = new WeakSet<LevelBuilder>();
/** Repeatable 0..1 from numbers: dressing must build the same every time. */
export const hash = (...k: number[]) => {
  let h = 2166136261;
  for (const v of k) { h ^= Math.round(v * 1000) | 0; h = Math.imul(h, 16777619); h ^= h >>> 13; h = Math.imul(h, 0x5bd1e995); h ^= h >>> 15; }
  return (h >>> 0) / 4294967296;
};
/** `hash` stretched over from..to. */
export const pick = (from: number, to: number, ...k: number[]) => from + (to - from) * hash(...k);

/** The level needs the ring's material: `put` asks for itself, and so must anything that hands ring geometry elsewhere. */
export function useRing(b: LevelBuilder) { if (!seen.has(b)) { seen.add(b); b.derive(RING, 'steel', () => ringMaterial()); } }
export function put(b: LevelBuilder, paint: Paint, g: G, coat: Coat = {}) {
  if (!unmade(g) && !g.getAttribute('position').count) return;
  useRing(b); paintByte(paint); // (the shape may be made long after its surface is needed)
  whenMade(g, (t) => paintOn(paint, t, coat));
  // Two pieces of one paint, cut from different places on the sheet, flicker as surely as two paints do.
  // Rounded: the last digits of a sine differ from one browser to the next, and with the name the whole level's bake.
  const short = (v: number) => +v.toFixed(4), { slide } = coat;
  g.userData.skin = `${RING}:${paint}:${Array.isArray(slide) ? slide.map(short) : slide ?? ''}:${short(coat.shade ?? 1)}`;
  if (coat.fine) {
    const r = coat.fine;
    whenMade(g, (t) => eachTier(t, (one) => one.setAttribute('fine', new THREE.BufferAttribute(new Float32Array(one.getAttribute('position').count).fill(r), 1))));
    b.derive(RING_FINE, 'steel', () => fineRing(ringMaterial()));
  }
  b.geo(coat.fine ? RING_FINE : RING, g, { nativeUV: true, ...(coat.batch || coat.shadow === false ? { batch: coat.batch ?? 'ring-quiet', castShadow: coat.shadow !== false } : {}) });
}
/** Write a paint and its coat into a shape's colours. */
function paintOn(paint: Paint, g: G, coat: Coat) {
  const id = paintByte(paint), shade = coat.shade ?? 1, wear = coat.wear ?? 1, cold = Math.round(128 + 127 * (coat.frost || -(coat.wet ?? 0)));
  const p = g.getAttribute('position'); if (!p.count) return;
  const [du, dv] = !coat.slide ? [0, 0] : coat.slide === true ? [hash(p.getX(0), p.getY(0), p.getZ(0)) * 7, hash(p.getZ(0), p.getX(0), p.getY(0), 5) * 7] : coat.slide;
  eachTier(g, (t) => {
    const a = t.getAttribute('color').array as Uint8Array;
    for (let i = 0; i < a.length; i += 4) { a[i] = id; a[i + 1] = Math.min(255, a[i + 1]! * shade); a[i + 2] = Math.min(255, a[i + 2]! * wear); a[i + 3] = cold; }
    if (!du && !dv) return;
    const uv = t.getAttribute('uv') as THREE.BufferAttribute;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) + du, uv.getY(i) + dv);
  });
}

/** Any plain geometry made fit for a kit paint: loose triangles, uv in metres on the side each faces, and a neutral coat. */
export function toRing(g: THREE.BufferGeometry): THREE.BufferGeometry {
  const from = g.index ? g.toNonIndexed() : g, out = new Tiered(), p = from.getAttribute('position');
  if (!from.getAttribute('normal')) from.computeVertexNormals();
  const n = from.getAttribute('normal'), uv = new Float32Array(p.count * 2), color = new Uint8Array(p.count * 4);
  for (let i = 0; i < p.count; i += 3) {
    const nx = Math.abs(n.getX(i) + n.getX(i + 1) + n.getX(i + 2)), ny = Math.abs(n.getY(i) + n.getY(i + 1) + n.getY(i + 2)), nz = Math.abs(n.getZ(i) + n.getZ(i + 1) + n.getZ(i + 2));
    for (let k = i; k < i + 3; k++) {
      const [u, v] = ny > nx && ny > nz ? [p.getX(k), p.getZ(k)] : nx > nz ? [p.getZ(k), p.getY(k)] : [p.getX(k), p.getY(k)];
      uv.set([u, v], k * 2); color.set([0, SHADE, 0, DRY], k * 4);
    }
  }
  out.setAttribute('position', new THREE.BufferAttribute(new Float32Array(p.array), 3)).setAttribute('normal', new THREE.BufferAttribute(new Float32Array(n.array), 3))
    .setAttribute('uv', new THREE.BufferAttribute(uv, 2)).setAttribute('color', new THREE.BufferAttribute(color, 4, true));
  return tiered(out, 0.007);
}

/** Nothing in it reaches 13 cm from its first point. */
function tiny(g: G) {
  for (const closely of [false, true]) { const reach = reachOf(g, closely); if (reach && reach[0] > 0.13) return false; if (reach && reach[1] < 0.13) return true; }
  const p = cook(g).getAttribute('position').array; if (!p.length) return false;
  for (let i = 3; i < p.length; i += 3) if (Math.hypot(p[i]! - p[0]!, p[i + 1]! - p[1]!, p[i + 2]! - p[2]!) > 0.13) return false;
  return true;
}

type LampOptions = Parameters<LevelBuilder['lamp']>[4];
/** A part under construction: gathers shapes by paint in its own space, then places the lot in one go. */
export class Part {
  private bins = new Map<string, { paint: Paint; coat: Coat; parts: G[] }>();
  private extras: ((b: LevelBuilder, m: THREE.Matrix4) => void)[] = [];
  add(paint: Paint, g: G, coat: Coat = {}) {
    // A bolt's shadow is under a pixel of the lamp's map, and every caster is drawn six times a frame.
    if (coat.shadow === undefined && !coat.batch && tiny(g)) coat = { ...coat, shadow: false };
    const key = paint + JSON.stringify(coat);
    let bin = this.bins.get(key); if (!bin) this.bins.set(key, (bin = { paint, coat, parts: [] }));
    bin.parts.push(g);
    return this;
  }
  /** A print or a stain, centred at x, y, z, facing +z unless turned. Sits 3 mm off the surface you name. */
  decal(d: Decal, x: number, y: number, z: number, ry = 0, rx = 0, rz = 0) {
    this.extras.push((b, m) => b.geo(DECAL, move(decalQuad(b, d).translate(0, 0, 0.003), x, y, z, ry, rx, rz).applyMatrix4(m), { nativeUV: true, batch: 'kit-print', castShadow: false }));
    return this;
  }
  /** The dark under and close round a thing `w` by `d` that stands on the floor at x, y, z. Without it, a prop floats. */
  shade(w: number, d: number, x: number, y: number, z: number, strength = 0.85, ry = 0) {
    const out = 0.3 + 0.12 * Math.min(w, d);
    return this.decal({ kind: 'shade', w: w + 2 * out, h: d + 2 * out, strength }, x, y + 0.004, z, ry, -Math.PI / 2);
  }
  /** A print bent round a cylinder of radius r whose axis is the matrix's x and whose front is its z. */
  wrap(d: Decal, r: number, at: THREE.Matrix4) {
    this.extras.push((b, m) => b.geo(DECAL, bendQuad(decalQuad(b, d), r).applyMatrix4(at).applyMatrix4(m), { nativeUV: true, batch: 'kit-print', castShadow: false }));
    return this;
  }
  /** A shining lens (any ring shape) in one colour. Strength 1 reads as standby light, 3 as a working lamp. */
  lens(g: G, color: number, strength: number) {
    this.extras.push((b, m) => putLens(b, g.applyMatrix4(m), color, strength));
    return this;
  }
  /** Clear ice. Colour attribute as shapes make it; `thick` 0..1 is how milky. */
  ice(g: G, thick = 0.7) {
    this.extras.push((b, m) => putIce(b, g.applyMatrix4(m), thick));
    return this;
  }
  /** A soft pool of light on a flat surface: `rx`, `ry` its reach in metres. Faces +z unless turned. */
  /** `bend` is how far the wall stands out at a place along it: a flat pool on a curved wall ends in a hard line where it sinks in. */
  wash(color: number, strength: number, w: number, h: number, x: number, y: number, z: number, ry = 0, rx = 0, bend?: (along: number) => number) {
    this.extras.push((b, m) => putWash(b, move(washQuad(color, strength, w, h, -1, 1, bend), x, y, z, ry, rx).applyMatrix4(m)));
    return this;
  }
  /** A wash on a wall whose foot is dark up to `foot`. A wash only adds light, so a pool across both paints shows on the dark one as a
   * pale disc: below the line it is as weak as what that paint gives back. */
  washWall(color: number, strength: number, w: number, h: number, x: number, y: number, z: number, foot: number, dark = 0.16) {
    const t = (foot - y) / (h / 2);
    if (t <= -1) return this.wash(color, strength, w, h, x, y, z);
    this.extras.push((b, m) => { for (const [lo, hi, k] of [[-1, Math.min(1, t), dark], [t, 1, 1]] as const) if (hi > lo) putWash(b, move(washQuad(color, strength * k, w, h, lo, hi), x, y, z).applyMatrix4(m)); });
    return this;
  }
  lamp(x: number, y: number, z: number, color: number, intensity: number, distance: number, o?: LampOptions) {
    this.extras.push((b, m) => { const p = new THREE.Vector3(x, y, z).applyMatrix4(m); b.lamp([p.x, p.y, p.z], color, intensity, distance, o); });
    return this;
  }
  /** Anything else that wants the part's place in the world. */
  then(f: (b: LevelBuilder, m: THREE.Matrix4) => void) { this.extras.push(f); return this; }
  /** Put `other` inside this part. */
  merge(other: Part, x = 0, y = 0, z = 0, ry = 0, rx = 0, rz = 0) {
    return this.mergeAt(other, new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(rx, ry, rz, 'YXZ')).setPosition(x, y, z));
  }
  mergeAt(other: Part, m: THREE.Matrix4) {
    for (const { paint, coat, parts } of other.bins.values()) for (const g of parts) this.add(paint, g.applyMatrix4(m), coat);
    for (const f of other.extras) this.extras.push((b, at) => f(b, at.clone().multiply(m)));
    return this;
  }
  /** The painted shapes as one geometry, for a mesh that moves by itself: draw it with the level's RING material. Prints,
   * lenses and ice are left behind. */
  bake(): G {
    const all = [...this.bins.values()].map(({ paint, coat, parts }) => { const g = parts.length > 1 ? join(...parts) : parts[0]!; paintOn(paint, g, coat); return g; });
    return all.length > 1 ? join(...all) : all[0]!;
  }
  /** Place with a matrix, or a position and a turn about y. */
  place(b: LevelBuilder, at: THREE.Matrix4 | readonly [number, number, number], yaw = 0, over: Coat = {}) {
    const m = at instanceof THREE.Matrix4 ? at : new THREE.Matrix4().makeRotationY(yaw).setPosition(at[0], at[1], at[2]);
    for (const { paint, coat, parts } of this.bins.values()) put(b, paint, (parts.length > 1 ? join(...parts) : parts[0]!).applyMatrix4(m), { ...coat, ...over });
    for (const f of this.extras) f(b, m);
    this.bins.clear(); this.extras.length = 0;
  }
}

/** Roll a flat print round the x axis at radius r, five facets high. */
function bendQuad(quad: G, r: number): G {
  quad.computeBoundingBox();
  const { min, max } = quad.boundingBox!, w = max.x - min.x, h = max.y - min.y, uv = quad.getAttribute('uv'), tint = quad.getAttribute('color').array.slice(0, 4);
  const us = Array.from({ length: uv.count }, (_, i) => uv.getX(i)), vs = Array.from({ length: uv.count }, (_, i) => uv.getY(i));
  const u0 = Math.min(...us), u1 = Math.max(...us), v0 = Math.min(...vs), v1 = Math.max(...vs), n = 5, half = Math.min(1.2, h / r / 2);
  const pos: number[] = [], nor: number[] = [], tex: number[] = [];
  const corner = (x: number, t: number) => { const a = half * (t * 2 - 1); pos.push((x - 0.5) * w, Math.sin(a) * r, Math.cos(a) * r); nor.push(0, Math.sin(a), Math.cos(a)); tex.push(u0 + (u1 - u0) * x, v0 + (v1 - v0) * t); };
  for (let k = 0; k < n; k++) for (const [x, e] of [[0, 0], [1, 0], [1, 1], [0, 0], [1, 1], [0, 1]] as const) corner(x, (k + e) / n);
  const g = new THREE.BufferGeometry(), colors = new Uint8Array(pos.length / 3 * 4);
  for (let i = 0; i < colors.length; i += 4) colors.set(tint, i);
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(tex, 2)); g.setAttribute('color', new THREE.BufferAttribute(colors, 4, true));
  return g;
}
export function tintAll(g: G, color: number, alpha: number) {
  const c = new THREE.Color(color).convertLinearToSRGB();
  eachTier(g, (t) => {
    const n = t.getAttribute('position').count, a = new Uint8Array(n * 4);
    for (let i = 0; i < n; i++) a.set([c.r * 255, c.g * 255, c.b * 255, Math.min(255, alpha * 255)], i * 4);
    t.setAttribute('color', new THREE.BufferAttribute(a, 4, true));
  });
  return g;
}
export function putLens(b: LevelBuilder, g: G, color: number, strength: number) {
  b.derive(LENS, 'farmDiffuser', lensMaterial);
  keepLonger(g, 4);
  b.geo(LENS, tintAll(g, color, strength / LENS_GAIN), { nativeUV: true, batch: 'kit-lens', castShadow: false });
}
export function putIce(b: LevelBuilder, g: G, thick: number) {
  b.derive(ICE, 'ice', clearIceMaterial);
  eachTier(g, (t) => {
  const c = t.getAttribute('color') as THREE.BufferAttribute, a = new Uint8Array(c.count * 4);
  for (let i = 0; i < c.count; i++) { const s = Math.min(255, c.getY(i) * 1.5 * 235); a.set([s * 0.94, s * 0.985, s, (0.7 + 0.3 * c.getZ(i)) * thick * 255], i * 4); }
  t.setAttribute('color', new THREE.BufferAttribute(a, 4, true));
  });
  b.geo(ICE, g, { nativeUV: true, batch: 'kit-ice', castShadow: false });
}
/** `lo` and `hi` cut a strip out of the pool, in half heights from its middle. */
function washQuad(color: number, strength: number, w: number, h: number, lo = -1, hi = 1, bend?: (along: number) => number) {
  const g = tintAll(new THREE.PlaneGeometry(w, h, bend ? 24 : 1).toNonIndexed(), color, strength), uv = g.getAttribute('uv') as THREE.BufferAttribute, at = g.getAttribute('position') as THREE.BufferAttribute;
  for (let i = 0; i < uv.count; i++) { const v = uv.getY(i) > 0.5 ? hi : lo; uv.setXY(i, uv.getX(i) * 2 - 1, v); at.setY(i, (v * h) / 2); if (bend) at.setZ(i, bend(at.getX(i))); }
  return g;
}
export function putWash(b: LevelBuilder, g: G) {
  b.derive(WASH, 'steel', washMaterial);
  b.geo(WASH, g, { nativeUV: true, batch: 'kit-wash', castShadow: false });
}
