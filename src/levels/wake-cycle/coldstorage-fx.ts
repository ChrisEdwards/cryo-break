// Cold Storage's pressure release, ignition and steam. The cloud volume drawn on the floor is also the shot target.
import * as THREE from 'three';
import { audio } from '../../audio';
import type { Game } from '../../game/game';
import { joltFixture } from '../../game/impact';
import { fbm, makeRng } from '../../render/materials/noise';
import { T } from '../../tuning';

const WHITE = new THREE.Color(0.88, 0.94, 1);
const PALE = new THREE.Color(0.74, 0.83, 0.94);
const EMBER = new THREE.Color(1.8, 0.52, 0.074);
const rnd = (a: number, b: number) => a + Math.random() * (b - a);

const VERTEX = /* glsl */ `
  varying vec2 vUv;
  varying vec3 vWorld;
  varying float vDepth;
  void main() {
    vUv = uv;
    vec4 world = modelMatrix * vec4(position, 1.);
    vec4 view = viewMatrix * world;
    vWorld = world.xyz; vDepth = -view.z;
    gl_Position = projectionMatrix * view;
  }
`;

const NOISE = /* glsl */ `
  float hash(vec2 p) {
    vec3 q = fract(vec3(p.xyx) * .1031);
    q += dot(q, q.yzx + 33.33);
    return fract((q.x + q.y) * q.z);
  }
  float noise(vec2 p) {
    vec2 i = floor(p), f = fract(p);
    f = f*f*(3.-2.*f);
    return mix(mix(hash(i), hash(i+vec2(1,0)), f.x), mix(hash(i+vec2(0,1)), hash(i+vec2(1,1)), f.x), f.y);
  }
  float fbm(vec2 p) {
    mat2 r = mat2(.8, .6, -.6, .8);
    return .53*noise(p) + .26*noise(r*p*2.03) + .13*noise(p*4.17+3.) + .065*noise(r*p*8.03);
  }
`;

const VAPOUR = /* glsl */ `
  uniform float clock, strength, layer;
  varying vec2 vUv;
  varying vec3 vWorld;
  varying float vDepth;
  ${NOISE}
  void main() {
    vec2 q = (vUv-.5)*2.;
    vec2 wind = vec2(clock*.55, sin(clock*.36)*.17);
    vec2 p = vWorld.xz*.83 + wind + layer*5.1;
    float curl = fbm(p - wind*.27);
    float n = fbm(p*1.7 + vec2(curl*.83, curl*1.26));
    float edge = 1.-smoothstep(.42, .99, length(q)+(curl-.48)*.53);
    float wisps = smoothstep(.22,.76,n);
    vec3 colour = mix(vec3(.39,.54,.66),vec3(.87,.94,1.),smoothstep(.26,.79,n+layer*.12));
    float alpha = (.10+.49*wisps)*edge*strength*(1.-layer*.64)*smoothstep(.15,1.4,vDepth);
    gl_FragColor = vec4(colour,alpha);
  }
`;

const FLAME = /* glsl */ `
  uniform float age, seed, hot;
  uniform sampler2D field;
  varying vec2 vUv;
  varying vec3 vWorld;
  // Sample a small tiled turbulence field so overlapping full-screen flames stay cheap.
  float curl(vec2 p) {
    vec2 q = p*.21;
    vec3 a = texture2D(field, q).rgb;
    vec3 b = texture2D(field, vec2(-q.y,q.x)*1.47+vec2(.23,.61)).rgb;
    return .64*a.r + .25*b.g + .11*a.b;
  }
  void main() {
    vec2 q = (vUv-.5)*2.;
    vec2 p = q*2.65 + vec2(seed*2.9,-age*2.85);
    float warp = curl(p*1.21+9.4);
    float turbulence = curl(p + vec2(warp*1.54, warp*2.4));
    float surface = 1.-length(q*vec2(1.,.94)) + (turbulence-.51)*.80;
    float density = smoothstep(.02,.59,surface);
    float rim = smoothstep(0.,.17,surface);
    float thermal = clamp((density*.68 + turbulence*.65)*hot,0.,1.);
    vec3 steam = mix(vec3(.16,.16,.18), vec3(.58,.60,.63), density);
    vec3 orange = mix(vec3(.82,.088,.008), vec3(4.0,1.03,.089), smoothstep(.14,.82,thermal));
    vec3 colour = mix(steam, orange, smoothstep(.025,.42,thermal));
    colour = mix(colour, vec3(8.4,5.3,2.05),smoothstep(.81,1.,thermal));
    float envelope = smoothstep(0.,.043,age)*(1.-smoothstep(.46,1.,age));
    float floorFade = smoothstep(.055,.63,vWorld.y);
    gl_FragColor = vec4(colour, (.62+.38*density)*rim*envelope*floorFade);
  }
`;

