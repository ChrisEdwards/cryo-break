// The main emptying itself into the trench. Three curved sheets of brine run out along the pipe from the break, the
// front of the fall reaching the floor in a quarter of a second, and it is freezing as it comes: ice is thrown down with
// it, bounces, and stays. The spill runs out over the trench floor as a dark film, whitens into frost behind its front,
// and is done: nothing on the floor moves again. All of it is drawn from one clock, `age`; the floor's stops at `SET`.
import * as THREE from 'three';
import { TRENCH_FLOOR, GALLERY_FLOOR, type TRENCH } from './gallery-layout';
import { hash, pick } from '../kit/paint';
import type { V3 } from '../kit/shape';

type Bounds = typeof TRENCH;
/** Seconds for the front to reach the floor, for the main to run dry, and for the last of it to land. */
const DROP = 0.24, RUN = 1.35, TAIL = 2.3;
/** Seconds for the whole spill to spread, freeze and stand still for good. */
export const SET = 9;

const NOISE = /* glsl */`
  float h21(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
  float vn(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h21(i), h21(i + vec2(1, 0)), f.x), mix(h21(i + vec2(0, 1)), h21(i + 1.0), f.x), f.y); }
`;
const SHEET_V = /* glsl */`
  attribute float layer; varying vec2 vAt; varying float vLayer; varying vec3 vView; varying float vTurn;
  uniform float age;
  #include <fog_pars_vertex>
  void main() {
    vAt = uv; vLayer = layer;
    vec3 p = position;
    p.z += sin(p.x * 3.1 + age * 7.0 + layer * 2.0) * 0.07 * uv.y;
    vec4 mvPosition = modelViewMatrix * vec4(p, 1.0);
    vView = mvPosition.xyz; vTurn = abs(normalize(normalMatrix * normal).z);
    gl_Position = projectionMatrix * mvPosition;
    #include <fog_vertex>
  }`;
// uv.x is metres along the pipe from the break, uv.y 0 at the pipe and 1 on the floor.
const SHEET_F = /* glsl */`
  varying vec2 vAt; varying float vLayer; varying vec3 vView; varying float vTurn;
  uniform float age;
  #include <fog_pars_fragment>
  ${NOISE}
  void main() {
    float out_ = abs(vAt.x), born = out_ * 0.034 + vn(vec2(vAt.x * 2.3, vLayer)) * 0.05, t = age - born;
    // Its front falls at speed; its end does too, once the pipe has emptied there.
    float front = t / ${DROP.toFixed(2)}, dry = (t - ${RUN.toFixed(2)} + out_ * 0.05 - vn(vec2(vAt.x * 1.6, 7.0 + vLayer)) * 0.35) / 0.55;
    float ragged = (vn(vec2(vAt.x * 9.0, vLayer * 5.0)) - 0.5) * 0.22;
    float here = smoothstep(0.0, 0.07, front + ragged - vAt.y) * smoothstep(-0.05, 0.12, vAt.y - dry + ragged);
    if (here <= 0.003) discard;
    // A curtain that is freezing: broad ribbons, threads inside them, and white where it has already turned.
    float speed = age * (2.9 + vLayer * 0.4), stretch = vAt.y * vAt.y * 0.7 + vAt.y, x = vAt.x + (vn(vec2(vAt.x * 1.1, stretch * 0.9 - speed * 0.4)) - 0.5) * 0.18;
    float rope = vn(vec2(x * 2.7 + vLayer * 11.0, stretch * 0.7 - speed)) * 0.65 + vn(vec2(x * 6.1 + vLayer * 5.0, stretch * 1.1 - speed * 1.2)) * 0.35;
    float thread = vn(vec2(x * 17.0 + vLayer * 3.0, stretch * 1.7 - speed * 1.5)), bead = vn(vec2(x * 38.0, stretch * 13.0 - speed * 7.0));
    float water = smoothstep(0.3, 0.72, rope * 0.72 + thread * 0.3);
    // It breaks up into spray and ice as it falls, and the bright edge of the front leads it down.
    float broken = mix(water, water * smoothstep(0.15, 0.75, bead * 0.8 + rope * 0.4), smoothstep(0.45, 1.0, vAt.y));
    float lead = exp(-max(0.0, front - vAt.y) * 7.0) * step(front, 1.35);
    float a = here * (broken * 0.72 + 0.2 + lead * 0.35) * (0.5 + 0.5 * vTurn) * (1.0 - 0.14 * vLayer) * smoothstep(8.9, 7.6, out_);
    a *= smoothstep(0.35, 1.3, length(vView)); // never a wall in your face
    vec3 deep = vec3(0.17, 0.42, 0.44), white = vec3(0.80, 0.94, 0.96);
    vec3 c = mix(deep, white, clamp(smoothstep(0.3, 0.9, broken * 0.7 + thread * 0.42) + lead * 0.5, 0.0, 1.0)) * mix(1.1, 0.7, vAt.y);
    c += vec3(1.0, 0.62, 0.26) * exp(-out_ * 1.3) * exp(-vAt.y * 2.2) * 0.35; // the lantern over the break
    gl_FragColor = vec4(c, clamp(a, 0.0, 0.94));
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
    #include <fog_fragment>
  }`;
