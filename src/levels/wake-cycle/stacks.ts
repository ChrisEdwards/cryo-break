// The stacks: BAY 1 and BAY 3 through the pod bay's glazing (podbay.ts builds the terraces they stand on). Here, live:
//   - the pods themselves, and the decks of bay 2's under the grating (pod-bank.ts);
//   - each pod's canopy glow and status bead driven by the count (game.sleepers, src/game/sleepers.ts), pod by pod: west
//     is bay 1, east bay 3, so when the station is hit the stacks themselves go out in a ragged wave (todo 6.b);
//   - a slow cryo heartbeat in every bead, each on its own phase, so the banks shimmer instead of blinking in unison;
//   - a gantry crane over each bank, working its runway on a long slow cycle with its amber beacon turning;
//   - ground fog: LN2 boil-off pooling on the daises, in the trench and through the stacks' well.
import * as THREE from 'three';
import type { Game } from '../../game/game';
import { sphere } from '../../render/models';
import { Pod, podIndex } from '../../game/sleepers';
import { CANOPY_MAINS } from '../../render/materials/canopy';
import { Part } from '../kit/paint';
import { box, rod, tube, turn } from '../kit/shape';
import { BAY_RING } from './podbay-light';
import { POD } from './cryopod';
import { PodBank, type BankSlot } from './pod-bank';
import { STACKS, stackSlots, deckSlots, DAIS } from './podbay';

const LOST_RED = new THREE.Color(0.7, 0.06, 0.04), DARK = new THREE.Color(0.05, 0.06, 0.07);
const BEAD = new THREE.Color(0.3, 1.0, 0.65);
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _s = new THREE.Vector3(1, 1, 1), _p = new THREE.Vector3(), _c = new THREE.Color();
const UP = new THREE.Vector3(0, 1, 0);

interface Crane { root: THREE.Group; trolley: THREE.Group; beacon: THREE.MeshStandardMaterial; side: 1 | -1; phase: number }

