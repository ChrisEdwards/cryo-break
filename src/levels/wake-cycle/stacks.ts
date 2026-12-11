// The stacks: BAY 1 and BAY 3 through the pod bay's glazing (podbay.ts builds the terraces they stand on). Here, live:
//   - the pods themselves, instanced (a far copy of the cryo-stasis unit: shell, caps, base, rams, a sleeper's shadow
//     behind dense frost): a few draw calls for over a hundred pods;
//   - each pod's canopy glow and status bead driven by the count (game.sleepers, src/game/sleepers.ts), pod by pod: west
//     is bay 1, east bay 3. A sleeper lost to a strike flashes white-hot, cools to red and goes dark, as the boards show
//     it, so when the station is hit the stacks themselves go out in a ragged wave (todo 6.b);
//   - a slow cryo heartbeat in every bead, each on its own phase, so the banks shimmer instead of blinking in unison;
//   - a gantry crane over each bank, working its runway on a long slow cycle with its amber beacon turning;
//   - ground fog: LN2 boil-off pooling on the daises, in the trench and through the stacks' well.
import * as THREE from 'three';
import type { Game } from '../../game/game';
import { Prop } from '../../game/furniture';
import { ensureMaterials } from '../../render/materials';
import { at, cbox, cyl, sphere, rod } from '../../render/models';
import { Pod, podIndex } from '../../game/sleepers';
import { POD, capsule, ramParts, ensurePodMaterials, frostTexture } from './cryopod';
import { STACKS, stackSlots, DAIS } from './podbay';

const ASLEEP = new THREE.Color(0.5, 0.74, 1.0).multiplyScalar(0.62);
const LOST_HOT = new THREE.Color(4, 4, 4.4), LOST_RED = new THREE.Color(0.7, 0.06, 0.04), DARK = new THREE.Color(0.05, 0.06, 0.07);
const BEAD = new THREE.Color(0.3, 1.0, 0.65);
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _s = new THREE.Vector3(1, 1, 1), _p = new THREE.Vector3(), _c = new THREE.Color();
const UP = new THREE.Vector3(0, 1, 0);

/** the far copy's base: rails, the cradle, the rear post (the detail is in the hero pods up close) */
function farBase(p: Prop) {
  for (const k of [-1, 1]) p.add('gunmetal', at(cbox(0.16, 0.14, 2.6, 0.02), k * 0.98, 0.07, 0.45));
  p.add('gunmetal', at(cbox(1.66, 0.18, 1.25, 0.03), 0, 0.23, -0.4));
  p.add('podWhite', at(cbox(1.86, 0.24, 0.22, 0.06), 0, 0.12, -1.12));
  p.add('gunmetal', at(cbox(1.5, 0.2, 0.22, 0.03), 0, 0.2, POD.ramBase.z));
  for (const k of [-1, 1]) p.add('steel', at(cyl(0.11, 0.06, 12), k * 0.96, POD.PH, 0, 0, 0, Math.PI / 2));
}

interface Crane { root: THREE.Group; trolley: THREE.Group; beacon: THREE.MeshStandardMaterial; side: 1 | -1; phase: number }

export class Stacks {
  private meshes: THREE.InstancedMesh[] = [];
  private glass!: THREE.InstancedMesh;
  private beads!: THREE.InstancedMesh;
  /** the pod each instance shows (index into the count) */
  private pods: Int32Array;
  private phase: Float32Array;
  private version = -1;
  private animUntil = -1;
  private cranes: Crane[] = [];
  private fogMat!: THREE.ShaderMaterial;
  private t = 0;

