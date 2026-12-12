import * as THREE from 'three';
import { audio } from '../../audio';
import type { Game } from '../../game/game';
import { cbox } from '../../render/models';

const CENTRE_Z = -81;
const PORTS = [-72.7, -89.3];
const PALE = new THREE.Color(0.72, 0.88, 0.99);

const VERTEX = /* glsl */ `
  varying vec3 vWorld;
  varying vec2 vUv;
  varying float vDepth;
  uniform float clock;
  void main() {
    vec4 world = modelMatrix * vec4(position, 1.0);
    #ifdef ROLLING_MIST
      float t = clock*.65;
      float roll = sin(world.x*.48+world.z*.24+t) * sin(world.z*.38-t*.42);
      float ripple = sin(world.x*1.31-world.z*.64+t*1.36);
      world.y += roll*.14+ripple*.035;
    #endif
    vec4 view = viewMatrix * world;
    vWorld = world.xyz;
    vUv = uv;
    vDepth = -view.z;
    gl_Position = projectionMatrix * view;
  }
`;

const FIELD = /* glsl */ `
  varying vec3 vWorld;
  varying vec2 vUv;
  varying float vDepth;
  uniform float elapsed, clock, density;
  float noise(vec2 p) {
    vec2 i = floor(p), f = fract(p);
    f = f*f*(3.0-2.0*f);
    vec4 h = fract(sin(vec4(dot(i, vec2(127.1, 311.7))) + vec4(0.0, 127.1, 311.7, 438.8)) * 43758.5453);
    return mix(mix(h.x,h.y,f.x), mix(h.z,h.w,f.x), f.y);
  }
  float arrival(vec2 p) {
    vec2 east = vec2((19.65-p.x)*0.52, (abs(p.y)-8.3)*0.91);
    vec2 west = vec2((19.65+p.x)*0.52, (abs(p.y)-8.3)*0.91);
    return min(length(east), length(west)+0.52) + (noise(p*0.42)-0.5)*1.7;
  }
  float insideAtrium(vec2 p) {
    return 1.0-smoothstep(19.78, 19.98, max(max(abs(p.x),abs(p.y)), (abs(p.x)+abs(p.y)+4.0)*0.5));
  }
`;

