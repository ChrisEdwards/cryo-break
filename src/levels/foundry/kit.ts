// Small helpers every Foundry zone uses: doors, sound emitters, arc outlines, flat slabs of any outline.
import * as THREE from 'three';
import { KEYS } from '../../game/keys';
import type { LevelBuilder, V3, Card } from '../../game/level';
import type { EmitterDef } from '../../audio/emitters';
import { arcPt } from './layout';

/** a station blast door: pos = floor centre of the doorway, axis = the direction the leaf spans */
export function door(b: LevelBuilder, id: string, pos: V3, axis: 'x' | 'z', o: { card?: Card; lockedUntil?: string; window?: boolean; w?: number; h?: number } = {}) {
  const w = o.w ?? 3, h = o.h ?? 3.5;
  b.data.doors.push({ id, pos: [pos[0], pos[1] + h / 2, pos[2]], size: axis === 'x' ? [w, h, 0.3] : [0.3, h, w], axis, card: o.card, lockedUntil: o.lockedUntil, window: o.window });
  b.doorFrame(pos, axis, w, h, o.card ? KEYS[o.card].color : 0x9fb0c0, o.card ? 1.3 : 2.5);
}
/** positional sound emitters */
export function snd(b: LevelBuilder, kind: EmitterDef['kind'], ...ps: V3[]) { for (const pos of ps) b.data.sounds.push({ kind, pos }); }
/** points along the gallery arc at radius r from angle a0 to a1 (degrees) */
export function arc(r: number, a0: number, a1: number, n: number): [number, number][] {
  const out: [number, number][] = []; for (let i = 0; i <= n; i++) out.push(arcPt(r, a0 + ((a1 - a0) * i) / n)); return out;
}
/** a flat slab of any outline (with optional holes), top at y: a walkable floor with an exact collider */
export function slab(b: LevelBuilder, poly: [number, number][], y: number, mat: string, o: { thick?: number; holes?: [number, number][][] } = {}) {
  const t = o.thick ?? 0.5, sh = new THREE.Shape();
  poly.forEach(([x, z], i) => (i ? sh.lineTo(x, -z) : sh.moveTo(x, -z))); sh.closePath();
  for (const h of o.holes ?? []) { const p = new THREE.Path(); h.forEach(([x, z], i) => (i ? p.lineTo(x, -z) : p.moveTo(x, -z))); p.closePath(); sh.holes.push(p); }
  const g = new THREE.ExtrudeGeometry(sh, { depth: t, bevelEnabled: false }); g.rotateX(-Math.PI / 2); g.translate(0, y - t, 0);
  b.solid(mat, g, 'mesh');
}
/** rectangle outline helper */
export const rect = (x0: number, z0: number, x1: number, z1: number): [number, number][] => [[x0, z0], [x1, z0], [x1, z1], [x0, z1]];
/** a vertical wall slab between two floor points (a thin partition, any angle) */
export function wall(b: LevelBuilder, a: [number, number], c: [number, number], y0: number, y1: number, mat: string, t = 0.4) {
  const L = Math.hypot(c[0] - a[0], c[1] - a[1]), yaw = Math.atan2(-(c[1] - a[1]), c[0] - a[0]);
  const g = new THREE.BoxGeometry(L, y1 - y0, t); g.rotateY(yaw); g.translate((a[0] + c[0]) / 2, (y0 + y1) / 2, (a[1] + c[1]) / 2);
  b.geo(mat, g);
  b.physics.addStaticBox(new THREE.Vector3((a[0] + c[0]) / 2, (y0 + y1) / 2, (a[1] + c[1]) / 2), new THREE.Vector3(L / 2, (y1 - y0) / 2, t / 2), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), yaw));
}
/** a window onto open space: a quad of the stars material (p0..p3 corners, any order: it is two-sided), 1 repeat per 24 m */
export function starQuad(b: LevelBuilder, p0: V3, p1: V3, p2: V3, p3: V3) {
  const g = new THREE.BufferGeometry(), P = [p0, p1, p2, p0, p2, p3];
  g.setAttribute('position', new THREE.Float32BufferAttribute(P.flat(), 3));
  const uv = (p: V3) => [(p[0] + p[2]) / 24, p[1] / 24];
  g.setAttribute('uv', new THREE.Float32BufferAttribute(P.flatMap(uv), 2));
  g.computeVertexNormals();
  b.raw('stars', g);
}
