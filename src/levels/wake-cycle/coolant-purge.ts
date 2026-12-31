import * as THREE from 'three';
import { audio } from '../../audio';
import type { Game } from '../../game/game';
import { Q_WORLD } from '../../game/physics';
import { cbox } from '../../render/models';
import { GroundMist } from '../../render/groundmist';
import { PORTS } from './atrium-fittings';

const CENTRE_Z = -81;
/** the cloud deck the coolant forms over the atrium's sunken well: its rim (m from the hall centre) and the heights
 *  it spans. One home for both the picture (MIST_FIELD) and the rule that robots under it are hidden (script.ts) */
export const WELL_MIST = { centreZ: CENTRE_Z, rim: 11.2, lidBottom: -0.75, lidTop: 0.35, eyeAbove: 0.9 } as const;
const PALE = new THREE.Color(0.72, 0.88, 0.99);

const VERTEX = /* glsl */ `
  varying vec3 vWorld;
  varying vec2 vUv;
  varying float vDepth;
  uniform float clock;
  void main() {
    vec4 world = modelMatrix * vec4(position, 1.0);
    vec4 view = viewMatrix * world;
    vWorld = world.xyz;
    vUv = uv;
    vDepth = -view.z;
    gl_Position = projectionMatrix * view;
  }
`;

/** shared by the rime film and the mist volume: value noise, when the coolant reaches a spot, the octagon's floor */
const FIELD_FUNCS = /* glsl */ `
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

const FIELD = /* glsl */ `
  varying vec3 vWorld;
  varying vec2 vUv;
  varying float vDepth;
  uniform float elapsed, clock, density;
  ${FIELD_FUNCS}
`;

/**
 * The coolant as a volume (render/groundmist.ts). Purge coolant is far colder than the hall, and what you see is the
 * hall's moisture condensing where the two mix. So it lies as a dense blanket hugging the deck (thinning into wisps a
 * metre up), creeps down the well's steps, and over the well, where the cold gas pools, it forms a thick cloud deck
 * from WELL_MIST.lidBottom to WELL_MIST.lidTop with clearer cold gas under it: from up on the deck you can't see into
 * the well (script.ts obscures() says the same for the robots), and down in it you look up at a fog ceiling. It spills
 * in from the four ports along the arrival front, drifts downhill into the well and turns slowly round the core.
 */
const MIST_FIELD = /* glsl */ `
  ${FIELD_FUNCS}
  float wellFloor(float r) { return r < 5.0 ? -2.4 : r < 11.0 ? -2.4 * (11.0 - r) / 6.0 : 0.0; }
  uniform float vent;
  vec3 mistBase(vec3 p) {
    vec2 q = p.xz - vec2(0.0, ${CENTRE_Z.toFixed(1)});
    float inside = insideAtrium(q);
    if (inside <= 0.0 || p.y > 2.2) return vec3(0.0);
    float spread = smoothstep(-1.2, 2.6, mistAge - arrival(q));
    float r = length(q), ground = wellFloor(r), h = p.y - ground;
    // the blanket on the deck and the creep down the steps, hugging whatever floor is under it
    float creep = 0.42 * exp(-max(h, 0.0) / 0.15);
    float blanket = 0.15 * exp(-max(p.y, 0.0) / 0.32) * step(-0.05, p.y);
    // the cloud deck over the well, filling in once the coolant has run down into it
    float well = 1.0 - smoothstep(${(WELL_MIST.rim - 1.6).toFixed(2)}, ${(WELL_MIST.rim + 0.2).toFixed(2)}, r);
    // its top swells and sinks in slow broad waves, the way a pool of cold gas sloshes when it is fed
    float swell = (noise(q * 0.32 + vec2(mistTime * 0.06, -mistTime * 0.045)) - 0.5) * 0.55 + sin(r * 0.9 - mistTime * 0.7) * 0.06;
    float lid = well * smoothstep(4.0, 11.0, mistAge) * 3.3
      * smoothstep(${WELL_MIST.lidBottom.toFixed(2)} - 0.05, ${WELL_MIST.lidBottom.toFixed(2)} + 0.4, p.y)
      * (1.0 - smoothstep(${WELL_MIST.lidTop.toFixed(2)} - 0.35 + swell, ${WELL_MIST.lidTop.toFixed(2)} + 0.15 + swell, p.y));
    // the ports' jets: a cone of dense vapour blasting in off each wall, opening and slowing as it goes
    float jets = 0.0;
    for (int i = 0; i < 4; i++) {
      vec2 port = vec2(i < 2 ? 19.34 : -19.34, (i == 0 || i == 2) ? ${(PORTS[0]! - CENTRE_Z).toFixed(2)} : ${(PORTS[1]! - CENTRE_Z).toFixed(2)});
      float along = (abs(port.x) - abs(q.x)) * step(0.0, q.x * port.x);
      float width = 0.45 + along * 0.32;
      vec2 off = vec2(q.y - port.y, p.y - 0.6 + along * 0.06);
      jets += vent * 2.6 * exp(-along / 5.5) * exp(-dot(off, off) / (width * width)) * step(0.0, along);
    }

    // It slops over the rim: low tongues that run out over the deck and draw back, so that the cloud has no edge you could trace
    float tongue = noise(q * 0.55 + vec2(mistTime * 0.05, mistTime * 0.035)) * 0.7 + noise(q * 1.5 - vec2(mistTime * 0.09, 0.0)) * 0.3;
    float slop = smoothstep(4.0, 11.0, mistAge) * step(-0.05, p.y) * smoothstep(${(WELL_MIST.rim - 1).toFixed(2)}, ${WELL_MIST.rim.toFixed(2)}, r)
      * (1.0 - smoothstep(0.0, 1.0, (r - ${(WELL_MIST.rim - 0.3).toFixed(2)}) / (0.6 + 6.5 * tongue * tongue))) * exp(-max(p.y, 0.0) / 0.19) * 3.4;
    float haze = well * 0.05 * step(p.y, ${WELL_MIST.lidBottom.toFixed(2)});
    float sigma = (creep + blanket + lid + slop + haze) * spread + jets;
    float cover = ((creep * 0.72 + blanket * (0.28 + 0.45 * exp(-max(p.y, 0.0) / 0.35)) + lid * 0.78 + slop * 0.7 + haze * 0.5) * spread + jets * 0.6) / max(sigma, 1e-4);
    float stir = ((creep * 0.95 + blanket * 0.95 + lid * 0.22 + slop * 0.6 + haze * 0.6) * spread + jets * 0.3) / max(sigma, 1e-4);
    return vec3(sigma * inside, cover, stir);
  }
  vec2 mistFlow(vec3 p) {
    vec2 q = p.xz - vec2(0.0, ${CENTRE_Z.toFixed(1)});
    float r = max(length(q), 0.5);
    vec2 inward = -q / r, round = vec2(-q.y, q.x) / r;
    // downhill into the well, slowly round the core, and a little away from the ports while they blow
    return inward * 0.32 * smoothstep(3.0, 9.0, r) + round * 0.16 + vec2(-sign(q.x) * 0.22, 0.0) * smoothstep(12.0, 19.0, abs(q.x));
  }