// The floor has a vertex shader of its own. It once shared the falling sheets', and their billow stretched the frost
// to and fro across the trench for ever.
const FLOOR_V = /* glsl */`
  varying vec2 vAt;
  #include <fog_pars_vertex>
  void main() {
    vAt = uv;
    vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
    gl_Position = projectionMatrix * mvPosition;
    #include <fog_vertex>
  }`;
const FLOOR_F = /* glsl */`
  varying vec2 vAt;
  uniform float age;
  #include <fog_pars_fragment>
  ${NOISE}
  void main() {
    vec2 p = vAt; float r = length(p * vec2(0.34, 1.0));
    float n = vn(p * 1.7) * 0.5 + vn(p * 4.1) * 0.3 + vn(p * 11.0) * 0.2;
    // Feathered blades, turned every few centimetres.
    float a0 = floor(vn(p * 2.6) * 6.0) * 0.5236; vec2 q = mat2(cos(a0), -sin(a0), sin(a0), cos(a0)) * p;
    float blade = smoothstep(0.35, 0.9, vn(vec2(q.x * 46.0, q.y * 7.0)) * 0.7 + vn(q * 22.0) * 0.4);
    float grown = smoothstep(0.0, 1.0, (age - 0.22) * 1.9 - r * 1.15 - n * 0.9 + 0.25);
    float edge = smoothstep(2.62, 2.2, abs(p.y) + n * 0.25) * smoothstep(8.6, 7.4, abs(p.x) + n);
    // It arrives wet and dark, then the blades whiten outward from the break. Every term only ever rises.
    float white = smoothstep(0.0, 1.0, (age - 1.1 - r * 0.9 - n * 1.6) * 0.42);
    float a = grown * edge * mix(0.34 + 0.1 * blade, 0.24 + 0.5 * blade, white) * (0.55 + 0.45 * n);
    if (a < 0.01) discard;
    gl_FragColor = vec4(mix(mix(vec3(0.045, 0.085, 0.095), vec3(0.16, 0.27, 0.29), white), vec3(0.50, 0.61, 0.64), blade * (0.18 + 0.82 * white)), a);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
    #include <fog_fragment>
  }`;
const SHARD_V = /* glsl */`
  varying vec3 vN; varying vec3 vView; varying float vTone; attribute float tone;
  #include <fog_pars_vertex>
  void main() {
    vN = normalize(normalMatrix * mat3(instanceMatrix) * normal); vTone = tone;
    vec4 mvPosition = modelViewMatrix * instanceMatrix * vec4(position, 1.0); vView = mvPosition.xyz;
    gl_Position = projectionMatrix * mvPosition;
    #include <fog_vertex>
  }`;