  constructor(private g: Game) {
    ensurePodMaterials(g.mats);
    const mats = g.mats as Record<string, THREE.Material>;
    const slots = stackSlots(), n = slots.length;
    // --- one far pod, merged per material in the pod's floor frame (hinge line at PH, front -z)
    const pod = new Prop();
    farBase(pod);
    const cap = capsule({ far: true, glass: 'frost', occupant: 'none', lot: 1 }); cap.turn(POD.REST, 0, 0, 0, POD.PH, 0);
    pod.parts.push(...cap.parts);
    for (const r of ramParts(POD.REST)) pod.add(r.mat, r.g);
    ensureMaterials(mats, pod.parts.map((p) => p.mat).filter((m) => !m.startsWith('emi_')));
    const obj = pod.object(mats);
    // --- where each one stands: every canopy looks up and in, toward the nave (a yaw of +π/2 faces -x)
    const matrices = slots.map((s) => _m.compose(_p.set(s.x, s.y, s.z), _q.setFromAxisAngle(UP, s.side * Math.PI / 2), _s).clone());
    for (const child of obj.children) {
      const src = child as THREE.Mesh;
      if (src.name === 'podFrost') continue; // the canopy gets its own lit, per-pod material below
      const im = new THREE.InstancedMesh(src.geometry, src.material as THREE.Material, n);
      matrices.forEach((m, i) => im.setMatrixAt(i, m));
      im.castShadow = false; im.receiveShadow = true; im.frustumCulled = false;
      g.scene.add(im); this.meshes.push(im);
    }
    // --- the canopies: dense frost lit from inside, coloured per pod by the count
    const frostSrc = obj.children.find((c) => c.name === 'podFrost') as THREE.Mesh;
    const ft = new THREE.CanvasTexture(frostTexture(5531, 128, 256, 0.86)); ft.colorSpace = THREE.SRGBColorSpace;
    const gm = new THREE.MeshBasicMaterial({ map: ft, transparent: true, depthWrite: false, side: THREE.DoubleSide });
    this.glass = new THREE.InstancedMesh(frostSrc.geometry, gm, n);
    matrices.forEach((m, i) => { this.glass.setMatrixAt(i, m); this.glass.setColorAt(i, ASLEEP); });
    this.glass.frustumCulled = false; g.scene.add(this.glass);
    // --- the status beads on each crown
    const bq = new THREE.Vector3(0.42, POD.top - 0.12 - POD.pivotQ.y, -POD.D - 0.04 - POD.pivotQ.z).applyAxisAngle(new THREE.Vector3(1, 0, 0), POD.REST).add(new THREE.Vector3(0, POD.PH, 0));
    const bg = sphere(0.028, 8, 6); bg.translate(bq.x, bq.y, bq.z);
    this.beads = new THREE.InstancedMesh(bg, new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false }), n);
    matrices.forEach((m, i) => { this.beads.setMatrixAt(i, m); this.beads.setColorAt(i, BEAD); });
    this.beads.frustumCulled = false; g.scene.add(this.beads);
    // --- which sleeper each one is: west bay 1, east bay 3, in rank-and-column order
    this.pods = new Int32Array(n); this.phase = new Float32Array(n);
    let w = 0, e = 0;
    slots.forEach((s, i) => { this.pods[i] = s.side < 0 ? podIndex(1, ++w) : podIndex(3, ++e); this.phase[i] = (Math.sin(i * 12.9898) * 43758.5453) % 1; });
    this.buildCranes(mats);
    this.buildFog();
  }

  update(dt: number, real: number) {
    const g = this.g, sl = g.sleepers;
    this.t += real;
    // canopies follow the count; a loss animates for a few seconds
    if (sl.version !== this.version || sl.t < this.animUntil) { this.version = sl.version; this.paint(); }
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

  /** every canopy's light from its pod's state */
  private paint() {
    const sl = this.g.sleepers, n = this.pods.length;
    let anim = -1;
    for (let i = 0; i < n; i++) {
      const p = this.pods[i]!, st = sl.state[p]!;
      if (st !== Pod.Lost) { this.glass.setColorAt(i, _c.copy(ASLEEP).multiplyScalar(0.25 + 0.75 * this.g.mains)); continue; }
      const age = sl.t - sl.changed[p]!;
      if (age < 0.25) _c.copy(LOST_HOT);
      else if (age < 1.6) _c.copy(LOST_HOT).lerp(LOST_RED, (age - 0.25) / 1.35);
      else _c.copy(LOST_RED).lerp(DARK, Math.min(1, (age - 1.6) / 4));
      if (age < 6) anim = Math.max(anim, sl.changed[p]! + 6);
      this.glass.setColorAt(i, _c);
    }
    this.animUntil = anim;
    this.glass.instanceColor!.needsUpdate = true;
  }

  // ------------------------------------------------------------------ the gantry cranes
  private buildCranes(mats: Record<string, THREE.Material>) {
    const S = STACKS, span = S.back - 0.6 - (S.glass + 0.4), y = S.ceil - 1.1;
    for (const side of [-1, 1] as const) {
      const bridge = new Prop(), mid = side * ((S.glass + 0.4 + S.back - 0.6) / 2);
      // twin box girders, a walkway between them, the end trucks riding the runways
      for (const k of [-0.55, 0.55]) bridge.add('paintYellow2', at(cbox(span, 0.7, 0.32, 0.02), 0, -0.35, k));
      for (let i = 0; i < 14; i++) bridge.add('gunmetal', at(cbox(0.06, 0.5, 1.0, 0.01), -span / 2 + 0.8 + i * ((span - 1.6) / 13), -0.35, 0));
      for (const e of [-1, 1]) bridge.add('paintYellow2', at(cbox(0.6, 0.5, 2.2, 0.03), e * (span / 2), 0.05, 0), at(cyl(0.18, 0.2, 14), e * (span / 2), -0.2, 0.7, Math.PI / 2), at(cyl(0.18, 0.2, 14), e * (span / 2), -0.2, -0.7, Math.PI / 2));
      bridge.add('hazard', at(cbox(span - 1.2, 0.04, 0.35, 0.01), 0, -0.72, 0.55));
      const root = bridge.object(mats); root.position.set(mid, y, -12);
      // the trolley, its hoist drum, and a pod grab hanging on four ropes
      const tp = new Prop();
      tp.add('gunmetal', at(cbox(1.6, 0.5, 1.5, 0.04), 0, -0.85, 0), at(cyl(0.28, 1.2, 18), 0, -0.85, 0, 0, 0, Math.PI / 2));
      tp.add('podWhite2', at(cbox(1.7, 0.12, 1.6, 0.03), 0, -0.55, 0));
      for (const [ax, az] of [[-0.6, -0.5], [0.6, -0.5], [-0.6, 0.5], [0.6, 0.5]]) tp.add('chain', rod([ax * 0.5, -1.1, az * 0.5], [ax, -3.4, az], 0.015, 4));
      tp.add('gunmetal', at(cbox(1.5, 0.16, 1.3, 0.03), 0, -3.45, 0), at(cbox(0.1, 0.5, 1.3, 0.02), -0.75, -3.75, 0), at(cbox(0.1, 0.5, 1.3, 0.02), 0.75, -3.75, 0));
      tp.add('emi_ffa030_5', at(cyl(0.07, 0.1, 10), 0.55, -0.55, 0.6), at(cyl(0.05, 0.05, 8), -0.75, -3.3, 0.66));
      ensureMaterials(mats, ['chain', 'paintYellow2']);
      const trolley = tp.object(mats);
      // its own beacon material (the shared emissive would flash every amber light in the level)
      let beacon = new THREE.MeshStandardMaterial();
      for (const c of trolley.children) if (c.name === 'emi_ffa030_5') { beacon = ((c as THREE.Mesh).material as THREE.MeshStandardMaterial).clone(); (c as THREE.Mesh).material = beacon; }
      root.add(trolley);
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
      uniforms: { uTime: { value: 0 }, uMains: { value: 1 }, uColor: { value: new THREE.Color(0.62, 0.76, 0.9) }, fogColor: { value: new THREE.Color() }, fogDensity: { value: 0 } },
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
    // [centre x, z, half w, half d, floor y]: the nave's daises and the trench, then each stacks' well
    const S = STACKS;
    const beds: [number, number, number, number, number][] = [
      [0, -1.5, 4.2, 1.6, DAIS], [-6.1, -11, 1.9, 7.5, DAIS], [6.1, -11, 1.9, 7.5, DAIS], [0, -12, 0.9, 11, -0.55],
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