/** The bridge of a gantry crane: twin pearl box girders with stiffeners, a walkway with a gold rail along one, wheeled trucks. */
function craneBridge(span: number): Part {
  const p = new Part(), L = span / 2;
  for (const k of [-0.55, 0.55]) {
    p.add('pearl', box(span, 0.6, 0.26, 0.02).translate(0, -0.35, k), {}).add('pearlCool', box(span, 0.05, 0.36, 0.01).translate(0, -0.03, k), {}).add('pearlCool', box(span, 0.05, 0.36, 0.01).translate(0, -0.67, k), {});
    p.add('stainless', box(span - 0.4, 0.035, 0.05, 0.004).translate(0, 0.012, k), { slide: true });
    for (let x = -L + 0.9; x < L - 0.4; x += 1.15) for (const f of [-1, 1]) p.add('pearlCool', box(0.03, 0.56, 0.05, 0.004).translate(x, -0.35, k + f * 0.145), {});
  }
  for (const e of [-1, 1]) {
    p.add('plum', box(0.42, 0.42, 2.3, 0.05).translate(e * L, 0.02, 0), {});
    for (const z of [-0.8, 0.8]) p.add('steelDark', turn([[0, -0.1], [0.19, -0.1], [0.2, -0.07], [0.17, -0.06], [0.17, 0.06], [0.2, 0.07], [0.19, 0.1], [0, 0.1]], 20).rotateX(Math.PI / 2).translate(e * L, -0.22, z), {});
  }
  p.add('aluminiumDark', box(span - 0.6, 0.03, 0.5, 0.004).translate(0, -0.04, 0.98), { slide: true }).add('yellow', box(span - 0.6, 0.08, 0.015, 0.003).translate(0, 0.02, 1.23), {});
  for (const h of [0.48, 0.95]) p.add('goldDull', rod(0.02, span - 0.6, 10).rotateZ(Math.PI / 2).translate(L - 0.3, h, 1.21), {});
  for (let x = -L + 0.3; x <= L - 0.29; x += (span - 0.6) / 6) p.add('goldDull', rod(0.018, 0.98, 10).translate(x, -0.03, 1.21), {});
  // The cable that follows the hoist, looped along the far side.
  for (let x = -L + 0.5; x < L - 1; x += 0.8) p.add('rubber', tube(Array.from({ length: 7 }, (_, i): [number, number, number] => [x + i * 0.133, -0.72 - 0.5 * Math.sin(i / 6 * Math.PI), -0.74]), 0.018, 6, { swap: true }), {});
  return p;
}
/** What runs along it: a hoist, four ropes, and the frame that lifts a pod by its crown. */
function craneTrolley(): Part {
  const p = new Part();
  p.add('pearl', box(1.5, 0.1, 1.45, 0.03).translate(0, -0.05, 0), {}).add('plum', box(0.5, 0.42, 0.7, 0.05).translate(-0.48, -0.32, 0), {});
  p.add('stainless', turn([[0, -0.6], [0.29, -0.6], [0.3, -0.56], [0.2, -0.54], [0.2, 0.54], [0.3, 0.56], [0.29, 0.6], [0, 0.6]], 24).rotateX(Math.PI / 2).translate(0.2, -0.78, 0), {});
  for (let i = -9; i <= 9; i++) p.add('steelDark', turn([[0.2, -0.018], [0.222, 0], [0.2, 0.018]], 18).rotateX(Math.PI / 2).translate(0.2, -0.78, i * 0.048), {});
  for (const x of [-0.6, 0.6]) for (const z of [-0.5, 0.5]) p.add('stainless', tube([[0.2, -0.95, z * 0.6], [x, -3.38, z]], 0.014, 6, { swap: true }), {});
  p.add('pearl', box(1.5, 0.14, 1.2, 0.04).translate(0, -3.45, 0), {}).add('yellow', box(1.52, 0.05, 1.22, 0.01).translate(0, -3.45, 0), {}).add('plum', box(0.5, 0.2, 0.5, 0.04).translate(0, -3.32, 0), {});
  for (const x of [-0.72, 0.72]) p.add('pearlCool', box(0.08, 0.5, 1.1, 0.02).translate(x, -3.76, 0), {}).add('rubberGrey', box(0.1, 0.09, 0.9, 0.02).translate(x * 0.95, -3.98, 0), {});
  p.lens(turn([[0, 0], [0.05, 0]], 14).rotateX(Math.PI).translate(-0.6, -3.53, 0.45), 0xe2e9ff, 1.6);
  return p;
}

export class Stacks {
  private bank: PodBank;
  private beads!: THREE.InstancedMesh;
  /** the sleeper each bead belongs to (index into the count) */
  private pods: Int32Array;
  private phase: Float32Array;
  private cranes: Crane[] = [];
  private fogMat!: THREE.ShaderMaterial;
  private t = 0;

