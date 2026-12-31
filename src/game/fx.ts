import * as THREE from 'three';
import { Physics, RAPIER, G_DEBRIS, Q_WORLD } from './physics';
import { T } from '../tuning';
import { skinify, splitSkinned } from '../render/models';

const rnd = (a: number, b: number) => a + Math.random() * (b - a);
const _v = new THREE.Vector3(), _local = new THREE.Vector3(), _turn = new THREE.Quaternion();
const DECAL_CAPACITY = 220;
const DEBRIS_CAPACITY = 700;
/** how many pieces the physics moves at once; the rest fall by themselves (FX.fall) */
const DEBRIS_BODIES = 260;

// ---------- Point particles (glow / smoke / frost) ----------
export class PointSystem {
  private scale = { value: 600 };
  /** points are sized in pixels, so they have to be told of a zoom */
  lens(zoom: number) { this.scale.value = 600 * zoom; }
  max: number;
  count = 0;
  pos: Float32Array; vel: Float32Array; col: Float32Array; size: Float32Array; alpha: Float32Array;
  life: Float32Array; maxLife: Float32Array; grav: Float32Array; drag: Float32Array; grow: Float32Array; baseA: Float32Array;
  geo = new THREE.BufferGeometry();
  points: THREE.Points;
  constructor(max: number, blending: THREE.Blending, soft: number) {
    this.max = max;
    this.pos = new Float32Array(max * 3); this.vel = new Float32Array(max * 3); this.col = new Float32Array(max * 3);
    this.size = new Float32Array(max); this.alpha = new Float32Array(max); this.life = new Float32Array(max);
    this.maxLife = new Float32Array(max); this.grav = new Float32Array(max); this.drag = new Float32Array(max);
    this.grow = new Float32Array(max); this.baseA = new Float32Array(max);
    this.geo.setAttribute('position', new THREE.BufferAttribute(this.pos, 3).setUsage(THREE.DynamicDrawUsage));
    this.geo.setAttribute('color', new THREE.BufferAttribute(this.col, 3).setUsage(THREE.DynamicDrawUsage));
    this.geo.setAttribute('size', new THREE.BufferAttribute(this.size, 1).setUsage(THREE.DynamicDrawUsage));
    this.geo.setAttribute('alpha', new THREE.BufferAttribute(this.alpha, 1).setUsage(THREE.DynamicDrawUsage));
    const mat = new THREE.ShaderMaterial({
      uniforms: { uScale: this.scale, uSoft: { value: soft } },
      vertexShader: /* glsl */ `
        attribute float size; attribute float alpha; attribute vec3 color;
        varying vec3 vCol; varying float vA; uniform float uScale;
        void main(){ vCol=color; vA=alpha; vec4 mv=modelViewMatrix*vec4(position,1.);
          gl_PointSize=size*uScale/max(-mv.z,0.1); gl_Position=projectionMatrix*mv; }`,
      fragmentShader: /* glsl */ `
        varying vec3 vCol; varying float vA; uniform float uSoft;
        void main(){ vec2 p=gl_PointCoord*2.-1.; float d=dot(p,p); if(d>1.) discard;
          float a=pow(1.-d, uSoft)*vA; gl_FragColor=vec4(vCol*(uSoft<1.5?a:1.), uSoft<1.5?a:a); }`,
      transparent: true, depthWrite: false, blending,
    });
    this.points = new THREE.Points(this.geo, mat);
    this.points.frustumCulled = false;
    this.points.renderOrder = 10; this.points.visible = false;
    this.points.userData.treatAsOpaque = blending === THREE.AdditiveBlending; // glow covers nothing: ambient occlusion needn't draw it again
  }
  spawn(p: THREE.Vector3, v: THREE.Vector3, color: THREE.Color, size: number, life: number, grav = 0, drag = 0, grow = 0, alpha = 1) {
    let i = this.count;
    if (i >= this.max) i = Math.floor(Math.random() * this.max);
    else this.count++;
    this.pos.set([p.x, p.y, p.z], i * 3); this.vel.set([v.x, v.y, v.z], i * 3);
    this.col.set([color.r, color.g, color.b], i * 3);
    this.size[i] = size; this.life[i] = life; this.maxLife[i] = life; this.grav[i] = grav; this.drag[i] = drag;
    this.grow[i] = grow; this.baseA[i] = alpha; this.alpha[i] = alpha;
  }
  update(dt: number) {
    for (let i = 0; i < this.count; i++) {
      this.life[i] -= dt;
      if (this.life[i] <= 0) {
        const j = --this.count;
        if (i !== j) {
          this.pos.copyWithin(i * 3, j * 3, j * 3 + 3); this.vel.copyWithin(i * 3, j * 3, j * 3 + 3); this.col.copyWithin(i * 3, j * 3, j * 3 + 3);
          this.size[i] = this.size[j]; this.life[i] = this.life[j]; this.maxLife[i] = this.maxLife[j]; this.grav[i] = this.grav[j];
          this.drag[i] = this.drag[j]; this.grow[i] = this.grow[j]; this.baseA[i] = this.baseA[j];
        }
        i--; continue;
      }
      const k = i * 3, dr = Math.max(0, 1 - this.drag[i] * dt);
      this.vel[k] *= dr; this.vel[k + 1] = this.vel[k + 1] * dr - this.grav[i] * dt; this.vel[k + 2] *= dr;
      this.pos[k] += this.vel[k] * dt; this.pos[k + 1] += this.vel[k + 1] * dt; this.pos[k + 2] += this.vel[k + 2] * dt;
      this.size[i] += this.grow[i] * dt;
      const t = this.life[i] / this.maxLife[i];
      this.alpha[i] = this.baseA[i] * Math.min(1, t * 2.5) * Math.min(1, (1 - t) * 12 + 0.2);
    }
    this.geo.setDrawRange(0, this.count); this.points.visible = this.count > 0;
    for (const n of ['position', 'color', 'size', 'alpha']) (this.geo.getAttribute(n) as THREE.BufferAttribute).needsUpdate = true;
  }
}

