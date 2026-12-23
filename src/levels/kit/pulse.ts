// The lavender line: one light fitting that runs along a cornice in every room of the cryo deck. It swells and fades like
// somebody asleep, and it hangs on the mains, so it dips and comes back with the lamps. Every line on the level reads one
// number, which the game sets once a frame: they breathe together, for one draw a room and one for the glow.
import * as THREE from 'three';
import type { LevelBuilder } from '../../game/level';
import { LENS_GAIN } from '../../render/materials/ring-extras';
import { molding } from './molding';
import { tintAll, Part, type Paint } from './paint';
import { unit, type V2, type V3 } from './shape';

/** What the line looks like, and what it has to give off to look so once the film curve has paled it. */
export const LAVENDER = 0xc3b5ff;
const EMITS = 0xa88eff;
export const PULSE = 'pulse-line';
const HALO = 'decal-pulse-halo';
/** How bright every line is now: 1 on average. */
const breath = { value: 1 };
export const breathing = () => breath.value;
/** The room's mains as light: 1 with the power up. For anything else that shines by itself and has to fail with the lamps. */
export const power = { value: 1 };
/** The clock everything that breathes or drifts keeps: seconds. */
export const seconds = { value: 0 };
const PERIOD = 5, SWELL = 0.15;
/** Called once a frame by the game with the room's mains, 0..1. */
export function breathe(now: number, mains: number) {
  const t = now / PERIOD * Math.PI * 2;
  // In quicker than out, as breath is.
  power.value = mains * mains; seconds.value = now;
  breath.value = (1 + SWELL * Math.sin(t - 0.35 * Math.cos(t))) * mains * mains;
}

export function lineMaterial() {
  const m = new THREE.MeshBasicMaterial({ vertexColors: true });
  m.name = PULSE;
  m.onBeforeCompile = (s) => {
    s.uniforms.uBreath = breath;
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uBreath;')
      .replace('#include <color_fragment>', `diffuseColor.rgb = vColor.rgb * vColor.rgb * (vColor.a * ${LENS_GAIN.toFixed(1)} * uBreath + 0.02);`);
  };
  m.customProgramCacheKey = () => PULSE;
  return m;
}
function haloMaterial() {
  const m = new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 });
  m.name = HALO;
  m.onBeforeCompile = (s) => {
    s.uniforms.uBreath = breath;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vHalo;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvHalo = uv;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uBreath; varying vec2 vHalo;')
      .replace('#include <color_fragment>', `float across = clamp(1.0 - abs(vHalo.x), 0.0, 1.0);
        diffuseColor = vec4(vColor.rgb * vColor.rgb, vColor.a * across * across * across * clamp(vHalo.y, 0.0, 1.0) * uBreath);`);
  };
  m.customProgramCacheKey = () => HALO;
  return m;
}

export interface PulseOptions {
  /** Width of the light. The deck's line is 4 cm. */
  width?: number;
  strength?: number;
  /** How far its glow reaches across what it's let into, and how strong it is. null for none. */
  glow?: [metres: number, strength: number] | null;
  /** Its own channel, for a line that isn't let into a cornice. */
  channel?: Paint;
}
/** The line along `points`, shining the way `facing` points (once, or per point). The points are the light's face. */
export function pulseLine(p: Part, points: V3[], facing: V3 | V3[], o: PulseOptions = {}) {
  const w = (o.width ?? 0.04) / 2, k = o.strength ?? 1.3, dir = (i: number): V3 => Array.isArray(facing[0]) ? (facing as V3[])[i]! : facing as V3;
  const bar: V2[] = [[-w, -0.004], [w, -0.004], [w, 0], [w * 0.5, 0.004], [-w * 0.5, 0.004], [-w, 0]];
  const light = molding(points, facing, bar, { coarse: 0.004 });
  p.then((b, m) => { b.derive(PULSE, 'steel', lineMaterial); b.geo(PULSE, tintAll(light.applyMatrix4(m), EMITS, k / LENS_GAIN), { nativeUV: true, batch: 'kit-pulse', castShadow: false }); });
  if (o.channel) {
    const c = w + 0.004, e = c + 0.022;
    p.add(o.channel, molding(points, facing, [[-e, -0.03], [-e, 0.012], [-e + 0.006, 0.018], [-c - 0.004, 0.018], [-c, 0.012], [-c, -0.012], [c, -0.012], [c, 0.012], [c + 0.004, 0.018], [e - 0.006, 0.018], [e, 0.012], [e, -0.03]]), {});
  }
  const [reach, strength] = o.glow === null ? [0, 0] : o.glow ?? [0.22, 0.13];
  if (reach) p.then((b, m) => { b.derive(HALO, 'steel', haloMaterial); halo(b, points, dir, reach, strength, m); });
  return p;
}
/** A ribbon laid over the surface the line is let into, brightest along the light and gone at `reach` either side. */
function halo(b: LevelBuilder, points: V3[], facing: (i: number) => V3, reach: number, strength: number, m: THREE.Matrix4) {
  const pos: number[] = [], uv: number[] = [], last = points.length - 1, at = new THREE.Vector3(), t = new THREE.Vector3(), n = new THREE.Vector3(), a = new THREE.Vector3();
  const rim = (i: number, s: number) => {
    t.fromArray(points[Math.min(last, i + 1)]!).sub(at.fromArray(points[Math.max(0, i - 1)]!)).normalize(); n.fromArray(unit(facing(i)));
    a.crossVectors(n, t).normalize(); at.fromArray(points[i]!).addScaledVector(a, s * reach).addScaledVector(n, 0.03);
    pos.push(at.x, at.y, at.z); uv.push(s, i === 0 || i === last ? 0 : 1);
  };
  for (let i = 0; i < last; i++) for (const s of [-1, 0]) { rim(i, s); rim(i + 1, s + 1); rim(i, s + 1); rim(i, s); rim(i + 1, s); rim(i + 1, s + 1); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.computeVertexNormals();
  b.geo(HALO, tintAll(g.applyMatrix4(m), EMITS, strength), { nativeUV: true, batch: 'kit-halo', castShadow: false });
}
