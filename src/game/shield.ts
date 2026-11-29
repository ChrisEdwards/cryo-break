// Bulwark front shield: finite integrity, visibly degrades (hex cells drop out, cracks, electric arcs) until it breaks.
import * as THREE from 'three';
import { audio } from '../audio';
import type { Game } from './game';

const R = 1.25, H = 1.9, THETA0 = Math.PI - 0.75, THETA_LEN = 1.5;
const ARC_LEN = R * THETA_LEN;
const rnd = (a: number, b: number) => a + Math.random() * (b - a);
const clamp = (x: number, a: number, b: number) => Math.min(b, Math.max(a, x));
/** integrity fractions that trigger a visible fracture event */
export const SHIELD_STAGES = [0.66, 0.33];

export const shieldGeometry = () => new THREE.CylinderGeometry(R, R, H, 24, 1, true, THETA0, THETA_LEN);

export interface ShieldHit { stage: number; broken: boolean }

/** Pure integrity bookkeeping (no rendering). */
export class ShieldState {
  hp: number; broken = false;
  constructor(public max: number) { this.hp = max; }
  get frac() { return this.hp / this.max; }
  hit(amount: number): ShieldHit {
    if (this.broken) return { stage: 0, broken: false };
    const before = this.frac;
    this.hp = Math.max(0, this.hp - amount);
    if (this.hp <= 0) { this.broken = true; return { stage: 0, broken: true }; }
    let stage = 0;
    SHIELD_STAGES.forEach((t, i) => { if (before > t && this.frac <= t) stage = i + 1; });
    return { stage, broken: false };
  }
}

const VERT = /* glsl */`
varying vec2 vUv;
void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`;

const FRAG = /* glsl */`
uniform float uTime, uInteg, uFlash, uBreak;
uniform vec2 uHitP[3];
uniform float uHitT[3];
varying vec2 vUv;
const vec2 SZ = vec2(${ARC_LEN.toFixed(4)}, ${H.toFixed(4)});
float h21(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
void main() {
  vec2 pm = vUv * SZ;
  vec2 hp = pm / 0.24;
  const vec2 r = vec2(1.0, 1.7320508);
  vec2 h = r * 0.5;
  vec2 a0 = mod(hp, r) - h, b0 = mod(hp - h, r) - h;
  vec2 gv = dot(a0, a0) < dot(b0, b0) ? a0 : b0;
  vec2 id = hp - gv;
  vec2 q = abs(gv);
  float edge = 0.5 - max(dot(q, vec2(0.5, 0.8660254)), q.x);   // 0 on the cell border, grows inward
  float rn = h21(id);
  float dmg = 1.0 - uInteg;
  float thr = 0.1 + uInteg * 0.9;                                // cells with rn above thr have fractured away
  float alive = step(rn, thr);
  float sick = smoothstep(0.0, 0.1, dmg);
  float weak = smoothstep(thr - 0.3, thr, rn) * alive * sick;     // next to fail: cracked and flickering
  float ember = (1.0 - alive) * (1.0 - smoothstep(thr, thr + 0.12, rn));  // just fractured: glowing rim
  float tick = floor(uTime * (9.0 + dmg * 16.0));
  float cellOn = mix(1.0, step(0.38, h21(id + tick * 0.37)), weak * 0.9);
  float border = 1.0 - smoothstep(0.0, 0.07, edge);

  float ripple = 0.0, glow = 0.0;
  for (int i = 0; i < 3; i++) {
    float t = uHitT[i];
    float d = distance(pm, uHitP[i]);
    ripple += (1.0 - smoothstep(0.0, 0.12, abs(d - t * 3.0))) * exp(-t * 5.0);
    glow += exp(-d * 4.0) * exp(-t * 10.0);
  }

  float ang = rn * 6.2831;
  vec2 dir = vec2(cos(ang), sin(ang));
  float cd = abs(dot(gv, vec2(-dir.y, dir.x)) + 0.05 * sin(dot(gv, dir) * 19.0 + rn * 40.0));
  float crack = (1.0 - smoothstep(0.0, 0.035, cd)) * weak * step(0.0, edge);

  vec3 healthy = vec3(1.0, 0.62, 0.2), dying = vec3(1.0, 0.16, 0.07), elec = vec3(0.55, 0.85, 1.0);
  vec3 col = mix(healthy, dying, smoothstep(0.7, 0.0, uInteg));
  float al = (0.06 + border * (0.45 + 0.4 * weak)) * alive * cellOn;
  al += crack * 0.9 + glow * 0.5 + uFlash * 0.35 * alive + ripple * 0.8;
  al += ember * border * 0.9;
  col = mix(col, elec, clamp(crack + weak * border * 0.6 + glow * 0.7, 0.0, 1.0));
  col = mix(col, vec3(1.0, 0.35, 0.1), ember);
  col = mix(col, vec3(1.0), clamp(ripple * 0.6 + uFlash * 0.4, 0.0, 1.0));

  float sx = smoothstep(0.0, 0.05, vUv.x) * (1.0 - smoothstep(0.95, 1.0, vUv.x));
  float sy = smoothstep(0.0, 0.05, vUv.y) * (1.0 - smoothstep(0.95, 1.0, vUv.y));
  al += (1.0 - sx * sy) * 0.35 * (1.0 - 0.5 * dmg) * (1.0 - uBreak);
  al *= 0.93 + 0.07 * sin(pm.y * 60.0 - uTime * 4.0);
  float stut = smoothstep(0.45, 0.0, uInteg);
  al *= 1.0 - stut * step(0.65, h21(vec2(floor(uTime * 22.0), 7.0))) * 0.75;
  al *= 1.0 - uBreak;
  col *= 1.0 + (crack + ripple + glow + uFlash) * 1.5;
  gl_FragColor = vec4(col, clamp(al, 0.0, 1.0));
}`;