const MIST = /* glsl */ `
  ${FIELD}
  void main() {
    vec2 p = vWorld.xz - vec2(0.0, -81.0);
    float age = elapsed-arrival(p);
    float h = vWorld.y;
    float spread = smoothstep(-1.1, 1.9, age-h*1.7);
    float rim = exp(-0.67*pow(age-0.3-h, 2.0));
    vec2 wind = vec2(sign(p.x)*clock*.48, clock*.18);
    vec2 q = p*.51+wind+vec2(h*3.8,h*6.2);
    float billow = .62*noise(q + vec2(noise(q*.59))*1.9)+.26*noise(q*2.16-wind)+.12*noise(q*4.3);
    float strand = smoothstep(.29,.83,billow);
    float gaps = mix(.36,1.0,smoothstep(.31,.67,noise(p*.26+wind*.17)));
    float alpha = (spread*strand*.34+rim*strand*.3)*density*gaps*exp(-abs(h-.04)*1.83);
    alpha *= smoothstep(.55,2.8,vDepth)*insideAtrium(p);
    vec3 colour = mix(vec3(.09,.19,.28),vec3(.49,.68,.85),strand*.9+rim*.1);
    gl_FragColor = vec4(colour, alpha);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;

const FROST = /* glsl */ `
  ${FIELD}
  void main() {
    vec2 p = vWorld.xz-vec2(0.0,-81.0);
    float y = vWorld.y;
    float field = noise(p*1.35+vec2(y*6.0, y*.3));
    vec2 glass = p*11.0+vec2(y*24.0, y*15.0);
    float fern = noise(glass + noise(glass*.38)*2.3);
    float fine = noise(glass*3.4);
    float age = elapsed - arrival(p) - max(0.0,y)*1.3;
    float edge = smoothstep(1.0,3.1,age+field*2.0) * insideAtrium(p);
    float crust = smoothstep(.34,.86,field*.69+fern*.25+fine*.06);
    float growth = (.37+smoothstep(3.0,12.0,age)*.63)*edge;
    // The underside of the grate and the lower wall seams keep the most rime.
    float coast = mix(.72,1.0, smoothstep(8.0,19.8,abs(p.x))) * exp(-max(0.0,vWorld.y-0.1)*.82);
    if (y < .04 && length(p) < 11.0) discard;
    vec3 colour = mix(vec3(.08,.19,.25),vec3(.58,.79,.91),smoothstep(.32,.84,fern));
    vec2 patch = min(vUv, 1.0-vUv);
    gl_FragColor = vec4(colour,crust*growth*coast*.86*smoothstep(0.0,.075,min(patch.x,patch.y)));
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;

interface Port {
  mouth: THREE.Vector3;
  inward: number;
  lamp: THREE.MeshStandardMaterial;
  opens: number;
  soundAt: number;
  particles: number;
  stop?: () => void;
}

/** The room's emergency cooling circuit. The cloud rides low enough to leave silhouettes and shots readable. */
export class CoolantPurge {
  private readonly root = new THREE.Group();
  private readonly blankets = new THREE.Group();
  private readonly mist = new THREE.Group();
  private readonly ports: Port[] = [];
  private readonly elapsed = { value: 0 };
  private readonly clock = { value: 0 };
  private readonly density = { value: 0 };
  private readonly velocity = new THREE.Vector3();
  private active = false;
  private cooling = 0;
  private coolingTime = 0;

  constructor(private g: Game) {
    for (const side of [1, -1]) for (const z of PORTS) this.buildPort(side, z);
    const uniforms = { elapsed: this.elapsed, clock: this.clock, density: this.density };
    const film = (fragmentShader: string) => new THREE.ShaderMaterial({
      uniforms, vertexShader: VERTEX, fragmentShader, transparent: true, depthWrite: false, side: THREE.DoubleSide,
    });
    const vapour = film(MIST), rime = film(FROST);
    vapour.defines.ROLLING_MIST = 1;
    const sheet = (group: THREE.Group, mat: THREE.Material, w: number, h: number, x: number, y: number, z: number, rx: number, ry: number, order: number, cells = 1) => {
      const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h, cells, cells), mat);
      mesh.position.set(x, y, z);
      mesh.rotation.set(rx, ry, 0);
      mesh.renderOrder = order;
      group.add(mesh);
    };
    for (const [i, y] of [-0.33, 0.09, 0.27, 0.56, 0.94].entries()) sheet(this.mist, vapour, 40, 40, 0, y, CENTRE_Z, -Math.PI / 2, 0, 11 + i, 32);
    sheet(this.blankets, rime, 40, 40, 0, 0.027, CENTRE_Z, -Math.PI / 2, 0, 9);
    sheet(this.blankets, rime, 17.8, 5.75, 0, 1.222, -98.05, -Math.PI / 2, 0, 9);
    for (const x of [-19.81, 19.81]) for (const z of PORTS) sheet(this.blankets, rime, 9.5, 1.65, x, 0.825, z, 0, Math.PI / 2, 9);
    this.mist.visible = false;
    this.blankets.visible = false;
    this.root.add(this.blankets, this.mist);
    this.g.scene.add(this.root);
    this.g.tagZone(this.root, new THREE.Vector3(0, 0, CENTRE_Z));
  }

  private buildPort(side: number, z: number) {
    const g = this.g, root = new THREE.Group();
    root.position.set(side * 19.81, 0.66, z);
    root.rotation.y = -side * Math.PI / 2;
    const body = (w: number, h: number, d: number, bevel: number, x: number, y: number, at: number, material: THREE.Material) => {
      const m = new THREE.Mesh(cbox(w, h, d, bevel), material);
      m.position.set(x, y, at);
      root.add(m);
      return m;
    };
    const dark = g.mats.hullDark!, steel = g.mats.steel!, pipe = g.mats.pipe!;
    body(2.67, 1.15, 0.24, 0.08, 0, 0, 0.05, dark);
    body(2.46, 0.76, 0.28, 0.09, 0, -0.07, 0.17, steel);
    body(2.22, 0.53, 0.25, 0.035, 0, -0.07, 0.24, dark);
    for (const x of [-1.18, 1.18]) {
      body(0.18, 1.07, 0.27, 0.035, x, 0, 0.18, pipe);
      const flange = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.2, 0.28, 12), steel);
      flange.rotation.x = Math.PI / 2;
      flange.position.set(x, -0.47, 0.28);
      root.add(flange);
    }
    for (let i = -2; i <= 2; i++) {
      const louvre = body(2.04, 0.067, 0.15, 0.021, 0, -0.07+i*0.095, 0.35, pipe);
      louvre.rotation.x = -0.27;
    }
    const lamp = new THREE.MeshStandardMaterial({ color: 0x162f39, emissive: 0x61d7ff, emissiveIntensity: 0.22, roughness: 0.3 });
    body(1.5, 0.035, 0.038, 0.012, 0, 0.44, 0.19, lamp);
    this.root.add(root);
    this.ports.push({ mouth: new THREE.Vector3(side*19.34, 0.6, z), inward: -side, lamp,
      opens: this.ports.length * 0.54, soundAt: 0, particles: 0 });
  }

  start() {
    this.active = true;
    this.mist.visible = this.blankets.visible = true;
    const room = this.g.level.zones.find((z) => z.id === 'C')!;
    Object.assign(room, { cold: 1, fog: 0x192d3c, fogDensity: 0.021, sky: 0xceebff, ground: 0x233443, amb: 0.51 });
    if (this.g.zone === room) this.g.zoneAtmosphere(room);
  }

  update(dt: number) {
    this.clock.value += dt;
    if (!this.mist.visible) return;
    if (this.active) this.elapsed.value += dt;
    const t = this.elapsed.value;
    this.density.value = THREE.MathUtils.lerp(this.density.value, this.active ? 1 : 0.13, 1-Math.exp(-dt*(this.active ? 2 : 0.28)));
    if (!this.active) return;
    this.cooling += dt * (t < 8 ? 0.044 : 0.018);
    if ((this.coolingTime += dt) >= 0.75) {
      this.coolingTime = 0;
      this.g.stationHeat.cool(Math.min(this.cooling, this.g.stationHeat.level), 'coolant');
      this.cooling = 0;
    }
    for (const port of this.ports) if (t >= port.opens) this.vent(port, t-port.opens, dt);
  }

  private vent(port: Port, t: number, dt: number) {
    const g = this.g;
    if (port.soundAt === 0) {
      port.stop = audio.play('coolant_jet', { pos: port.mouth, volume: 0.86, interruptible: true });
      port.soundAt = 5.1;
      g.fx.flash(port.mouth, 0x93daff, 40, 7, 0.72);
    } else if (t >= port.soundAt) {
      port.stop = audio.play('propellant_hiss', { pos: port.mouth, volume: 0.41, pitch: 0.78, interruptible: true });
      port.soundAt = t + 8.0;
    }
    port.lamp.emissiveIntensity = 1.42 + 0.55*Math.sin(t*6.3);
    port.particles += dt * (t < 3 ? 44 : 18);
    while (port.particles >= 1) {
      port.particles--;
      const m = port.mouth.clone();
      m.z += (Math.random() - 0.5) * 1.85;
      this.velocity.set(port.inward * (5.2 + Math.random()*5), 0.2 + Math.random()*0.7, (Math.random()-.5)*1.4);
      g.fx.smoke.spawn(m, this.velocity, PALE, 0.1+Math.random()*0.15, 1.05, 1.2, 2.2, 1.65, 0.17);
    }
  }

  stop() {
    this.active = false;
    for (const p of this.ports) { p.stop?.(); p.stop = undefined; p.lamp.emissiveIntensity = 0.3; }
  }

  dispose() { this.stop(); }
}