const WAVE = /* glsl */ `
  uniform float life;
  varying vec2 vUv;
  ${NOISE}
  void main() {
    vec2 q=(vUv-.5)*2.;
    float r=length(q);
    float turbulence=fbm(q*7.0+vec2(life*3.,-life*2.));
    float rim=exp(-pow((r-.79+(turbulence-.5)*.095)*16.,2.));
    float edge=1.-smoothstep(.86,1.,r);
    gl_FragColor=vec4(.66,.74,.79,rim*edge*(.23+.77*turbulence)*(1.-life)*.79);
  }
`;

type Sheet = THREE.Mesh<THREE.PlaneGeometry, THREE.ShaderMaterial>;
interface Lobe { mesh: Sheet; delay: number; life: number; start: THREE.Vector3; into: THREE.Vector3; size: number; steam?: boolean }

function flameField() {
  const size = 128;
  const fields = [fbm(size, 5, 5, 4, 9811), fbm(size, 7, 6, 4, 7769), fbm(size, 11, 11, 3, 5519)];
  const pixels = new Uint8Array(size * size * 4);
  for (let i = 0; i < size * size; i++) {
    for (let j = 0; j < fields.length; j++) pixels[i * 4 + j] = fields[j][i] * 255;
    pixels[i * 4 + 3] = 255;
  }
  const field = new THREE.DataTexture(pixels, size, size, THREE.RGBAFormat, THREE.UnsignedByteType);
  field.wrapS = field.wrapT = THREE.RepeatWrapping;
  field.magFilter = THREE.LinearFilter;
  field.minFilter = THREE.LinearMipmapLinearFilter;
  field.generateMipmaps = true;
  field.needsUpdate = true;
  return field;
}

export class ColdStorageFX {
  readonly ignition = new THREE.Vector3();
  private centre = new THREE.Vector3();
  private radius = new THREE.Vector3(0.2, 0.15, 0.15);
  private delta = new THREE.Vector3();
  private segment = new THREE.Vector3();
  private impact = new THREE.Vector3();
  private pool: Sheet[] = [];
  private lobes: Lobe[] = [];
  private wave: Sheet;
  private clock = 0;
  private blast = -1;
  private spill = 0;
  private hiss = 0;
  private stopHiss?: () => void;

  constructor(private g: Game, private port: THREE.Vector3, private centreOfBay: THREE.Vector3) {
    const geo = new THREE.PlaneGeometry(2, 2);
    const flat = geo.clone().rotateX(-Math.PI / 2);
    for (let i = 0; i < 7; i++) {
      this.pool.push(this.sheet(flat, VAPOUR, { clock: { value: 0 }, strength: { value: 0 }, layer: { value: i / 6 } }, 6));
    }
    this.wave = this.sheet(flat, WAVE, { life: { value: 0 } }, 7);
    const rng = makeRng(35261);
    const field = { value: flameField() };
    // Knots flash across the deck first. The larger upper lobes roll over into steam around the crane.
    const rolls = [
      [0, 0, 0.05, 0, 1.04, 0.49],
      [0.045, -1.9, 0.7, 0.25, 2.3, 1.17],
      [0.08, -0.6, 1.05, -1.3, 2.65, 1.20],
      [0.105, 0.75, 0.9, 1.5, 2.5, 1.28],
      [0.135, 1.7, 1.04, -0.65, 2.7, 1.35],
      [0.15, 0.05, 2.05, 0.3, 3.6, 1.6],
      [0.205, 1.23, 3.02, 0.83, 3.45, 1.57],
      [0.25, 2.0, 3.8, -0.63, 3.42, 1.95],
      [0.27, 0.74, 4.28, 0.36, 3.21, 2.0],
      [0.37, 2.48, 5.61, 0.55, 3.62, 2.42],
      [0.46, 2.7, 6.49, -0.29, 3.2, 2.69],
      [0.54, 3.0, 7.12, 1.10, 2.7, 2.85],
    ];
    for (const [delay, x, y, z, size, life] of rolls) {
      this.lobes.push({
        mesh: this.sheet(geo, FLAME, { age: { value: 0 }, hot: { value: 1 }, seed: { value: rng() * 31 }, field }, 8),
        delay, life, size, start: new THREE.Vector3(x * 0.40, y * 0.58, z * 0.58), into: new THREE.Vector3(x, y, z),
        steam: delay > 0.4,
      });
    }
  }

  private sheet(geo: THREE.PlaneGeometry, fragmentShader: string, uniforms: Record<string, THREE.IUniform>, order: number): Sheet {
    const mesh = new THREE.Mesh(geo, new THREE.ShaderMaterial({
      uniforms, vertexShader: VERTEX, fragmentShader, transparent: true, depthWrite: false, side: THREE.DoubleSide,
    }));
    mesh.visible = false;
    mesh.renderOrder = order;
    this.g.scene.add(mesh);
    return mesh;
  }