const SHARD_F = /* glsl */`
  varying vec3 vN; varying vec3 vView; varying float vTone;
  #include <fog_pars_fragment>
  void main() {
    vec3 n = normalize(vN), v = normalize(-vView); float rim = pow(1.0 - abs(dot(n, v)), 2.0), glint = pow(max(dot(reflect(-v, n), normalize((viewMatrix * vec4(0.1, 1.0, -0.2, 0.0)).xyz)), 0.0), 26.0);
    vec3 up = (viewMatrix * vec4(0.0, 1.0, 0.0, 0.0)).xyz;
    vec3 c = mix(vec3(0.10, 0.22, 0.24), vec3(0.42, 0.58, 0.60), 0.5 + 0.5 * dot(n, up)) * vTone + rim * vec3(0.22, 0.34, 0.35) + glint * vec3(0.95, 0.98, 0.9);
    gl_FragColor = vec4(c, 1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
    #include <fog_fragment>
  }`;

interface Shard { from: V3; born: number; vx: number; vy: number; vz: number; land: number; rest: number; hop: number; spear: boolean; axis: THREE.Vector3; spin: number; size: THREE.Vector3; x: number; z: number }

export class BrineFall {
  readonly object = new THREE.Group();
  private readonly age = { value: -1 }; private readonly set = { value: -1 };
  private readonly sheets: THREE.Mesh; private readonly frost: THREE.Mesh; private readonly ice: THREE.InstancedMesh; private readonly drip: THREE.Mesh;
  private readonly dripAge = { value: 0 }; private readonly dripForce = { value: 0.4 };
  private shards: Shard[] = [];
  private settled = false;