// ---------- Sparks: motion-stretched additive line segments with floor bounce ----------
class SparkSystem {
  max = 1500; count = 0;
  p = new Float32Array(this.max * 3); v = new Float32Array(this.max * 3); c = new Float32Array(this.max * 3);
  life = new Float32Array(this.max); maxLife = new Float32Array(this.max); floor = new Float32Array(this.max);
  verts = new Float32Array(this.max * 6); cols = new Float32Array(this.max * 6);
  geo = new THREE.BufferGeometry(); lines: THREE.LineSegments;
  constructor() {
    this.geo.setAttribute('position', new THREE.BufferAttribute(this.verts, 3).setUsage(THREE.DynamicDrawUsage));
    this.geo.setAttribute('color', new THREE.BufferAttribute(this.cols, 3).setUsage(THREE.DynamicDrawUsage));
    this.lines = new THREE.LineSegments(this.geo, new THREE.LineBasicMaterial({ vertexColors: true, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, toneMapped: false }));
    this.lines.frustumCulled = false;
    this.lines.renderOrder = 11; this.lines.visible = false;
    this.lines.userData.treatAsOpaque = true;
  }
  spawn(p: THREE.Vector3, v: THREE.Vector3, col: THREE.Color, life: number, floorY: number) {
    let i = this.count;
    if (i >= this.max) i = Math.floor(Math.random() * this.max); else this.count++;
    this.p.set([p.x, p.y, p.z], i * 3); this.v.set([v.x, v.y, v.z], i * 3); this.c.set([col.r, col.g, col.b], i * 3);
    this.life[i] = life; this.maxLife[i] = life; this.floor[i] = floorY;
  }
  update(dt: number) {
    for (let i = 0; i < this.count; i++) {
      this.life[i] -= dt;
      if (this.life[i] <= 0) {
        const j = --this.count;
        if (i !== j) {
          this.p.copyWithin(i * 3, j * 3, j * 3 + 3); this.v.copyWithin(i * 3, j * 3, j * 3 + 3); this.c.copyWithin(i * 3, j * 3, j * 3 + 3);
          this.life[i] = this.life[j]; this.maxLife[i] = this.maxLife[j]; this.floor[i] = this.floor[j];
        }
        i--; continue;
      }
      const k = i * 3;
      this.v[k + 1] -= 18 * dt;
      this.p[k] += this.v[k] * dt; this.p[k + 1] += this.v[k + 1] * dt; this.p[k + 2] += this.v[k + 2] * dt;
      if (this.p[k + 1] < this.floor[i] && this.v[k + 1] < 0) { this.p[k + 1] = this.floor[i]; this.v[k + 1] *= -0.35; this.v[k] *= 0.6; this.v[k + 2] *= 0.6; }
      const t = this.life[i] / this.maxLife[i], b = t * t * 3;
      const o = i * 6, s = 0.022;
      this.verts[o] = this.p[k]; this.verts[o + 1] = this.p[k + 1]; this.verts[o + 2] = this.p[k + 2];
      this.verts[o + 3] = this.p[k] - this.v[k] * s; this.verts[o + 4] = this.p[k + 1] - this.v[k + 1] * s; this.verts[o + 5] = this.p[k + 2] - this.v[k + 2] * s;
      this.cols[o] = this.c[k] * b; this.cols[o + 1] = this.c[k + 1] * b; this.cols[o + 2] = this.c[k + 2] * b;
      this.cols[o + 3] = 0; this.cols[o + 4] = 0; this.cols[o + 5] = 0;
    }
    this.geo.setDrawRange(0, this.count * 2); this.lines.visible = this.count > 0;
    (this.geo.getAttribute('position') as THREE.BufferAttribute).needsUpdate = true;
    (this.geo.getAttribute('color') as THREE.BufferAttribute).needsUpdate = true;
  }
}

// ---------- Physical debris ----------
interface Wreck {
  root: THREE.Group; remaining: number; skins: THREE.SkinnedMesh[];
  /** Round everything left of it, so that a wreck behind you isn't drawn. */
  around: THREE.Sphere; box: THREE.Box3;
}
interface DebrisRender {
  wreck?: Wreck; shardMaterial?: THREE.Material;
}
interface Debris extends DebrisRender {
  mesh: THREE.Object3D; body: RAPIER.RigidBody | null; age: number; life: number;
  die: number; scale0: THREE.Vector3; size: THREE.Vector3;
  rest?: { center: THREE.Vector3; rotation: THREE.Quaternion; radius: number; time: number };
  /** out of the physics but not down yet: its speed and its tumble */
  fall?: { vel: THREE.Vector3; spin: THREE.Vector3 };
}

// ---------- Light pool ----------
interface PooledLight { light: THREE.PointLight; life: number; max: number; peak: number }

