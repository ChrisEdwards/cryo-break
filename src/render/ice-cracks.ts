// Cracks racing out through a sheet of ice from under a load: long branching runs with short arcs between them, laid flat
// on the ice and drawn as the front reaches them, brightest where it has just been. A second copy hangs under the sheet for
// anyone below. What the front passes each frame comes back from `advance`, so the level can throw powder and noise there.
import * as THREE from 'three';
import { BENDS, SINKS } from './ice-break';
import type { Loop } from './ice-sheet';
import { WATER_ORDER } from './scene-snapshot';

export interface CrackDef {
  /** Top of the ice, and how far down its underside is. */
  y: number; under: number;
  /** Where there is ice to crack. */
  ice(x: number, z: number): boolean;
  /** The part that will fall: its cracks go with it. */
  panel(x: number, z: number): boolean;
  /** Metres a second. */
  speed: number;
}
/** One crack: its line, the metre at which the front gets to each point, and its half width there. */
interface Run { line: Loop; at: number[]; wide: number[] }
export interface CrackTip { x: number; z: number; wide: number }

const HAZE = 5; // the bruised ice either side, in crack widths

export class CrackWeb {
  readonly object = new THREE.Group();
  private mesh: THREE.Mesh<THREE.BufferGeometry, THREE.MeshBasicMaterial>;
  private below: THREE.Mesh;
  private runs: Run[] = [];
  private front = { value: 0 }; private gone = { value: 0 };
  private load = { value: new THREE.Vector3() };
  private end = 0;