`;

const FROST = /* glsl */ `
  ${FIELD}
  void main() {
    vec2 p = vWorld.xz-vec2(0.0,-81.0);
    float y = vWorld.y;
    float field = noise(p*3.4+vec2(y*6.0, y*.3)) * .65 + noise(p*.9) * .35;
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
    // (bare round the well, where the cold gas runs over it; the rime comes in raggedly from there)
    float bank = y < .04 ? smoothstep(10.9, 13.4, length(p) + (field - .5) * 2.6) : 1.0;
    vec3 colour = mix(vec3(.08,.19,.25),vec3(.58,.79,.91),smoothstep(.32,.84,fern));
    vec2 edgeUv = min(vUv, 1.0-vUv);
    gl_FragColor = vec4(colour,crust*growth*coast*bank*.28*smoothstep(0.0,.075,min(edgeUv.x,edgeUv.y)));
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
  private readonly mist: GroundMist;
  private readonly ports: Port[] = [];
  private readonly lights: (THREE.PointLight | THREE.SpotLight)[];
  private readonly dropping = new Set<object>();
  private readonly elapsed = { value: 0 };
  private readonly clock = { value: 0 };
  private readonly density = { value: 0 };
  /** how hard the ports are blowing, 0..1 (their jets in the mist volume) */
  private readonly blowing = new THREE.Uniform(0);
  private readonly velocity = new THREE.Vector3();
  private readonly blasts: { x: number; z: number; y: number; r: number; reach: number; power: number; /** m to the first wall, all the way round */ free: number[] }[] = [];
  private readonly was = new WeakMap<object, THREE.Vector3>();
  private active = false;
  private cooling = 0;
  private coolingTime = 0;

  constructor(private g: Game) {
    for (const side of [1, -1]) for (const z of PORTS) this.buildPort(side, z);
    const uniforms = { elapsed: this.elapsed, clock: this.clock, density: this.density };
    const film = (fragmentShader: string) => new THREE.ShaderMaterial({
      uniforms, vertexShader: VERTEX, fragmentShader, transparent: true, depthWrite: false, side: THREE.DoubleSide,
    });
    const rime = film(FROST);
    const sheet = (group: THREE.Group, mat: THREE.Material, w: number, h: number, x: number, y: number, z: number, rx: number, ry: number, order: number, cells = 1) => {
      const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h, cells, cells), mat);
      mesh.position.set(x, y, z);
      mesh.rotation.set(rx, ry, 0);
      mesh.renderOrder = order;
      group.add(mesh);
    };
    sheet(this.blankets, rime, 40, 40, 0, 0.027, CENTRE_Z, -Math.PI / 2, 0, 9);
    sheet(this.blankets, rime, 17.8, 5.75, 0, 1.222, -98.05, -Math.PI / 2, 0, 9);
    for (const x of [-19.81, 19.81]) for (const z of PORTS) sheet(this.blankets, rime, 9.5, 1.65, x, 0.825, z, 0, Math.PI / 2, 9);
    this.blankets.visible = false;
    this.root.add(this.blankets);
    this.g.scene.add(this.root);
    this.g.tagZone(this.root, new THREE.Vector3(0, 0, CENTRE_Z));
    this.mist = new GroundMist(g.post, g.camera, {
      box: new THREE.Box3(new THREE.Vector3(-20, -2.45, CENTRE_Z - 20), new THREE.Vector3(20, 2.2, CENTRE_Z + 20)),
      field: MIST_FIELD, uniforms: { vent: this.blowing },
      ambient: { top: new THREE.Color(0.26, 0.4, 0.5), low: new THREE.Color(0.02, 0.04, 0.06) },
      lightGain: 2.5, heave: 0.55,
    });
    this.lights = [...g.lightPool, ...g.spotPool, ...g.fx.lights.map((l) => l.light)];
  }

  /** a shot through the coolant leaves a tunnel in it */
  shot(from: THREE.Vector3, to: THREE.Vector3) { if (this.mist.amount > 0.05) this.mist.carve(from, to); }

  /** a blow on the floor: a front runs out through it, fast and then slower, and leaves bare deck behind. From up on the walk
   *  only its breath gets down here */
  blast(at: THREE.Vector3, power: number) {
    if (this.mist.amount <= 0.05) return;
    const from = new THREE.Vector3(at.x, (at.y > 3 ? 0 : at.y) + 0.45, at.z), d = new THREE.Vector3();
    const free = Array.from({ length: 48 }, (_, i) => this.g.physics.ray(from, d.set(Math.cos((i / 48) * Math.PI * 2), 0, Math.sin((i / 48) * Math.PI * 2)), 14, Q_WORLD)?.dist ?? 99);
    this.blasts.push({ free, x: at.x, z: at.z, y: at.y > 3 ? 0 : at.y, r: 0.6, power: at.y > 3 ? power * 0.35 : power, reach: (at.y > 3 ? 5 : 11) * Math.min(1, power + 0.12) });
  }
  private spread(dt: number) {
    const p = this.velocity, v = new THREE.Vector3();
    for (let i = this.blasts.length - 1; i >= 0; i--) {
      const b = this.blasts[i]!, k = 1 - b.r / b.reach;
      const open = (a: number) => b.free[Math.round(a / (Math.PI * 2) * 48) % 48]!;
      b.r += (3 + 24 * k) * dt;
      const n = Math.max(6, Math.ceil(b.r * 5));
      for (let j = 0; j < n; j++) { const a = (j / n) * Math.PI * 2, c = Math.cos(a), s = Math.sin(a); if (b.r < open(a)) this.mist.stir(p.set(b.x + c * b.r, 0.1, b.z + s * b.r), 1.5, 0.35 + 0.65 * k, v.set(c * 14 * k, 0, s * 14 * k)); }
      // the crest: what it has swept up, rolling out in front of it
      for (let j = Math.ceil(b.r * 26 * b.power * k * Math.min(1, dt * 60)); j > 0; j--) {
        const a = Math.random() * Math.PI * 2, c = Math.cos(a), s = Math.sin(a), room = open(a) - b.r - 0.7;
        if (room < 0) continue; // it broke against that wall
        const out = Math.min((6 + Math.random() * 7) * k, room * 2);
        this.g.fx.smoke.spawn(p.set(b.x + c * b.r, b.y + 0.1 + Math.random() * 0.35, b.z + s * b.r), v.set(c * out, 0.5 + Math.random() * 1.6 * k, s * out), PALE, 0.16 + Math.random() * 0.26, 0.45 + Math.random() * 0.55, 1.1, 2.6, 1.3, 0.13);
      }
      if (b.r >= b.reach) this.blasts.splice(i, 1);
    }
  }

  /** everything moving through it pushes it aside: you, the robots, their bolts, canisters landing in it */
  private disturb(dt: number) {
    this.spread(dt);
    const g = this.g, m = this.mist, pl = g.player;
    const speed = Math.hypot(pl.vel.x, pl.vel.z);
    if (!pl.dead && speed > 0.4) m.stir(pl.pos, 0.7 + Math.min(0.9, speed * 0.07), Math.min(1, 0.3 + speed / 9), pl.vel);
    for (const e of g.enemies) {
      if (e.dead || e.flying) continue;
      // a walker moves by its feet and keeps no velocity of its own: go by where it was
      const was = this.was.get(e) ?? e.pos.clone(), moved = this.velocity.subVectors(e.pos, was).divideScalar(Math.max(dt, 1e-3)); this.was.set(e, was.copy(e.pos));
      const v = Math.hypot(moved.x, moved.z);
      if (v > 0.3 && v < 40) m.stir(e.pos, e.radius * 1.5 + 0.3, Math.min(1, 0.35 + v / 6), moved);
    }
    for (const p of g.projectiles.list) if (p.active) m.stir(p.pos, 0.42, 0.7, p.vel);
    for (const c of g.canisters) {
      if (c.drop) this.dropping.add(c);
      else if (this.dropping.delete(c)) m.stir(c.pos, 3.2, 1, undefined); // it lands: a ring of mist blown out round it
    }
  }

  private buildPort(side: number, z: number) {
    const root = new THREE.Group();
    root.position.set(side * 19.81, 0.66, z);
    root.rotation.y = -side * Math.PI / 2;
    // The manifold it stands on is drawn with the room: atrium-fittings.ts.
    const lamp = new THREE.MeshStandardMaterial({ color: 0x162f39, emissive: 0x61d7ff, emissiveIntensity: 0.22, roughness: 0.3 });
    const strip = new THREE.Mesh(cbox(1.5, 0.035, 0.038, 0.012), lamp);
    strip.position.set(0, 0.44, 0.19); root.add(strip);
    this.root.add(root);
    this.ports.push({ mouth: new THREE.Vector3(side*19.34, 0.6, z), inward: -side, lamp,
      opens: this.ports.length * 0.54, soundAt: 0, particles: 0 });
  }

  start() {
    this.active = true;
    this.blankets.visible = true;
    const room = this.g.level.zones.find((z) => z.id === 'C')!;
    Object.assign(room, { cold: 1, fog: 0x192d3c, fogDensity: 0.021, sky: 0xceebff, ground: 0x233443, amb: 0.51 });
    if (this.g.zone === room) this.g.zoneAtmosphere(room);
  }

  update(dt: number) {
    this.clock.value += dt;
    if (this.blankets.visible) {
      if (this.active) this.elapsed.value += dt;
      this.density.value = THREE.MathUtils.lerp(this.density.value, this.active ? 1 : 0.13, 1-Math.exp(-dt*(this.active ? 2 : 0.28)));
      this.disturb(dt);
    }
    const blowing = this.active ? (this.elapsed.value < 3 ? 1 : 0.55) : 0;
    this.blowing.value = THREE.MathUtils.lerp(this.blowing.value, blowing, 1 - Math.exp(-dt * (this.active ? 4 : 1.2)));
    this.mist.amount = this.density.value;
    this.mist.age = this.elapsed.value;
    this.mist.update(dt, this.lights);
    if (!this.active) return;
    const t = this.elapsed.value;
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
      g.fx.smoke.spawn(m, this.velocity, PALE, 0.08+Math.random()*0.1, 0.7, 1.2, 2.6, 0.9, 0.07);
    }
  }

  stop() {
    this.active = false;
    for (const p of this.ports) { p.stop?.(); p.stop = undefined; p.lamp.emissiveIntensity = 0.3; }
  }

  dispose() { this.stop(); this.mist.dispose(); }
}