  constructor(private joint: V3, private trench: Bounds) {
    const [x, y, z] = joint, make = (g: THREE.BufferGeometry, f: string, order: number, uniforms: Record<string, THREE.IUniform> = {}, vertexShader = SHEET_V) => {
      const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ vertexShader, fragmentShader: f, uniforms: { ...THREE.UniformsUtils.clone(THREE.UniformsLib.fog), age: this.age, ...uniforms }, transparent: true, depthWrite: false, side: THREE.DoubleSide, fog: true }));
      m.position.set(x, 0, z); m.renderOrder = order; m.visible = false; m.frustumCulled = false; this.object.add(m); return m;
    };
    this.object.name = 'Brine fall';
    this.sheets = make(this.sheetGeometry(y), SHEET_F, 6); this.frost = make(this.floorGeometry(), FLOOR_F, 2, { age: this.set }, FLOOR_V);
    this.drip = make(dripGeometry(), DRIP_F, 5, { force: this.dripForce }); (this.drip.material as THREE.ShaderMaterial).uniforms.age = this.dripAge;
    this.drip.position.y = y - 0.42; this.drip.visible = true;

    const shard = new THREE.OctahedronGeometry(1, 0), P = shard.getAttribute('position');
    for (let i = 0; i < P.count; i++) P.setXYZ(i, P.getX(i) * (P.getY(i) > 0 ? 0.55 : 0.8) + P.getY(i) * 0.2, P.getY(i), P.getZ(i) * 0.6);
    shard.computeVertexNormals();
    const n = 420; this.plan(n, y);
    shard.setAttribute('tone', new THREE.InstancedBufferAttribute(Float32Array.from({ length: n }, (_, i) => pick(0.75, 1.35, i, 88)), 1));
    this.ice = new THREE.InstancedMesh(shard, new THREE.ShaderMaterial({ vertexShader: SHARD_V, fragmentShader: SHARD_F, uniforms: THREE.UniformsUtils.clone(THREE.UniformsLib.fog), fog: true }), n);
    this.ice.position.set(x, 0, z); this.ice.visible = false; this.ice.frustumCulled = false; this.object.add(this.ice);
  }

  /** The trench's own floor, ramps and all, `dx` from the joint. */
  private floor(dx: number) {
    const x = this.joint[0] + dx, { x0, westToe, eastToe, x1 } = this.trench, t = x < westToe ? (westToe - x) / (westToe - x0) : x > eastToe ? (x - eastToe) / (x1 - eastToe) : 0;
    return TRENCH_FLOOR + (GALLERY_FLOOR - TRENCH_FLOOR) * Math.min(1, Math.max(0, t));
  }
  private sheetGeometry(y: number) {
    const pos: number[] = [], uv: number[] = [], layer: number[] = [], index: number[] = [], nx = 44, ny = 10, half = 8.6;
    // Two sheets thrown out to either side and one straight down between them.
    [0, 1, 2].forEach((k) => {
      const reach = [0.1, 0.95, -0.95][k]!, base = pos.length / 3;
      for (let i = 0; i <= nx; i++) for (let j = 0; j <= ny; j++) {
        const dx = -half + 2 * half * i / nx, t = j / ny, top = y + (Math.abs(dx) < 0.45 ? 0 : 0.32), low = this.floor(dx) + 0.01, wob = 0.16 * Math.sin(dx * 1.3 + k * 2);
        pos.push(dx, top + (low - top) * t, (reach + wob) * (t * 1.35 - t * t * 0.35)); uv.push(dx, t); layer.push(k);
      }
      for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) { const a = base + i * (ny + 1) + j, b = a + ny + 1; index.push(a, b, a + 1, b, b + 1, a + 1); }
    });
    const g = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)).setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)).setAttribute('layer', new THREE.Float32BufferAttribute(layer, 1));
    g.setIndex(index); g.computeVertexNormals(); return g;
  }
  private floorGeometry() {
    const { x0, westToe, eastToe, x1, z0, z1 } = this.trench, xs = [x0, westToe, eastToe, x1].map((x) => x - this.joint[0]), w = (z1 - z0) / 2 - 0.03, pos: number[] = [], uv: number[] = [], index: number[] = [];
    xs.forEach((dx) => { for (const z of [-w, w]) { pos.push(dx, this.floor(dx) + 0.013, z); uv.push(dx, z); } });
    for (let i = 0; i < 3; i++) index.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2);
    const g = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)).setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)).setAttribute('layer', new THREE.Float32BufferAttribute(new Float32Array(pos.length / 3), 1));
    g.setIndex(index); g.computeVertexNormals(); return g;
  }
  /** Every piece's whole flight, worked out once: thrown, landed, one bounce, still. */
  private plan(n: number, y: number) {
    for (let i = 0; i < n; i++) {
      const near = i < n * 0.3, dx = near ? pick(-0.5, 0.5, i, 1) : pick(-8.2, 8.2, i, 1), vx = near ? pick(-3.4, 3.4, i, 2) : pick(-0.4, 0.4, i, 2), vz = pick(-2.9, 2.9, i, 3), vy = -pick(5, 9, i, 4), born = Math.abs(dx) * 0.034 + pick(0, near ? 0.25 : 1.15, i, 5);
      const spear = !near && i % 5 < 2, from: V3 = [dx, y + pick(-0.2, 0.3, i, 6), pick(-0.15, 0.15, i, 7)], big = hash(i, 8) ** 3, s = 0.018 + 0.085 * big, floor = this.floor(dx + vx * 0.25) + s * 0.4;
      const land = (vy + Math.sqrt(vy * vy + 2 * 9.8 * (from[1] - floor))) / 9.8, hop = pick(0.12, 0.34, i, 9);
      const lim = (this.trench.z1 - this.trench.z0) / 2 - 0.12, X = dx + vx * (land + hop * 0.5), Z = Math.max(-lim, Math.min(lim, from[2] + vz * (land + hop * 0.5)));
      this.shards.push({ from, born, vx, vy, vz, land, hop, rest: this.floor(X) + s * 0.34, x: X, z: Z, axis: new THREE.Vector3(hash(i, 10) - 0.5, hash(i, 11) - 0.5, hash(i, 12) - 0.5).normalize(), spin: pick(6, 22, i, 13), spear, size: spear ? new THREE.Vector3(0.014 + s * 0.42, pick(0.16, 0.46, i, 15), 0.014 + s * 0.42) : new THREE.Vector3(s * pick(0.7, 1.2, i, 14), s * pick(0.8, 2.2, i, 15), s) });
    }
  }
  /** A breath through the gap while it still holds. `force` 0..1. */
  weep(dt: number, force: number) { this.dripAge.value += dt; this.dripForce.value += (force - this.dripForce.value) * Math.min(1, dt * 9); }
  burst() {
    if (this.age.value >= 0) return;
    this.age.value = this.set.value = 0; this.sheets.visible = this.frost.visible = this.ice.visible = true; this.drip.visible = false; this.pose();
  }
  update(dt: number) {
    if (this.age.value < 0) return;
    this.age.value += dt; this.set.value = Math.min(SET, this.age.value);
    this.sheets.visible = this.age.value < TAIL + 0.4;
    if (!this.settled) this.pose();
  }
  private pose() {
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), at = new THREE.Vector3(), none = new THREE.Vector3(), flat = new THREE.Vector3(), age = this.age.value; let moving = false;
    this.shards.forEach((s, i) => {
      const t = age - s.born;
      if (t <= 0) { moving = true; this.ice.setMatrixAt(i, m.compose(at.set(0, -50, 0), q.identity(), none)); return; }
      const end = s.land + s.hop, k = Math.min(t, end), floor = this.floor(s.from[0] + s.vx * k);
      if (t < end) moving = true;
      const f = k / end;
      at.set(s.from[0] + (s.x - s.from[0]) * f, 0, s.from[2] + (s.z - s.from[2]) * f);
      if (t < s.land) at.y = s.from[1] + s.vy * t - 4.9 * t * t;
      else { const h = Math.min(1, (t - s.land) / s.hop); at.y = floor + (s.rest - floor) * h + 4 * h * (1 - h) * 0.16 * s.hop * 3; }
      at.y = Math.max(at.y, floor);
      this.ice.setMatrixAt(i, m.compose(at, s.spear ? q.setFromAxisAngle(flat.set(s.axis.x, 0, s.axis.z).normalize(), t < s.land ? 0.12 : 0.12 + 1.42 * Math.min(1, (t - s.land) / s.hop) ** 2) : q.setFromAxisAngle(s.axis, s.spin * Math.min(t, end) * (t > s.land ? 0.92 : 1)), s.size));
    });
    this.ice.instanceMatrix.needsUpdate = true;
    if (!moving) this.settled = true;
  }
}