  constructor(private def: CrackDef) {
    const material = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, depthWrite: false, side: THREE.DoubleSide });
    material.name = 'ice-cracks';
    material.onBeforeCompile = (shader) => {
      Object.assign(shader.uniforms, { uFront: this.front, uGone: this.gone, uLoad: this.load });
      shader.vertexShader = shader.vertexShader
        .replace('#include <common>', `#include <common>
          attribute vec4 aCrack; uniform vec3 uLoad; varying vec4 vCrack; varying vec2 vOn;`) // metre reached, side -1..1, half width, on the falling part
        .replace('#include <begin_vertex>', `#include <begin_vertex>
          vCrack = aCrack; vOn = position.xz;
          if (aCrack.w > .5) transformed.y -= uLoad.z * pow(max(0., 1. - distance(position.xz, uLoad.xy) / ${BENDS.toFixed(1)}), 1.25) * ${SINKS.toFixed(2)};`);
      shader.fragmentShader = shader.fragmentShader
        .replace('#include <common>', `#include <common>
          varying vec4 vCrack; varying vec2 vOn; uniform float uFront, uGone;
          float crackGrit(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
            vec4 h = fract(sin(vec4(dot(i, vec2(127.1, 311.7)), dot(i + vec2(1, 0), vec2(127.1, 311.7)), dot(i + vec2(0, 1), vec2(127.1, 311.7)), dot(i + 1., vec2(127.1, 311.7)))) * 43758.5453);
            return mix(mix(h.x, h.y, f.x), mix(h.z, h.w, f.x), f.y); }`)
        .replace('#include <color_fragment>', `#include <color_fragment>
          float past = uFront - vCrack.x;
          if (past < 0. || (uGone > .5 && vCrack.w > .5)) discard;
          float fresh = exp(-past * .3), side = abs(vCrack.y) * ${HAZE.toFixed(1)} / (1. + 1.3 * fresh), grit = crackGrit(vOn * 23.) * .6 + crackGrit(vOn * 61.) * .4;
          // never thinner than a pixel: a far crack fades instead of breaking up
          float px = fwidth(vCrack.y) * ${HAZE.toFixed(1)}, core = (1. - smoothstep(.55, 1.15 + px, side + (grit - .5) * 1.1)) * min(1., 1.3 / max(px, 1.));
          float haze = pow(max(0., 1. - abs(vCrack.y)), 1.7) * (.06 + .7 * grit * grit);
          float grown = smoothstep(0., .5, past);
          diffuseColor.rgb = mix(vec3(.46, .72, .64), vec3(.86, .97, .93), core) * (.8 + .75 * fresh * core);
          // then it settles to a flaw in the ice
          diffuseColor.a = clamp(core * mix(.42, 1., fresh) + haze * grown * .8, 0., 1.);`);
    };
    this.mesh = new THREE.Mesh(new THREE.BufferGeometry(), material);
    this.below = new THREE.Mesh(this.mesh.geometry, material);
    this.mesh.position.y = def.y + 0.012; this.below.position.y = def.y - def.under;
    for (const m of [this.mesh, this.below]) {
      m.renderOrder = WATER_ORDER + 3; m.frustumCulled = false; m.castShadow = m.receiveShadow = false;
      m.userData.noShadow = m.userData.shadowSet = m.userData.treatAsOpaque = true; m.name = 'Ice cracks';
      this.object.add(m);
    }
    this.lay();
  }

  /** Start a web at `from`. A second one joins in from wherever the front is now. */
  spread([x, z]: [number, number], reach: number, branches: number, random: () => number) {
    const { ice } = this.def, start = this.front.value, mains: Run[] = [], turn = random() * 6.28;
    const walk = (x: number, z: number, heading: number, long: number, wide: number, from: number, age: number): Run => {
      const run: Run = { line: [[x, z]], at: [from], wide: [wide] };
      this.runs.push(run);
      for (let s = 0, dir = heading; s < long;) {
        const step = 0.2 + 0.34 * random();
        dir += (random() - 0.5) * 1.15 + (heading - dir) * 0.4;
        x += Math.cos(dir) * step; z += Math.sin(dir) * step; s += step;
        if (!ice(x, z)) break;
        const w = wide * Math.max(0, 1 - s / long) ** 0.6 + 0.005;
        run.line.push([x, z]); run.at.push(from + s); run.wide.push(w);
        if (age < 3 && s > 0.5 && random() < 0.27) {
          const fork = dir + (random() < 0.5 ? -1 : 1) * (0.42 + 0.6 * random());
          walk(x, z, fork, (long - s) * (0.32 + 0.4 * random()), w * 0.72, from + s, age + 1);
        }
      }
      return run;
    };
    for (let i = 0; i < branches; i++) {
      mains.push(walk(x, z, turn + (i + (random() - 0.5) * 0.7) / branches * Math.PI * 2, reach * (0.5 + 0.62 * random()), 0.028, start, 0));
    }
    // A plate bent by a load breaks across as well as outward: arcs between neighbouring runs, fewer the further out.
    for (const [r, chance] of [[0.8, 0.85], [1.7, 0.75], [2.8, 0.6], [4.2, 0.4]] as const) mains.forEach((a, i) => {
      const b = mains[(i + 1) % branches]!, k = (run: Run) => run.at.findIndex((at) => at - start >= r), ka = k(a), kb = k(b);
      if (ka < 0 || kb < 0 || random() > chance) return;
      const [ax, az] = a.line[ka]!, [bx, bz] = b.line[kb]!, line: Loop = [[ax, az]], n = Math.max(2, Math.round(Math.hypot(ax - bx, az - bz) / 0.5));
      for (let j = 1; j < n; j++) line.push([ax + (bx - ax) * j / n + (random() - 0.5) * 0.22, az + (bz - az) * j / n + (random() - 0.5) * 0.22]);
      line.push([bx, bz]);
      if (line.every(([u, v]) => ice(u, v))) this.runs.push({ line, at: line.map((_, j) => start + r + 0.5 + j * 0.35), wide: line.map(() => 0.013) });
    });
    this.lay();
  }

  get running() { return this.front.value < this.end; }
  /** Run on for `dt` seconds. Returns the points the front has just gone through. */
  advance(dt: number): CrackTip[] {
    if (!this.running) return [];
    const from = this.front.value, to = this.front.value = from + this.def.speed * dt, passed: CrackTip[] = [];
    for (const { line, at, wide } of this.runs) at.forEach((s, i) => { if (s > from && s <= to) passed.push({ x: line[i]![0], z: line[i]![1], wide: wide[i]! }); });
    return passed;
  }
  /** The panel sinks under the weight at `at` (`IceBreak.strain`), and its cracks lie on it. */
  sag(at: { x: number; z: number }, k: number) { this.load.value.set(at.x, at.z, k); }
  /** The panel has gone, and its cracks with it. */
  open() { this.gone.value = 1; }

  private lay() {
    const at: number[] = [], crack: number[] = [], index: number[] = [], { panel } = this.def;
    this.end = 0;
    for (const { line, at: reached, wide } of this.runs) {
      line.forEach(([x, z], i) => {
        const [px, pz] = line[Math.max(0, i - 1)]!, [nx, nz] = line[Math.min(line.length - 1, i + 1)]!, l = Math.hypot(nx - px, nz - pz) || 1;
        const w = wide[i]! * HAZE, on = panel(x, z) ? 1 : 0, n = at.length / 3;
        for (const s of [-1, 1]) { at.push(x - (nz - pz) / l * w * s, 0, z + (nx - px) / l * w * s); crack.push(reached[i]!, s, wide[i]!, on); }
        if (i) index.push(n - 2, n - 1, n, n - 1, n + 1, n);
        this.end = Math.max(this.end, reached[i]! + 0.01);
      });
    }
    if (!at.length) { at.push(0, 0, 0, 0, 0, 0, 0, 0, 0); crack.push(...Array(3).fill([1e9, 0, 0, 0]).flat()); index.push(0, 1, 2); }
    const geometry = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(at, 3)).setAttribute('aCrack', new THREE.Float32BufferAttribute(crack, 4));
    geometry.setIndex(index);
    this.mesh.geometry.dispose();
    this.mesh.geometry = this.below.geometry = geometry;
  }
}