  vent(age: number, dt: number) {
    const growth = 1 - Math.exp(-age * 0.88);
    this.centre.copy(this.centreOfBay);
    this.centre.x += (1 - growth) * 0.82;
    this.centre.y = 0.39 + growth * 0.20;
    this.radius.set(0.64 + growth * 2.82, 0.34 + growth * 0.72, 0.45 + growth * 1.93);
    this.drawPool(dt, 1 - Math.exp(-age * 2.7));
    this.hiss -= dt;
    if (this.hiss <= 0) {
      this.stopHiss?.();
      this.stopHiss = audio.play('propellant_hiss', { pos: this.port, volume: 0.9, interruptible: true });
      this.hiss = 6.27;
    }
    this.spill -= dt;
    if (this.spill > 0) return;
    this.spill += 0.046;
    // The jet stays narrow at the valve, mushrooms as it reaches the deck, and drives the rolling ground layer.
    for (let i = 0; i < 4; i++) {
      const p = this.impact.copy(this.port).add(this.delta.set(rnd(-.24,.035), rnd(-.055,.02), rnd(-.085,.085)));
      this.g.fx.smoke.spawn(p, this.segment.set(rnd(-4.4,-2.1), rnd(-2.1,-0.8), rnd(-.57,.57)), i < 2 ? WHITE : PALE,
        rnd(.15,.28), rnd(.39,.78), 0.63, 1.2, rnd(.55,.9), rnd(.34,.69));
    }
  }

  /** Intersect the shot segment with the turbulent cloud's envelope in normalized ellipsoid space. */
  trace(from: THREE.Vector3, to: THREE.Vector3) {
    this.delta.copy(from).sub(this.centre).divide(this.radius);
    this.segment.copy(to).sub(from).divide(this.radius);
    const a = this.segment.lengthSq();
    if (a < 1e-8) return null;
    const c = this.delta.lengthSq() - 0.83;
    if (c <= 0) return this.ignition.copy(from);
    const b = this.delta.dot(this.segment);
    const disc = b * b - a * c;
    if (disc < 0) return null;
    const t = (-b - Math.sqrt(disc)) / a;
    return t >= 0 && t <= 1 ? this.ignition.copy(from).lerp(to, t) : null;
  }

  ignite(at: THREE.Vector3) {
    this.ignition.copy(at);
    this.blast = 0;
    this.stopHiss?.();
    this.stopHiss = undefined;
    const g = this.g;
    audio.play('propellant_ignite', { pos: at, volume: 1.17 });
    g.fx.flash(at, 0xb6dfff, 90, 9, 0.11);
    for (let i = 0; i < 25; i++) {
      g.fx.glow.spawn(at, this.delta.set(rnd(-4,4), rnd(-1,4), rnd(-4,4)), i % 3 === 0 ? WHITE : EMBER, rnd(.05,.21), rnd(.14,.36), 1.6, 2.4, 0, 0.78);
    }
  }

  dispose() {
    this.stopHiss?.();
    this.stopHiss = undefined;
  }

  update(dt: number) {
    if (this.blast < 0) return;
    const before = this.blast, t = this.blast += dt;
    const g = this.g;
    if (before < 0.108 && t >= 0.108) this.mainBlast();
    this.drawPool(dt, Math.max(0, 1 - t * 2.9));
    this.wave.visible = t < 0.56;
    if (this.wave.visible) {
      const w = t / 0.56;
      const r = 0.45 + 8.2 * (1 - (1 - w) ** 1.46);
      this.wave.position.copy(this.centreOfBay).setY(0.106);
      this.wave.scale.set(r, r * 0.78, 1);
      this.wave.material.uniforms.life.value = w;
    }
    for (const lobe of this.lobes) {
      const age = (t - lobe.delay) / lobe.life;
      const m = lobe.mesh;
      m.visible = age > 0 && age < 1;
      if (!m.visible) continue;
      const reach = 1 - (1 - age) ** 2.3;
      m.position.copy(this.centreOfBay).addScaledVector(lobe.start, 1 - reach).addScaledVector(lobe.into, reach);
      if (!lobe.delay) m.position.copy(this.ignition).addScaledVector(lobe.into, reach);
      m.quaternion.copy(g.camera.quaternion);
      const growth = (0.24 + 0.76 * Math.min(1, age * 3.5)) * lobe.size;
      m.scale.set(growth * (lobe.delay < 0.15 ? 1.17 : 0.89), growth, 1);
      m.material.uniforms.age.value = age;
      const expansion = 1 - 0.36 * THREE.MathUtils.smoothstep(t, .22, .70);
      m.material.uniforms.hot.value = (lobe.steam ? 0.18 : 1.25 * expansion) * (1 - THREE.MathUtils.smoothstep(age, .19, .83));
    }
    if (t > 3.5) this.blast = -1;
  }