/** Three narrow blades under the gap for the vapour that always leaks. */
function dripGeometry() {
  const pos: number[] = [], uv: number[] = [], layer: number[] = [];
  for (let k = 0; k < 3; k++) {
    const a = k / 3 * Math.PI, w = 0.42, c = [[-w * 0.55, 0], [w * 0.55, 0], [w, 1], [-w * 0.55, 0], [w, 1], [-w, 1]] as const;
    for (const [x, t] of c) { pos.push(Math.cos(a) * x, -t * 1.5, Math.sin(a) * x); uv.push(x / w, t); layer.push(k); }
  }
  const g = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)).setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)).setAttribute('layer', new THREE.Float32BufferAttribute(layer, 1));
  g.computeVertexNormals(); return g;
}
const DRIP_F = /* glsl */`
  varying vec2 vAt; varying float vLayer; varying vec3 vView; varying float vTurn;
  uniform float age, force;
  #include <fog_pars_fragment>
  ${NOISE}
  void main() {
    float t = vAt.y, side = vAt.x / mix(0.6, 1.0, t);
    float n = vn(vec2(vAt.x * 2.6 + vLayer * 7.0, t * 2.6 - age * 1.5)) * 0.6 + vn(vec2(vAt.x * 6.0 + vLayer, t * 6.0 - age * 2.6)) * 0.4;
    float a = smoothstep(1.0, 0.15, abs(side)) * smoothstep(0.0, 0.08, t) * smoothstep(0.45 + 0.55 * force, 0.05, t) * smoothstep(0.32, 0.85, n + 0.12) * (0.16 + 0.42 * force) * smoothstep(0.12, 0.6, vTurn);
    if (a < 0.004) discard;
    gl_FragColor = vec4(mix(vec3(0.62, 0.74, 0.76), vec3(0.95, 0.72, 0.45), 0.35 * (1.0 - t)), a);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
    #include <fog_fragment>
  }`;