  constructor(private g: Game) {
    const mats = g.mats as Record<string, THREE.Material>;
    // --- which sleeper each one is: west bay 1, east bay 3, in rank-and-column order; below, bay 2's, after those with numbers
    let w = 0, e = 0;
    const slots: BankSlot[] = stackSlots().map((s) => ({ ...s, yaw: s.side * Math.PI / 2, sleeper: s.side < 0 ? podIndex(1, ++w) : podIndex(3, ++e) })); // every canopy looks up and in, toward the nave
    deckSlots().forEach((s, i) => slots.push({ ...s, yaw: s.side * Math.PI / 2, sleeper: podIndex(2, 17 + i), lamp: 2.6 })); // (seen only through the bars of the grating)
    slots.forEach((s, i) => { s.child = i % 7 === 3; });
    const n = slots.length, matrices = slots.map((s) => _m.compose(_p.set(s.x, s.y, s.z), _q.setFromAxisAngle(UP, s.yaw), _s).clone());
    this.bank = new PodBank(g, slots);
    // --- the status beads on each crown
    const bq = new THREE.Vector3(0.42, POD.top - 0.12 - POD.pivotQ.y, -POD.D - 0.04 - POD.pivotQ.z).applyAxisAngle(new THREE.Vector3(1, 0, 0), POD.REST).add(new THREE.Vector3(0, POD.PH, 0));
    const bg = sphere(0.028, 6, 4); bg.translate(bq.x, bq.y, bq.z);
    this.beads = new THREE.InstancedMesh(bg, new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false }), n);
    matrices.forEach((m, i) => { this.beads.setMatrixAt(i, m); this.beads.setColorAt(i, BEAD); });
    g.scene.add(this.beads);
    g.tagZone(this.beads, _p.set(0, 1, -10));
    this.pods = Int32Array.from(slots, (s) => s.sleeper); this.phase = Float32Array.from(slots, (_, i) => (Math.sin(i * 12.9898) * 43758.5453) % 1);
    this.buildCranes(mats);
    this.buildFog();
  }

  update(dt: number, real: number) {
    const g = this.g, sl = g.sleepers;
    this.t += real;
    CANOPY_MAINS.value = 0.25 + 0.75 * g.mains;
    this.bank.update();
    // beads: a slow cryo heartbeat each, on its own phase; dark for a lost pod
    const n = this.pods.length;
    for (let i = 0; i < n; i++) {
      const st = sl.state[this.pods[i]!]!;
      if (st === Pod.Lost) { const age = sl.t - sl.changed[this.pods[i]!]!; _c.copy(age < 2 ? LOST_RED : DARK).multiplyScalar(age < 2 ? (Math.floor(age * 6) % 2 ? 2 : 0.4) : 1); }
      else { const ph = (this.t / 3.4 + this.phase[i]!) % 1; const k = 0.35 + 2.2 * Math.exp(-(((ph - 0.1) / 0.035) ** 2)) + 1.4 * Math.exp(-(((ph - 0.2) / 0.03) ** 2)); _c.copy(BEAD).multiplyScalar(k * g.mains); }
      this.beads.setColorAt(i, _c);
    }
    this.beads.instanceColor!.needsUpdate = true;
    this.cranesTick(real);
    const u = this.fogMat.uniforms, f = g.scene.fog as THREE.FogExp2 | null;
    u.uTime!.value = this.t; u.uMains!.value = g.mains;
    if (f) { u.fogColor!.value.copy(f.color); u.fogDensity!.value = f.density ?? 0; }
  }

  // ------------------------------------------------------------------ the gantry cranes
  private buildCranes(mats: Record<string, THREE.Material>) {
    const S = STACKS, span = S.back - 0.6 - (S.glass + 0.4), y = S.ceil - 1.1, paint = mats[BAY_RING]!;
    const bridge = craneBridge(span).bake(), hoist = craneTrolley().bake(), lamp = turn([[0, 0.17], [0.05, 0.16], [0.075, 0.12], [0.08, 0]], 18);
    for (const side of [-1, 1] as const) {
      const root = new THREE.Group(), trolley = new THREE.Group();
      root.position.set(side * ((S.glass + 0.4 + S.back - 0.6) / 2), y, -12);
      // its own beacon material (the shared emissive would flash every amber light in the level)
      const beacon = new THREE.MeshStandardMaterial({ color: 0x2a1604, emissive: 0xffa030, emissiveIntensity: 0, roughness: 0.4 });
      const light = new THREE.Mesh(lamp, beacon); light.position.set(0.55, -0.02, 0.45);
      trolley.add(new THREE.Mesh(hoist, paint), light); root.add(new THREE.Mesh(bridge, paint), trolley);
      this.g.scene.add(root);
      this.cranes.push({ root, trolley, beacon, side, phase: side > 0 ? 1.9 : 0 });
    }
  }
  private cranesTick(dt: number) {
    const S = STACKS, span = S.back - 0.6 - (S.glass + 0.4);
    for (const c of this.cranes) {
      // a long, slow working cycle: travel, pause over a rank, traverse the trolley, travel on
      const u = this.t * 0.012 + c.phase, z = -12 + 9.6 * Math.sin(u * Math.PI * 2) * (0.85 + 0.15 * Math.sin(u * 7.1));
      c.root.position.z = z;
      c.trolley.position.x = (span / 2 - 1.5) * Math.sin(this.t * 0.031 + c.phase * 3) * c.side;
      const blink = (this.t * 1.2 + c.phase) % 1 < 0.22 ? 1 : 0.05;
      c.beacon.emissiveIntensity = 6 * blink * this.g.mains;
    }
    void dt;
  }

  // ------------------------------------------------------------------ cold vapour
  /** ground fog: the LN2 boil-off pooling where it is coldest. Stacked horizontal sheets running two octaves of
   *  scrolling value noise in world space, feathered at every edge and thinned with height, so a few quads read as a
   *  slow, sinking volume (point sprites read as cotton balls at this scale). One shared material, a handful of draws. */
  private buildFog() {
    const mat = new THREE.ShaderMaterial({
      uniforms: { uTime: { value: 0 }, uMains: { value: 1 }, uColor: { value: new THREE.Color(0.6, 0.7, 0.96) }, fogColor: { value: new THREE.Color() }, fogDensity: { value: 0 } },
      vertexShader: /* glsl */ `
        attribute float layer; varying vec3 vW; varying vec2 vUv; varying float vLayer; varying float vDepth;
        void main(){ vUv = uv; vLayer = layer; vec4 w = modelMatrix * vec4(position, 1.); vW = w.xyz;
          vec4 mv = viewMatrix * w; vDepth = -mv.z; gl_Position = projectionMatrix * mv; }`,
      fragmentShader: /* glsl */ `
        uniform float uTime, uMains, fogDensity; uniform vec3 uColor, fogColor;
        varying vec3 vW; varying vec2 vUv; varying float vLayer; varying float vDepth;
        float h(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
        float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f);
          return mix(mix(h(i), h(i+vec2(1,0)), f.x), mix(h(i+vec2(0,1)), h(i+vec2(1,1)), f.x), f.y); }
        float fbm(vec2 p){ float a = .5, s = 0.; for (int k = 0; k < 4; k++){ s += a * n(p); p = p * 2.03 + 17.1; a *= .5; } return s; }
        void main(){
          vec2 p = vW.xz * .62 + vLayer * 7.3;
          float t = uTime * (.035 + vLayer * .012);
          float d = fbm(p + vec2(t, t * .6)) * .65 + fbm(p * 1.9 - vec2(t * 1.4, -t)) * .35;
          d = smoothstep(.34 + vLayer * .05, .7, d); d *= d; // fbm here sits around .45: keep the clear lanes, thicken the banks
          vec2 e = min(vUv, 1. - vUv);
          float edge = smoothstep(0., .22, e.x) * smoothstep(0., .22, e.y);
          float a = d * edge * (.5 - vLayer * .12) * (.35 + .65 * uMains);
          a *= smoothstep(.4, 2.5, vDepth); // never a wall of fog right in the lens
          vec3 c = mix(uColor, fogColor, 1. - exp(-fogDensity * fogDensity * vDepth * vDepth));
          gl_FragColor = vec4(c, a);
        }`,
      transparent: true, depthWrite: false, fog: false,
    });
    this.fogMat = mat;
    // [centre x, z, half w, half d, floor y]: the nave's daises, then each stacks' well
    const S = STACKS;
    const beds: [number, number, number, number, number][] = [
      [0, -1.5, 4.2, 1.6, DAIS], [-6.1, -11, 1.9, 7.5, DAIS], [6.1, -11, 1.9, 7.5, DAIS],
      [-(S.glass + S.back) / 2, -12, (S.back - S.glass) / 2, 11, S.rankY[0]!], [(S.glass + S.back) / 2, -12, (S.back - S.glass) / 2, 11, S.rankY[0]!],
    ];
    for (const [x, z, hw, hd, y] of beds) for (let l = 0; l < 3; l++) {
      const g = new THREE.PlaneGeometry(hw * 2, hd * 2); g.rotateX(-Math.PI / 2);
      g.setAttribute('layer', new THREE.Float32BufferAttribute(new Array(4).fill(l), 1));
      const m = new THREE.Mesh(g, mat); m.position.set(x, y + 0.06 + l * 0.14, z); m.renderOrder = 9; m.frustumCulled = true;
      this.g.scene.add(m);
    }
  }
}