/** what a frozen robot's pieces are dusted with */
const RIME = new THREE.Color(0.72, 0.88, 1);
export class FX {
  glow = new PointSystem(3000, THREE.AdditiveBlending, 1.0);
  smoke = new PointSystem(1200, THREE.NormalBlending, 2.0);
  sparks = new SparkSystem();
  debris: Debris[] = [];
  lights: PooledLight[] = [];
  trauma = 0;
  fovPunch = 0;
  private decals: THREE.InstancedMesh;
  private decalIdx = 0;
  private decalPose = new THREE.Object3D();
  private decalTarget = new THREE.Vector3();
  private shardGeometry = new THREE.TetrahedronGeometry(1, 0);
  private shardBatches = new Map<THREE.Material, THREE.InstancedMesh>();
  private wrecks = new Set<Wreck>();
  iceMat = new THREE.MeshPhysicalMaterial({ color: 0xcfefff, roughness: 0.08, metalness: 0, transmission: 0, clearcoat: 1, emissive: 0x1a6f8a, emissiveIntensity: 0.6 });
  glassMat = new THREE.MeshPhysicalMaterial({ color: 0xbfe6ff, roughness: 0.04, metalness: 0, transparent: true, opacity: 0.45, clearcoat: 1 });

  constructor(public scene: THREE.Scene, public physics: Physics) {
    scene.add(this.glow.points, this.smoke.points, this.sparks.lines);
    for (let i = 0; i < 6; i++) {
      const light = new THREE.PointLight(0xffffff, 0, 12, 2);
      scene.add(light);
      this.lights.push({ light, life: 0, max: 1, peak: 0 });
    }
    // scorch decal texture
    const c = document.createElement('canvas'); c.width = c.height = 128;
    const x = c.getContext('2d')!;
    const g = x.createRadialGradient(64, 64, 4, 64, 64, 62);
    g.addColorStop(0, 'rgba(10,8,6,0.95)'); g.addColorStop(0.35, 'rgba(25,20,16,0.7)'); g.addColorStop(1, 'rgba(0,0,0,0)');
    x.fillStyle = g; x.fillRect(0, 0, 128, 128);
    for (let i = 0; i < 40; i++) { x.fillStyle = `rgba(0,0,0,${Math.random() * 0.4})`; x.beginPath(); x.arc(64 + rnd(-40, 40), 64 + rnd(-40, 40), rnd(1, 5), 0, 7); x.fill(); }
    const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
    const decalMat = new THREE.MeshStandardMaterial({
      map: tex, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4,
      roughness: 0.9, metalness: 0,
    });
    this.decals = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.32, 0.32), decalMat, DECAL_CAPACITY);
    this.decals.name = 'Impact scorch decals'; this.decals.userData.treatAsOpaque = true;
    this.decals.renderOrder = 2;
    this.decals.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.decals.count = 0;
    this.decals.visible = false;
    scene.add(this.decals);
    const points = this.shardGeometry.getAttribute('position');
    for (let i = 0; i < points.count; i++) {
      const x = points.getX(i), y = points.getY(i), z = points.getZ(i);
      points.setXYZ(i, x + 0.19 * y, y * (x > 0 ? 0.69 : 1.18), z + 0.29 * x);
    }
    this.shardGeometry.computeVertexNormals();
  }

  addTrauma(t: number) { this.trauma = Math.min(1, this.trauma + t); }

  flash(pos: THREE.Vector3, color: THREE.ColorRepresentation, intensity: number, dist: number, time: number) {
    let best = this.lights[0];
    for (const l of this.lights) if (l.life <= 0 || l.life / l.max < best.life / best.max) { best = l; if (l.life <= 0) break; }
    best.light.position.copy(pos); best.light.color.set(color); best.light.distance = dist;
    best.life = best.max = time; best.peak = intensity; best.light.intensity = intensity;
  }

  sparkBurst(p: THREE.Vector3, n: THREEVecLike, count: number, color: THREE.ColorRepresentation = 0xffb060, speed = 9) {
    const col = new THREE.Color(color), nn = new THREE.Vector3(n.x, n.y, n.z);
    for (let i = 0; i < count; i++) {
      _v.set(rnd(-1, 1), rnd(-1, 1), rnd(-1, 1)).normalize().add(nn).normalize().multiplyScalar(speed * rnd(0.3, 1.2));
      this.sparks.spawn(p, _v, col, rnd(0.25, 0.7), p.y - 3 < -50 ? -50 : this.floorBelow(p));
    }
  }
  private floorBelow(p: THREE.Vector3) {
    const h = this.physics.ray(p, new THREE.Vector3(0, -1, 0), 20, (0xffff << 16) | 1);
    return h ? h.point.y + 0.01 : p.y - 20;
  }

  impact(p: THREE.Vector3, n: THREE.Vector3, color: THREE.ColorRepresentation, big = false, decal = true) {
    this.sparkBurst(p, n, big ? 30 : 10, 0xffc080, big ? 12 : 8);
    const c = new THREE.Color(color);
    for (let i = 0; i < (big ? 10 : 4); i++) this.glow.spawn(p, _v.copy(n).multiplyScalar(rnd(0.5, 2)).add(new THREE.Vector3(rnd(-1, 1), rnd(-1, 1), rnd(-1, 1))), c, rnd(0.15, 0.35), rnd(0.08, 0.2), 0, 4);
    for (let i = 0; i < (big ? 6 : 2); i++) this.smoke.spawn(p.clone().addScaledVector(n, 0.1), _v.copy(n).multiplyScalar(rnd(0.3, 1)), new THREE.Color(0.25, 0.25, 0.27), rnd(0.2, 0.4), rnd(0.8, 1.6), -0.3, 1.5, 0.6, 0.35);
    this.flash(p.clone().addScaledVector(n, 0.3), color, big ? 40 : 8, big ? 10 : 5, big ? 0.18 : 0.07);
    if (decal) this.decal(p, n);
  }

  decal(p: THREE.Vector3, n: THREE.Vector3, scale = 1) {
    const pose = this.decalPose;
    pose.position.copy(p).addScaledVector(n, 0.012);
    pose.lookAt(this.decalTarget.copy(p).add(n));
    pose.rotateZ(Math.random() * 6.28);
    pose.scale.setScalar(scale * rnd(0.7, 1.3));
    pose.updateMatrix();
    this.decals.setMatrixAt(this.decalIdx, pose.matrix);
    this.decals.count = Math.max(this.decals.count, this.decalIdx + 1);
    this.decals.instanceMatrix.needsUpdate = true;
    this.decals.boundingSphere = null;
    this.decals.visible = true;
    this.decalIdx = (this.decalIdx + 1) % DECAL_CAPACITY;
  }

  /** Dust driven out along the floor by something heavy coming down. It knows the room: a puff that meets a wall or a solid
   *  guard rail stops against it, spreads along it and rolls up it, and never grows through to the other side. */
  groundBlast(at: THREE.Vector3, count: number, speed: number) {
    const DRAG = 3.2, from = at.clone().setY(at.y + 0.15), dir = new THREE.Vector3(), vel = new THREE.Vector3(), p = new THREE.Vector3(), side = new THREE.Vector3(), grey = new THREE.Color(0.3, 0.31, 0.33);
    const wall = (o: THREE.Vector3, d: THREE.Vector3) => this.physics.ray(o, d, 7, (0xffff << 16) | 1);
    for (let i = 0; i < count; i++) {
      const a = (i / count) * Math.PI * 2 + rnd(-0.1, 0.1), life = rnd(0.5, 1.1), go = (1 - Math.exp(-DRAG * life)) / DRAG; // m a puff drifts for each m/s
      dir.set(Math.cos(a), 0, Math.sin(a));
      const hit = wall(from, dir), free = hit?.dist ?? 99, out = Math.min(0.9, free * 0.45);
      let v = speed * rnd(0.6, 1), up = rnd(0.3, 1.4), size = rnd(0.3, 0.6), grow = 1.5;
      side.set(0, 0, 0);
      const fits = (room: number) => { size = Math.min(size, room); grow = Math.min(grow, Math.max(0, (room * 1.7 - size) / life)); }; // its width at the end, for this much room either side
      if (hit && out + v * go + (size + grow * life) / 2 > free) {
        fits(Math.max(0.12, Math.min(0.9, free * 0.4)));
        const kept = Math.max(0, free - out - (size + grow * life) / 2 - 0.04) / go, spare = Math.max(0, v - kept);
        v = Math.min(v, kept); up = Math.min(3.4, up + spare * 0.24);
        side.copy(dir).addScaledVector(hit.normal, -dir.dot(hit.normal)).setY(0);
        if (side.lengthSq() > 1e-4) { // the rest of it goes along the wall, as far as that is clear
          side.normalize();
          const along = (wall(p.copy(from).addScaledVector(dir, Math.max(0, free - 0.3)), side)?.dist ?? 99) - size;
          side.multiplyScalar(Math.min(spare * 0.45, Math.max(0, along) / go));
        }
      }
      this.smoke.spawn(p.copy(from).addScaledVector(dir, out), vel.copy(dir).multiplyScalar(v).add(side).setY(up), grey, size, life, -0.2, DRAG, grow, 0.2);
    }
  }

  explosion(p: THREE.Vector3, color: THREE.ColorRepresentation, radius: number) {
    const c = new THREE.Color(color);
    for (let i = 0; i < 40; i++) this.glow.spawn(p, _v.set(rnd(-1, 1), rnd(-1, 1), rnd(-1, 1)).normalize().multiplyScalar(rnd(2, 9) * radius / 3), c, rnd(0.4, 1.0), rnd(0.15, 0.45), 2, 3.5, -0.5);
    for (let i = 0; i < 18; i++) this.smoke.spawn(p, _v.set(rnd(-1, 1), rnd(-0.2, 1), rnd(-1, 1)).multiplyScalar(rnd(1, 3.5)), new THREE.Color(0.18, 0.18, 0.2), rnd(0.6, 1.4), rnd(1.5, 3), -0.4, 1.8, 1.2, 0.5);
    this.sparkBurst(p, { x: 0, y: 0.5, z: 0 }, 50, 0xffd090, 14);
    this.flash(p, color, 140, radius * 4, 0.35);
    this.addTrauma(0.35);
  }

  frostCloud(p: THREE.Vector3, radius: number) {
    const c = new THREE.Color(0.7, 0.92, 1);
    for (let i = 0; i < 70; i++) {
      _v.set(rnd(-1, 1), rnd(-0.3, 1), rnd(-1, 1)).normalize().multiplyScalar(rnd(1, 6) * radius / 4);
      this.smoke.spawn(p, _v, new THREE.Color(0.75, 0.88, 0.95), rnd(0.5, 1.2), rnd(1.0, 2.2), -0.2, 2.2, 0.8, 0.22);
    }
    for (let i = 0; i < 60; i++) this.glow.spawn(p, _v.set(rnd(-1, 1), rnd(-1, 1), rnd(-1, 1)).normalize().multiplyScalar(rnd(2, 8)), c, rnd(0.05, 0.14), rnd(0.6, 1.6), 1, 1.2);
    this.flash(p, 0x7fe8ff, 90, radius * 3.5, 0.4);
    this.addTrauma(0.25);
  }

  /**
   * Dead machinery must not keep glowing: every material on a wreck becomes 'scrap' — dull, darker, no energy shader —
   * that starts ember-hot where it tore and cools to black in a couple of seconds.
   */
  private cooling: { mat: THREE.MeshStandardMaterial; t: number; max: number; k: number }[] = [];
  private scrapify(src: THREE.Material | THREE.Material[], cache: Map<THREE.Material, THREE.Material>, cold = false): THREE.Material {
    const m0 = Array.isArray(src) ? src[0] : src;
    if (m0 === this.iceMat || m0 === this.glassMat) return m0;
    let out = cache.get(m0);
    if (out) return out;
    const sm = m0 as THREE.MeshStandardMaterial;
    const base = sm.color ? sm.color.clone() : new THREE.Color(0.2, 0.2, 0.22);
    // painted armour is never a lamp, even mid hit-flash
    const glowing = !sm.map && (sm.emissiveIntensity ?? 0) > 0.05 && sm.emissive && sm.emissive.getHex() !== 0 || (m0 as THREE.MeshBasicMaterial).isMeshBasicMaterial;
    if (glowing) base.setRGB(0.05, 0.05, 0.055); // burnt-out lights and cells go dark
    // What has no picture on it is lamps, cells and dark joints: one scrap for all of a wreck's, one draw less for each wreck.
    const plain = !cold && !sm.map && !sm.normalMap && !sm.roughnessMap ? [...cache.values()].find((m) => m.userData.plain) : undefined;
    if (plain) { cache.set(m0, plain); return plain; }
    const mat = new THREE.MeshStandardMaterial({
      color: cold && !glowing ? base.multiplyScalar(0.8).lerp(RIME, 0.45) : base.multiplyScalar(0.55), map: sm.map ?? null, normalMap: sm.normalMap ?? null, roughnessMap: sm.roughnessMap ?? null,
      roughness: Math.min(1, (sm.roughness ?? 0.6) + 0.25), metalness: sm.metalness ?? 0.6,
      // heat shows through the paint, seams and lettering and all
      emissive: new THREE.Color(0xff4a10), emissiveIntensity: 0, emissiveMap: sm.map ?? null,
    });
    if (!cold) this.cooling.push({ mat, t: 0, max: rnd(1.6, 2.8), k: glowing ? 1.2 : 1.1 });
    mat.userData.plain = !mat.map && !mat.normalMap && !mat.roughnessMap;
    cache.set(m0, mat); out = mat;
    return out;
  }

  /** Turn an object hierarchy's meshes into flying physical debris. `only`: just the pieces on these bones, and the rest
   *  stays as it is (the caller hides what came off, by scaling its bones to nothing). */
  breakApart(root: THREE.Object3D, origin: THREE.Vector3, force: number, extraMat?: THREE.Material, only?: (bone: THREE.Object3D) => boolean) {
    root.updateMatrixWorld(true);
    const meshes: THREE.Mesh[] = [];
    root.traverse((o) => { if ((o as THREE.Mesh).isMesh && !o.userData.noDebris) meshes.push(o as THREE.Mesh); });
    const cache = new Map<THREE.Material, THREE.Material>();
    // skinned models come apart at their joints: one chunk per bone
    const pieces: { geo: THREE.BufferGeometry; matrix: THREE.Matrix4; mat: THREE.Material | THREE.Material[]; owned?: boolean; quiet?: boolean }[] = [];
    for (const m of meshes) {
      if ((m as THREE.SkinnedMesh).isSkinnedMesh) {
        for (const p of splitSkinned(m as THREE.SkinnedMesh)) if (Math.abs(p.matrix.determinant()) > 1e-9 && (!only || only(p.bone))) pieces.push({ ...p, mat: m.material, owned: true, quiet: m.userData.noShadow });
      }
      else if (!only || only(m.parent!)) pieces.push({ geo: m.geometry, matrix: m.matrixWorld, mat: m.material });
    }
    if (only && pieces.length === 0) return;
    const wreck: Wreck | undefined = pieces.length > 1
      ? { root: new THREE.Group(), remaining: pieces.length, skins: [], around: new THREE.Sphere(), box: new THREE.Box3() } : undefined;
    const materials = new Set<THREE.Material>(), casting = new Set<THREE.Material>();
    const fragments = pieces.map((m) => {
      // some pieces turn wholly to ice; a big plate never does (2 m of it was one flat teal slab), it only goes cold
      if (!m.geo.boundingSphere) m.geo.computeBoundingSphere();
      const small = m.geo.boundingSphere!.radius * m.matrix.getMaxScaleOnAxis() < 0.5;
      const clone = new THREE.Mesh(m.geo, extraMat && small && Math.random() < 0.35 ? extraMat : this.scrapify(m.mat, cache, extraMat === this.iceMat));
      const pose = wreck ? new THREE.Object3D().add(clone) : clone;
      m.matrix.decompose(pose.position, pose.quaternion, pose.scale);
      if (!m.geo.boundingBox) m.geo.computeBoundingBox();
      if (wreck) {
        // The old pivot is often a shoulder or a knee. Centre the body on the
        // actual fragment, compensating in the child before binding the wreck.
        const center = m.geo.boundingBox!.getCenter(new THREE.Vector3());
        clone.position.copy(center).negate();
        pose.position.add(center.multiply(pose.scale).applyQuaternion(pose.quaternion));
        wreck.root.add(pose);
      } else clone.castShadow = true;
      materials.add(clone.material);
      if (!m.quiet) casting.add(clone.material);
      const size = m.geo.boundingBox!.getSize(new THREE.Vector3()).multiply(pose.scale);
      const dir = pose.position.clone().sub(origin); dir.y = Math.abs(dir.y) + 0.4; dir.normalize();
      return { pose, size, velocity: dir.multiplyScalar(force * rnd(0.6, 1.3)), life: rnd(13, 19) };
    });
    if (wreck) {
      // Each physics body moves one rigid bone; wrecks retain their actual shell pieces and textures.
      wreck.root.name = 'Robot wreck';
      wreck.skins = skinify(wreck.root, materials);
      // A lamp draws every caster up to six times. With several wrecks down at once, each casts from its largest shell only.
      const casts = wreck.skins.filter((skin) => casting.has(skin.material as THREE.Material)).sort((p, q) => q.geometry.getAttribute('position').count - p.geometry.getAttribute('position').count);
      if (this.wrecks.size > 1) casts.length = Math.min(casts.length, 1);
      for (const skin of wreck.skins) { skin.boundingSphere = wreck.around; skin.castShadow = casts.includes(skin); skin.receiveShadow = skin.userData.shadowSet = true; }
      for (const m of pieces) if (m.owned) m.geo.dispose();
      this.scene.add(wreck.root);
      this.wrecks.add(wreck);
    }
    for (const { pose, size, velocity, life } of fragments) this.addDebris(pose, size, velocity, life, undefined, { wreck });
    if (wreck) this.boundWrecks();
    if (!only) root.removeFromParent();
  }

  private shardBatch(use: THREE.Material) {
    if (this.shardBatches.has(use)) return;
    const batch = new THREE.InstancedMesh(this.shardGeometry, use, DEBRIS_CAPACITY);
    batch.name = 'Impact shards';
    batch.count = 0;
    batch.frustumCulled = false;
    batch.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.shardBatches.set(use, batch);
    this.scene.add(batch);
  }

  /** While the level loads: have what these leave when they break in the scene, unseen, so that its shaders are ready
   *  before the first one does. It stays there: three.js drops a shader with the last material that uses it. */
  rehearse(roots: readonly THREE.Object3D[]) {
    this.shardBatch(this.iceMat); this.shardBatch(this.glassMat);
    const cache = new Map<THREE.Material, THREE.Material>(), kinds = new Map<string, THREE.Material>(), set = new THREE.Group();
    for (const root of roots) root.traverse((o) => {
      const m = o as THREE.Mesh; if (!m.isMesh || m.userData.noDebris) return;
      const scrap = this.scrapify(m.material, cache, true) as THREE.MeshStandardMaterial;
      if (scrap !== this.iceMat && scrap !== this.glassMat) kinds.set(`${!!scrap.map} ${!!scrap.normalMap} ${!!scrap.roughnessMap}`, scrap);
    });
    const kept = new Set(kinds.values()).add(this.iceMat); // (frozen ones break into ice)
    for (const scrap of kept) for (let i = 0; i < 2; i++) set.add(new THREE.Object3D().add(new THREE.Mesh(this.shardGeometry, scrap))); // (one piece alone isn't made into a skin)
    for (const skin of skinify(set, kept)) skin.receiveShadow = true;
    for (const scrap of cache.values()) if (!kept.has(scrap) && scrap !== this.iceMat && scrap !== this.glassMat) scrap.dispose();
    set.name = 'Wreck rehearsal'; set.visible = false; this.scene.add(set);
  }

  shards(p: THREE.Vector3, count: number, mat: THREE.Material, scale: number, force: number, spread = 1) {
    const cache = new Map<THREE.Material, THREE.Material>();
    const sm = mat as THREE.MeshStandardMaterial, hot = sm.emissiveIntensity > 0.05 && mat !== this.iceMat && mat !== this.glassMat;
    const use = hot ? this.scrapify(mat, cache) : mat; // glowing fragments (e.g. boss shield segments) cool too
    const life = mat === this.iceMat || mat === this.glassMat ? [6, 10] : [10, 16];
    this.shardBatch(use);
    for (let i = 0; i < count; i++) {
      const m = new THREE.Object3D();
      const s = scale * rnd(0.35, 1.1);
      m.scale.set(s * rnd(0.58, 1.2), s * rnd(0.65, 1.48), s * rnd(0.52, 1.19));
      m.position.set(p.x + rnd(-0.4, 0.4) * spread, p.y + rnd(-0.5, 0.5) * spread, p.z + rnd(-0.4, 0.4) * spread);
      m.rotation.set(rnd(0, 6), rnd(0, 6), rnd(0, 6));
      const v = new THREE.Vector3(rnd(-1, 1), rnd(-0.1, 1.2), rnd(-1, 1)).normalize().multiplyScalar(force * rnd(0.4, 1.3));
      this.addDebris(m, m.scale.clone().multiplyScalar(1.2), v, rnd(life[0], life[1]), undefined, { shardMaterial: use });
    }
    this.syncShards();
  }

  /** spin: angular velocity (default a random tumble, right for scrap; heavy things want a slow, deliberate one) */
  addDebris(mesh: THREE.Object3D, size: THREE.Vector3, vel: THREE.Vector3, life = 15, spin?: THREE.Vector3,
    render: DebrisRender = {}) {
    if (!render.shardMaterial && !render.wreck) this.scene.add(mesh);
    const body = this.tumbling(mesh, size, vel, spin ?? new THREE.Vector3(rnd(-12, 12), rnd(-12, 12), rnd(-12, 12)), !!render.wreck);
    const rest = render.wreck ? {
      center: mesh.position.clone(), rotation: mesh.quaternion.clone(), radius: Math.max(0.05, size.length() / 2), time: 0,
    } : undefined;
    this.debris.push({ mesh, body, age: 0, life, die: -1, scale0: mesh.scale.clone(), size: size.clone(), rest, ...render });
    // budget: the oldest shard leaves the physics (a piece of a wreck only if there is no shard), the oldest piece of all is removed
    let active = 0, shard: Debris | undefined, piece: Debris | undefined;
    for (const d of this.debris) if (d.body) { active++; if (d.shardMaterial) shard ??= d; else piece ??= d; }
    if (active > DEBRIS_BODIES) this.letFall((shard ?? piece)!);
    if (this.debris.length > DEBRIS_CAPACITY) this.discardDebris(this.debris.shift()!);
  }
  private tumbling(mesh: THREE.Object3D, size: THREE.Vector3, vel: THREE.Vector3, spin: THREE.Vector3, wreck: boolean) {
    const bd = RAPIER.RigidBodyDesc.dynamic()
      .setTranslation(mesh.position.x, mesh.position.y, mesh.position.z)
      .setRotation({ x: mesh.quaternion.x, y: mesh.quaternion.y, z: mesh.quaternion.z, w: mesh.quaternion.w })
      .setLinvel(vel.x, vel.y, vel.z).setAngvel(spin)
      .setLinearDamping(0.1).setAngularDamping(0.4).setCcdEnabled(wreck || vel.length() > 12);
    const body = this.physics.world.createRigidBody(bd);
    this.physics.world.createCollider(RAPIER.ColliderDesc.cuboid(Math.max(0.03, size.x / 2), Math.max(0.03, size.y / 2), Math.max(0.03, size.z / 2))
      .setCollisionGroups(G_DEBRIS).setRestitution(0.25).setFriction(0.8).setDensity(2), body);
    return body;
  }
  /** The floor in `box` has gone: wreckage that had come to rest there falls with it. */
  dropDebris(box: THREE.Box3) {
    for (const d of this.debris) if (!d.body && !d.fall && d.die < 0 && d.mesh.visible && box.containsPoint(d.mesh.position)) {
      d.body = this.tumbling(d.mesh, d.size, new THREE.Vector3(rnd(-0.6, 0.6), rnd(0, 1.5), rnd(-0.6, 0.6)), new THREE.Vector3(rnd(-3, 3), rnd(-3, 3), rnd(-3, 3)), !!d.wreck);
      d.age = Math.min(d.age, 8);
      if (d.rest) { d.rest.center.copy(d.mesh.position); d.rest.time = 0; }
    }
  }
  // Contact impulses can keep reversing a resting fragment's velocity forever.
  // Compare to one pose over a whole interval so slides, falls and rolls keep going.
  private settled(d: Debris, dt: number) {
    const rest = d.rest;
    if (!rest) return false;
    const k = T.motion.wreck, { position, quaternion } = d.mesh;
    if (rest.center.distanceToSquared(position) > k.drift ** 2) {
      rest.center.copy(position); rest.rotation.copy(quaternion); rest.time = 0;
      return false;
    }
    rest.time += dt;
    // A sliver caught in a seam may chatter in place without ever sleeping.
    // Give it longer to tip, then retire it if the centre still hasn't travelled.
    return rest.time >= k.settleTime && (rest.radius * rest.rotation.angleTo(quaternion) < k.rock
      || rest.time >= k.settleTime * 2);
  }
  private freezeDebris(d: Debris) { if (d.body) { this.physics.world.removeRigidBody(d.body); d.body = null; } }

  /**
   * Takes a piece out of the physics wherever it is, and lets it come down by itself. One big burst goes over the budget
   * in the frame it happens: Bulwark Prime's last left 90 shards of ice hanging where he had stood.
   */
  private letFall(d: Debris) {
    if (!d.body) return;
    const v = d.body.linvel(), w = d.body.angvel();
    d.fall = { vel: new THREE.Vector3(v.x, v.y, v.z), spin: new THREE.Vector3(w.x, w.y, w.z) };
    this.freezeDebris(d);
  }
  /** how far the piece's box reaches from its middle along `dir` */
  private reach(d: Debris, dir: THREE.Vector3) {
    _local.copy(dir).applyQuaternion(_turn.copy(d.mesh.quaternion).invert());
    return (Math.abs(_local.x) * d.size.x + Math.abs(_local.y) * d.size.y + Math.abs(_local.z) * d.size.z) / 2;
  }
  /** one step of that: a thrown path and a bounce off whatever it meets, until it lies on something */
  private fall(d: Debris, dt: number) {
    const { vel, spin } = d.fall!, p = d.mesh.position;
    vel.y += this.physics.world.gravity.y * dt;
    const speed = vel.length(), dir = _v.copy(vel).divideScalar(Math.max(speed, 1e-6)), reach = this.reach(d, dir);
    const hit = this.physics.ray(p, dir, speed * dt + reach, Q_WORLD);
    if (!hit) {
      p.addScaledVector(vel, dt);
      const turn = spin.length();
      if (turn > 1e-3) d.mesh.quaternion.premultiply(_turn.setFromAxisAngle(_local.copy(spin).divideScalar(turn), turn * dt));
      return;
    }
    p.addScaledVector(dir, Math.max(0, hit.dist - reach));
    const into = vel.dot(hit.normal);
    vel.addScaledVector(hit.normal, -1.25 * into).multiplyScalar(0.6); spin.multiplyScalar(0.5);
    // lying on something, or inside it (a ray that starts in a solid has no way out to offer)
    if ((hit.normal.y > 0.5 && vel.y < 1) || hit.dist < 1e-4) d.fall = undefined;
  }

  private discardDebris(d: Debris) {
    this.freezeDebris(d);
    if (d.wreck) {
      d.mesh.scale.setScalar(0);
      d.mesh.updateMatrixWorld(true);
      if (--d.wreck.remaining === 0) {
        d.wreck.root.removeFromParent();
        for (const skin of d.wreck.skins) skin.geometry.dispose();
        d.wreck.skins[0]?.skeleton.dispose();
        this.wrecks.delete(d.wreck);
      }
    }
    d.mesh.removeFromParent();
  }

  private syncShards() {
    for (const batch of this.shardBatches.values()) batch.count = 0;
    for (const { mesh, shardMaterial } of this.debris) {
      if (!shardMaterial || !mesh.visible) continue;
      const batch = this.shardBatches.get(shardMaterial)!;
      mesh.updateMatrix();
      batch.setMatrixAt(batch.count++, mesh.matrix);
    }
    for (const [material, batch] of this.shardBatches) {
      if (batch.count > 0) batch.instanceMatrix.needsUpdate = true;
      else {
        batch.removeFromParent();
        batch.dispose();
        this.shardBatches.delete(material);
      }
    }
  }

  private boundWrecks() {
    for (const w of this.wrecks) w.box.makeEmpty();
    for (const d of this.debris) d.wreck?.box.expandByPoint(d.mesh.position);
    // (a piece's own reach, past its middle)
    for (const w of this.wrecks) w.box.expandByScalar(1).getBoundingSphere(w.around);
  }

  /** `held`: a hitstop, when the physics isn't stepping. Debris waits with it, still hot: a wreck that hangs in the air
   *  because the world does hasn't settled, and must not be frozen where it broke. */
  update(dt: number, camera: THREE.Camera, held = false) {
    this.glow.update(dt); this.smoke.update(dt); this.sparks.update(dt);
    for (const l of this.lights) {
      if (l.life > 0) { l.life -= dt; const t = Math.max(0, l.life / l.max); l.light.intensity = l.peak * t * t; }
      else l.light.intensity = 0;
    }
    const moved = held ? 0 : dt;
    // wrecks cool from ember-orange to black
    for (let i = this.cooling.length - 1; i >= 0; i--) {
      const c = this.cooling[i]; c.t += moved;
      const k = Math.max(0, 1 - c.t / c.max);
      c.mat.emissiveIntensity = k * k * c.k;
      c.mat.emissive.setRGB(1, 0.18 + 0.25 * k, 0.03 * k);
      if (k <= 0) { c.mat.emissiveIntensity = 0; this.cooling.splice(i, 1); }
    }
    for (let i = this.debris.length - 1; i >= 0; i--) {
      const d = this.debris[i];
      d.age += moved;
      if (d.body) {
        const t = d.body.translation(), r = d.body.rotation();
        d.mesh.position.set(t.x, t.y, t.z); d.mesh.quaternion.set(r.x, r.y, r.z, r.w);
        if (t.y < -60) { this.discardDebris(d); this.debris.splice(i, 1); continue; }
        else if (d.body.isSleeping() || this.settled(d, moved)) this.freezeDebris(d);
        else if (d.age > 10) this.letFall(d);
      } else if (d.fall && moved > 0) {
        this.fall(d, moved);
        if (d.mesh.position.y < -60) { this.discardDebris(d); this.debris.splice(i, 1); continue; }
      }
      // end of life: crumble — shrink and sink with a last ember and a wisp of smoke, then go
      if (d.die < 0 && d.age > d.life) {
        d.die = 0;
        this.letFall(d);
        if (d.mesh.visible) {
          const p = d.mesh.position;
          if (Math.random() < 0.5) this.sparks.spawn(p, new THREE.Vector3(rnd(-0.5, 0.5), rnd(0.5, 1.5), rnd(-0.5, 0.5)), new THREE.Color(1, 0.45, 0.15), rnd(0.3, 0.6), p.y - 0.2);
          this.smoke.spawn(p, new THREE.Vector3(0, 0.4, 0), new THREE.Color(0.2, 0.19, 0.18), Math.min(0.6, d.scale0.x * 0.8 + 0.05), rnd(0.8, 1.4), -0.3, 1, 0.3, 0.25);
        }
      }
      if (d.die >= 0) {
        d.die += moved;
        const k = Math.max(0, 1 - d.die / 1.1);
        d.mesh.scale.copy(d.scale0).multiplyScalar(k); d.mesh.position.y -= moved * 0.06;
        if (k <= 0) { this.discardDebris(d); this.debris.splice(i, 1); }
      }
    }
    if (this.wrecks.size) this.boundWrecks();
    if (this.shardBatches.size) this.syncShards();
    this.trauma = Math.max(0, this.trauma - dt * 1.6);
    this.fovPunch *= Math.max(0, 1 - dt * 8);
    void camera;
  }

  dispose() {
    this.shardGeometry.dispose();
    for (const wreck of this.wrecks) wreck.skins[0]?.skeleton.dispose();
  }
}
type THREEVecLike = { x: number; y: number; z: number };