const ARCS = 6, PTS = 9;
let glowMat: THREE.MeshStandardMaterial | null = null;
const _l = new THREE.Vector3(), _a = new THREE.Vector3(), _n = new THREE.Vector3();

interface Arc { life: number; u0: number; v0: number; u1: number; v1: number }

/** Visuals + audio for one Bulwark's shield. */
export class ShieldFx {
  private mat: THREE.ShaderMaterial;
  private arcs: Arc[] = [];
  private arcGeo = new THREE.BufferGeometry();
  private integ = 1; private flash = 0; private t = Math.random() * 100;
  private breakT = -1; private hitI = 0;
  private pts: THREE.Vector3[] = Array.from({ length: PTS }, () => new THREE.Vector3());

  constructor(private g: Game, private mesh: THREE.Mesh) {
    this.mat = new THREE.ShaderMaterial({
      vertexShader: VERT, fragmentShader: FRAG, transparent: true, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, depthWrite: false,
      uniforms: {
        uTime: { value: 0 }, uInteg: { value: 1 }, uFlash: { value: 0 }, uBreak: { value: 0 },
        uHitP: { value: [new THREE.Vector2(), new THREE.Vector2(), new THREE.Vector2()] }, uHitT: { value: [9, 9, 9] },
      },
    });
    mesh.material = this.mat;
    for (let i = 0; i < ARCS; i++) this.arcs.push({ life: 0, u0: 0, v0: 0, u1: 0, v1: 0 });
    this.arcGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(ARCS * (PTS - 1) * 6), 3));
    const lm = new THREE.LineBasicMaterial({ transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });
    lm.color.setRGB(2.4, 3.0, 3.8);
    const lines = new THREE.LineSegments(this.arcGeo, lm); lines.frustumCulled = false; lines.userData.noDebris = true;
    mesh.add(lines);
  }

  get shattering() { return this.breakT >= 0 && this.breakT < 0.4; }

  private surface(u: number, v: number, out: THREE.Vector3, lift = 0.02) {
    const th = THETA0 + u * THETA_LEN;
    return out.set(Math.sin(th) * (R + lift), (v - 0.5) * H, Math.cos(th) * (R + lift));
  }
  private world(u: number, v: number, out: THREE.Vector3) { return this.surface(u, v, out).applyMatrix4(this.mesh.matrixWorld); }
  private normal(u: number, out: THREE.Vector3) {
    const th = THETA0 + u * THETA_LEN;
    return out.set(Math.sin(th), 0, Math.cos(th)).transformDirection(this.mesh.matrixWorld);
  }
  private zapArc(u0: number, v0: number, u1: number, v1: number, life = rnd(0.07, 0.16)) {
    const a = this.arcs.reduce((b, x) => (x.life < b.life ? x : b));
    a.life = life; a.u0 = u0; a.v0 = v0; a.u1 = clamp(u1, 0.02, 0.98); a.v1 = clamp(v1, 0.04, 0.96);
  }

  /** a frontal hit landed: ripple, arcs, sparks, and any fracture/break event */
  impact(point: THREE.Vector3, res: ShieldHit, frac: number) {
    this.mesh.updateWorldMatrix(true, false);
    _l.copy(point); this.mesh.worldToLocal(_l);
    let th = Math.atan2(_l.x, _l.z); if (th < 0) th += Math.PI * 2;
    const u = clamp((th - THETA0) / THETA_LEN, 0.04, 0.96), v = clamp(_l.y / H + 0.5, 0.06, 0.94);
    const P = this.world(u, v, new THREE.Vector3()), N = this.normal(u, new THREE.Vector3());
    const slot = this.hitI++ % 3;
    (this.mat.uniforms.uHitP.value as THREE.Vector2[])[slot].set(u * ARC_LEN, v * H);
    (this.mat.uniforms.uHitT.value as number[])[slot] = 0;
    this.flash = Math.max(this.flash, 0.4);
    const n = 1 + (frac < SHIELD_STAGES[0] ? 1 : 0) + (frac < SHIELD_STAGES[1] ? 1 : 0);
    for (let i = 0; i < n; i++) this.zapArc(u, v, u + rnd(-0.22, 0.22), v + rnd(-0.28, 0.28));
    const fx = this.g.fx;
    fx.sparkBurst(P, N, Math.round(8 + (1 - frac) * 10), 0x9fd8ff, 7);
    fx.sparkBurst(P, N, 5, 0xffa040, 5);
    fx.flash(P, 0xffa040, 14, 4, 0.07);
    audio.play('shield_hit', { pos: P, volume: 0.65, pitch: 0.78 + 0.37 * frac });
    if (frac < SHIELD_STAGES[0] && Math.random() < 0.6) audio.play('shield_zap', { pos: P, volume: 0.6 });
    if (res.broken) this.shatter(P, N);
    else if (res.stage) this.fracture(P, N, u, v);
  }

  private fracture(P: THREE.Vector3, N: THREE.Vector3, u: number, v: number) {
    const fx = this.g.fx;
    for (let i = 0; i < 3; i++) this.zapArc(u + rnd(-0.1, 0.1), v + rnd(-0.1, 0.1), u + rnd(-0.45, 0.45), v + rnd(-0.45, 0.45), rnd(0.12, 0.25));
    fx.sparkBurst(P, N, 28, 0xbfe6ff, 11);
    fx.flash(P, 0x9fd8ff, 40, 7, 0.15);
    fx.addTrauma(0.1); this.g.post.aberration(0.25);
    fx.shards(P, 6, this.glow(), 0.07, 5, 0.5);
    this.flash = 1;
    audio.play('shield_crack', { pos: P });
  }

  private shatter(P: THREE.Vector3, N: THREE.Vector3) {
    const fx = this.g.fx;
    this.breakT = 0; this.flash = 1;
    for (let i = 0; i < ARCS; i++) this.zapArc(rnd(0.1, 0.9), rnd(0.1, 0.9), rnd(0, 1), rnd(0, 1), rnd(0.15, 0.3));
    fx.sparkBurst(P, N, 70, 0xffb060, 12);
    fx.sparkBurst(P, N, 45, 0xbfe6ff, 14);
    fx.flash(P, 0xffa040, 70, 9, 0.25);
    fx.addTrauma(0.3); this.g.post.aberration(0.5);
    fx.shards(P, 28, this.glow(), 0.09, 8, 1.4);
    audio.play('shield_break', { pos: P });
  }

  private glow() {
    return glowMat ??= new THREE.MeshStandardMaterial({ color: 0x110800, emissive: 0xffa040, emissiveIntensity: 3, toneMapped: false });
  }

  update(dt: number, frac: number, active: boolean) {
    this.t += dt;
    this.integ += (frac - this.integ) * Math.min(1, dt * 9);
    this.flash = Math.max(0, this.flash - dt * 6);
    const u = this.mat.uniforms;
    u.uTime.value = this.t; u.uInteg.value = this.integ; u.uFlash.value = this.flash;
    const ht = u.uHitT.value as number[]; for (let i = 0; i < 3; i++) ht[i] = Math.min(9, ht[i] + dt);
    if (this.breakT >= 0) { this.breakT += dt; u.uBreak.value = clamp(this.breakT / 0.3, 0, 1); }
    // ambient electrical failure grows as integrity falls
    const dmg = 1 - this.integ;
    if (active && dmg > 0.12 && Math.random() < (1 + dmg * dmg * 9) * dt) this.ambientZap(dmg);
    this.writeArcs(dt);
  }

  private ambientZap(dmg: number) {
    this.mesh.updateWorldMatrix(true, false);
    const u = rnd(0.1, 0.9), v = rnd(0.1, 0.9);
    const P = this.world(u, v, _a);
    if (P.distanceToSquared(this.g.player.pos) > 35 * 35) return;
    this.zapArc(u, v, u + rnd(-0.25, 0.25), v + rnd(-0.3, 0.3));
    this.g.fx.sparkBurst(P, this.normal(u, _n), Math.round(3 + dmg * 5), 0x9fd8ff, 3.5);
    if (Math.random() < 0.5) audio.play('shield_zap', { pos: P.clone(), volume: 0.4 });
  }

  private writeArcs(dt: number) {
    const attr = this.arcGeo.attributes.position as THREE.BufferAttribute, arr = attr.array as Float32Array;
    let k = 0;
    for (const a of this.arcs) {
      const on = a.life > 0; a.life -= dt;
      if (on) {
        const dx = a.u1 - a.u0, dy = a.v1 - a.v0;
        for (let i = 0; i < PTS; i++) {
          const f = i / (PTS - 1), j = Math.sin(f * Math.PI);
          this.surface(a.u0 + dx * f + rnd(-1, 1) * 0.03 * j, a.v0 + dy * f + rnd(-1, 1) * 0.04 * j, this.pts[i], 0.02 + rnd(0, 0.05) * j);
        }
      }
      for (let i = 0; i < PTS - 1; i++, k += 6) {
        if (on) { const p = this.pts[i], q = this.pts[i + 1]; arr[k] = p.x; arr[k + 1] = p.y; arr[k + 2] = p.z; arr[k + 3] = q.x; arr[k + 4] = q.y; arr[k + 5] = q.z; }
        else arr.fill(0, k, k + 6);
      }
    }
    attr.needsUpdate = true;
  }
}
