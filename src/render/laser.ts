// The Strider's rail laser: a red line that paints you, whitens as it locks, and burns white-hot when it goes off, then
// hangs in the air as it cools. Light only: aim, timing and damage are in game/enemies.ts.
import * as THREE from 'three';

const RED = new THREE.Color(1, 0.05, 0.075), HOT = new THREE.Color(1, 0.72, 0.66);
/** how long the shot burns, and the glowing air it leaves behind */
const BURN = 0.16, TRAIL = 0.62;

const ribbon = new THREE.PlaneGeometry(1, 2, 24, 1).translate(0.5, 0, 0), quad = new THREE.PlaneGeometry(2, 2);
const material = (vertexShader: string, fragmentShader: string, uniforms: Record<string, THREE.IUniform>) => new THREE.ShaderMaterial({
  uniforms: { uColor: { value: RED.clone() }, uPower: { value: 0 }, uHot: { value: 0 }, uTime: { value: 0 }, ...uniforms },
  vertexShader, fragmentShader, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide,
});

/** a strip from one point to the other that always turns its face to you. It thins out right at your eye: a beam aimed at you
 *  would fill the screen there */
const line = () => material(/* glsl */ `uniform vec3 uFrom, uTo; uniform float uWidth; varying vec2 vAt; varying float vClear;
  void main(){ vec3 way = uTo - uFrom; vec4 mv = viewMatrix * vec4(uFrom + way * position.x, 1.);
    vec3 side = cross((viewMatrix * vec4(way, 0.)).xyz, mv.xyz); side /= max(length(side), 1e-4);
    vClear = smoothstep(.35, 2.6, -mv.z); mv.xyz += side * position.y * uWidth;
    vAt = vec2(position.x * length(way), position.y); gl_Position = projectionMatrix * mv; }`, /* glsl */ `
  uniform vec3 uColor; uniform float uPower, uHot, uTime, uBroken; varying vec2 vAt; varying float vClear;
  void main(){ float d = clamp(abs(vAt.y), 0., 1.), halo = (1. - d) * (1. - d) * (1. - d), core = smoothstep(.34, .0, d);
    float run = .8 + .2 * sin(vAt.x * 9. - uTime * 70.);
    // the cooling trail comes apart into drifting lengths
    float gaps = sin(vAt.x * 2.3 + uTime * 3.) + sin(vAt.x * 5.9 - uTime * 4.3) + sin(vAt.x * 11.7 + 1.7);
    float whole = mix(1., smoothstep(-1.4, 1.2, gaps), clamp(uBroken, 0., 1.));
    vec3 c = uColor * halo * .55 + mix(uColor, vec3(1.), clamp(uHot, 0., 1.)) * core * 1.5;
    gl_FragColor = vec4(c * run * whole * uPower * vClear, 1.); }`,
{ uFrom: { value: new THREE.Vector3() }, uTo: { value: new THREE.Vector3() }, uWidth: { value: 0.05 }, uBroken: { value: 0 } });

/** a star of light with a level streak through it: at the lens, and where the beam lands */
const star = () => material(/* glsl */ `uniform vec3 uAt; uniform float uSize; varying vec2 vAt; varying float vClear;
  void main(){ vec4 mv = viewMatrix * vec4(uAt, 1.); vClear = smoothstep(.5, 2.2, -mv.z); mv.xyz *= 1. - min(.16 / max(length(mv.xyz), .5), .3);
    mv.xy += position.xy * vec2(uSize * 2.4, uSize); vAt = position.xy; gl_Position = projectionMatrix * mv; }`, /* glsl */ `
  uniform vec3 uColor; uniform float uPower, uHot, uTime; varying vec2 vAt; varying float vClear;
  void main(){ vec2 p = vAt * vec2(2.4, 1.); float r = clamp(1. - length(p), 0., 1.), x = clamp(1. - abs(vAt.x), 0., 1.);
    float streak = exp(-abs(vAt.y) * 26.) * x * x * x, ball = r * r * r;
    vec3 c = uColor * (ball * .9 + streak * .8) + mix(uColor, vec3(1.), clamp(uHot, 0., 1.)) * smoothstep(.72, 1., r) * 2.;
    gl_FragColor = vec4(c * (.88 + .12 * sin(uTime * 61.)) * uPower * vClear, 1.); }`,
{ uAt: { value: new THREE.Vector3() }, uSize: { value: 0.3 } });