  private drawPool(dt: number, strength: number) {
    this.clock += dt;
    for (let i = 0; i < this.pool.length; i++) {
      const sheet = this.pool[i];
      sheet.visible = strength > 0.001;
      if (!sheet.visible) continue;
      const layer = i / (this.pool.length - 1);
      sheet.position.copy(this.centre).setY(0.096 + this.radius.y * layer ** 1.4);
      const taper = 1 - layer * 0.43;
      sheet.scale.set(this.radius.x * taper, 1, this.radius.z * taper);
      sheet.material.uniforms.clock.value = this.clock;
      sheet.material.uniforms.strength.value = strength;
    }
  }

  private mainBlast() {
    const g = this.g, p = this.centreOfBay, raised = this.impact.copy(p).setY(2.85);
    audio.play('propellant_fireball', { pos: p, volume: 1.28 });
    audio.duck(12, 1.75);
    g.stationHeat.add(T.heat.max, 'fireball');
    g.fx.flash(p, 0xffba72, 620, 26, 0.33);
    g.fx.flash(raised, 0xff8241, 410, 21, 0.53);
    g.fx.flash(raised.clone().setY(5.85), 0xf6b077, 210, 15, 0.79);
    g.fx.sparkBurst(p, { x: -0.5, y: 0.52, z: 0 }, 48, 0xffb36b, 15);
    g.fx.decal(p.clone().setY(0.072), new THREE.Vector3(0, 1, 0), 4.1);
    for (let i = 0; i < 71; i++) {
      const point = this.impact.copy(p).add(this.segment.set(rnd(-1.1,1.6), rnd(-.3,1.0), rnd(-1,1)));
      const force = this.delta.set(rnd(-5,5), rnd(1.3,9), rnd(-5,5));
      g.fx.glow.spawn(point, force, EMBER, rnd(.045,.115), rnd(.26,1.5), 4.9, 1.2, 0, .72);
      if (i % 3 === 0) g.fx.smoke.spawn(point, force.multiplyScalar(.53), PALE, rnd(.37,.85), rnd(1.25,2.75), -.23, 1.55, .46, .31);
    }
    const pos = g.player.pos;
    const dist = pos.distanceTo(p), near = 1 - THREE.MathUtils.smoothstep(dist, 2, 17);
    if (near > 0.14) audio.play('impact_sub', { volume: near * 0.48 });
    g.fx.addTrauma(.20 + near * .59);
    g.fx.fovPunch = 2.6 + near * 5.1;
    g.post.aberration(.18 + near * .52);
    for (const lamp of g.lamps) {
      if (!lamp.hang) continue;
      const d = lamp.pos.distanceTo(p);
      if (d >= 14) continue;
      this.delta.copy(lamp.pos).sub(p).setY(0).normalize();
      joltFixture(g, lamp, -this.delta.x, -this.delta.z, .22 * (1 - d / 16));
    }
    if (dist < 4.9 && g.physics.los(p, g.player.eye())) {
      const damage = 64 * (1 - THREE.MathUtils.smoothstep(dist, 0.55, 5.0));
      g.player.damage(damage, p);
      g.player.impulse(this.delta.copy(pos).sub(p).setY(0).normalize().multiplyScalar(3 + damage * .08).setY(1.45));
    }
  }

  rail(at: THREE.Vector3) {
    const g = this.g;
    audio.play('propellant_rail', { pos: at, volume: 1.09 });
    g.after(0.21, () => audio.play('debris_rain', { pos: at, pitch: 1.26, volume: 0.58 }));
    g.fx.flash(at, 0xffbf91, 235, 17, .36);
    for (const side of [-1, 1]) {
      const pos = at.clone().add(new THREE.Vector3(0, -.14, 1.02 * side));
      g.fx.shards(pos, 25, g.fx.iceMat, 0.12, 7.5, 1.1);
      for (let i = 0; i < 40; i++) {
        const p = this.impact.copy(pos).add(this.segment.set(rnd(-1.5,1.5), rnd(-.19,.17), rnd(-.32,.32)));
        const v = this.delta.set(rnd(-2.5,2.5), rnd(-2.15,.30), side*rnd(.32,3.1));
        g.fx.smoke.spawn(p, v, i % 2 ? WHITE : PALE, rnd(.25,.72), rnd(1.12,3.58), .13, .86, rnd(.51,1.1), rnd(.22,.49));
      }
    }
  }
}