export class Laser {
  readonly root = new THREE.Group();
  private beam = new THREE.Mesh(ribbon, line());
  private lens = new THREE.Mesh(quad, star());
  private spot = new THREE.Mesh(quad, star());
  private burn = -1; private time = 0;

  constructor() {
    this.root.name = 'Strider laser'; this.root.visible = false;
    this.root.add(this.beam, this.lens, this.spot);
    // their shaders place them, so there are no bounds to cull by; light casts no shadow, and hides nothing from the ambient occlusion
    for (const m of this.root.children) { m.frustumCulled = false; m.userData.noShadow = m.userData.noDebris = m.userData.treatAsOpaque = true; m.renderOrder = 6; }
  }
  get visible() { return this.root.visible; }
  /** where it runs now, for whoever needs to check what the player sees */
  get length() { const u = this.beam.material.uniforms; return (u.uFrom!.value as THREE.Vector3).distanceTo(u.uTo!.value as THREE.Vector3); }

  private place(from: THREE.Vector3, to: THREE.Vector3) {
    const b = this.beam.material.uniforms;
    b.uFrom!.value.copy(from); b.uTo!.value.copy(to); this.lens.material.uniforms.uAt!.value.copy(from); this.spot.material.uniforms.uAt!.value.copy(to);
  }
  private glow(m: THREE.Mesh<THREE.BufferGeometry, THREE.ShaderMaterial>, power: number, hot: number, size: number) {
    const u = m.material.uniforms;
    u.uPower!.value = power; u.uHot!.value = hot; u.uTime!.value = this.time; (u.uWidth ?? u.uSize!).value = size;
    (u.uColor!.value as THREE.Color).copy(RED).lerp(HOT, THREE.MathUtils.clamp(hot - 0.4, 0, 1) * 0.5);
  }

  /** the telegraph: `charge` 0..1 as it tracks you, `locked` once it has stopped following and is about to go off */
  paint(from: THREE.Vector3, to: THREE.Vector3, charge: number, locked: boolean, dt: number) {
    this.time += dt; this.burn = -1; this.root.visible = true; this.place(from, to);
    this.beam.material.uniforms.uBroken!.value = 0;
    const beat = 0.86 + 0.14 * Math.sin(this.time * (30 + charge * 40)), strobe = locked ? 0.75 + 0.25 * Math.sign(Math.sin(this.time * 120)) : 1;
    this.glow(this.beam, (locked ? 4.2 : 1.7 + charge * 1.5) * beat * strobe, locked ? 1 : 0.25 + charge * 0.3, locked ? 0.1 : 0.055 + charge * 0.03);
    this.glow(this.lens, (0.9 + charge * 2.4 + (locked ? 2.5 : 0)) * beat, locked ? 1 : charge * 0.5, 0.2 + charge * 0.32 + (locked ? 0.2 : 0));
    this.glow(this.spot, (1.6 + charge * 1.4) * beat * strobe, locked ? 1 : 0.5, 0.1 + charge * 0.07);
  }
  /** it goes off: `update` runs it out from here */
  fire(from: THREE.Vector3, to: THREE.Vector3) { this.root.visible = true; this.place(from, to); this.burn = 0; this.update(0); }
  /** the shot burning out, and the trail cooling after it */
  update(dt: number) {
    if (this.burn < 0) return;
    this.time += dt; this.burn += dt;
    const t = this.burn, hot = THREE.MathUtils.clamp(1 - t / BURN, 0, 1), cool = THREE.MathUtils.clamp(1 - (t - BURN * 0.5) / TRAIL, 0, 1);
    if (cool <= 0) { this.off(); return; }
    this.beam.material.uniforms.uBroken!.value = 1 - cool;
    this.glow(this.beam, 7 * hot + 2 * cool * cool, 0.15 + hot, 0.07 + 0.3 * hot * hot + 0.07 * (1 - cool));
    this.glow(this.lens, 9 * hot + 1.2 * cool * cool, hot, 0.35 + 1.1 * hot);
    this.glow(this.spot, 9 * hot + 1.6 * cool * cool, hot, 0.2 + 0.9 * hot);
  }
  off() { this.root.visible = false; this.burn = -1; }
}
