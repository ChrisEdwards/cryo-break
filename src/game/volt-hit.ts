// What the Volt Lance does where it lands. Chris: "it always looks like you miss." So every hit is unmistakable from across a
// hall: a white star and a shock ring at the point, lightning that crawls over what was struck (and rides along with a robot),
// and a hot mark that cools. Drawn in three calls however many hits are live.
import * as THREE from 'three';
import { T } from '../tuning';
import type { Enemy } from './enemies';
import type { Game } from './game';

const HITS = 8, BOLTS = 9, JOINTS = 6, SEGMENTS = HITS * BOLTS * JOINTS;
const rnd = (a: number, b: number) => a + Math.random() * (b - a);
const UP = new THREE.Vector3(0, 1, 0), HIDDEN = new THREE.Matrix4().makeScale(0, 0, 0);
interface Hit { at: THREE.Vector3; n: THREE.Vector3; on: Enemy | null; offset: THREE.Vector3; age: number; redraw: number; size: number }

/** a soft ring, or a hot spot with a star through it */
function sprite(kind: 'ring' | 'star') {
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const x = c.getContext('2d')!; x.translate(64, 64);
  const g = x.createRadialGradient(0, 0, 0, 0, 0, 63);
  if (kind === 'ring') { g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(0.72, 'rgba(255,255,255,0.05)'); g.addColorStop(0.88, 'rgba(255,255,255,1)'); g.addColorStop(1, 'rgba(255,255,255,0)'); }
  else { g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.16, 'rgba(255,255,255,.8)'); g.addColorStop(0.45, 'rgba(255,255,255,.12)'); g.addColorStop(1, 'rgba(255,255,255,0)'); }
  x.fillStyle = g; x.fillRect(-64, -64, 128, 128);
  if (kind === 'star') for (let i = 0; i < 6; i++) {
    x.rotate(Math.PI / 6 + (i % 2) * 0.17); const l = i % 2 ? 36 : 62;
    x.fillStyle = 'rgba(255,255,255,.75)'; x.beginPath(); x.moveTo(-l, 0); x.lineTo(0, -2.6); x.lineTo(l, 0); x.lineTo(0, 2.6); x.fill();
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

export class VoltHits {
  private hits: Hit[] = [];
  private arcs: THREE.InstancedMesh; private rings: THREE.InstancedMesh; private stars: THREE.InstancedMesh;
  private pose = new THREE.Object3D(); private tint = new THREE.Color();
  private a = new THREE.Vector3(); private b = new THREE.Vector3(); private u = new THREE.Vector3(); private v = new THREE.Vector3();
  constructor(private g: Game) {
    const mat = (map?: THREE.Texture) => new THREE.MeshBasicMaterial({ map, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, side: THREE.DoubleSide });
    const make = (geo: THREE.BufferGeometry, m: THREE.Material, n: number, name: string) => {
      const mesh = new THREE.InstancedMesh(geo, m, n); mesh.name = name; mesh.frustumCulled = false; mesh.userData.noShadow = true;
      for (let i = 0; i < n; i++) { mesh.setMatrixAt(i, HIDDEN); mesh.setColorAt(i, this.tint.setRGB(1, 1, 1)); }
      mesh.visible = false; g.scene.add(mesh); return mesh;
    };
    this.arcs = make(new THREE.CylinderGeometry(1, 1, 1, 5, 1, true), mat(), SEGMENTS, 'Volt arcs');
    this.rings = make(new THREE.PlaneGeometry(2, 2), mat(sprite('ring')), HITS, 'Volt rings');
    this.stars = make(new THREE.PlaneGeometry(2, 2), mat(sprite('star')), HITS * 2, 'Volt stars');
  }

  /** `on`: the robot it went into, if any */
  hit(at: THREE.Vector3, n: THREE.Vector3, on: Enemy | null) {
    const { g } = this, K = T.voltHit;
    if (this.hits.length === HITS) this.hits.shift();
    const size = on ? THREE.MathUtils.clamp(on.radius * 1.5, 0.9, 2.6) : 1.25;
    this.hits.push({ at: at.clone().addScaledVector(n, 0.06), n: n.clone(), on, offset: on ? at.clone().sub(on.pos) : new THREE.Vector3(), age: 0, redraw: 0, size });
    g.fx.flash(at.clone().addScaledVector(n, 0.5), 0xa8e6ff, on ? 190 : 130, 17, 0.26);
    g.fx.sparkBurst(at, n, on ? 46 : 34, 0xc8f0ff, 15);
    g.fx.sparkBurst(at, n, 14, 0xffb35c, 9);
    for (let i = 0; i < 16; i++) g.fx.glow.spawn(at, this.a.copy(n).multiplyScalar(rnd(1, 5)).add(this.b.set(rnd(-4, 4), rnd(-3, 4), rnd(-4, 4))), this.tint.setRGB(1.4, 2.6, 3.4), rnd(0.06, 0.2), rnd(0.2, 0.55), 5, 2);
    for (let i = 0; i < 5; i++) g.fx.smoke.spawn(at, this.a.copy(n).multiplyScalar(rnd(0.4, 1.6)).add(this.b.set(rnd(-0.4, 0.4), rnd(0.2, 0.9), rnd(-0.4, 0.4))), this.tint.setRGB(0.24, 0.27, 0.32), 0.25, rnd(0.8, 1.6), -0.4, 1.6, 1, 0.3);
    if (!on) g.fx.decal(at, n, 2.6);
    g.fx.addTrauma(on ? K.trauma : K.trauma * 0.5);
    if (on) g.hitstop(K.stop);
  }

  update(dt: number) {
    const K = T.voltHit, { pose } = this;
    this.hits = this.hits.filter((h) => (h.age += dt) < K.mark);
    const live = this.hits.length > 0;
    this.arcs.visible = this.rings.visible = this.stars.visible = live;
    if (!live) return;
    const eye = this.g.player.eye();
    for (let i = 0; i < HITS; i++) {
      const h = this.hits[i];
      if (!h) {
        this.rings.setMatrixAt(i, HIDDEN); this.stars.setMatrixAt(i * 2, HIDDEN); this.stars.setMatrixAt(i * 2 + 1, HIDDEN);
        for (let k = i * BOLTS * JOINTS; k < (i + 1) * BOLTS * JOINTS; k++) this.arcs.setMatrixAt(k, HIDDEN);
        continue;
      }
      // it rides on a robot while the robot stands; a wreck leaves it where it was
      if (h.on && !h.on.dead) h.at.copy(h.on.pos).add(h.offset).addScaledVector(h.n, 0.06);
      // the shock ring: out fast along the surface, or facing you round a robot
      const r = Math.min(1, h.age / K.ring);
      pose.position.copy(h.at); pose.scale.setScalar(r < 1 ? 0.2 + h.size * 1.9 * (1 - (1 - r) ** 3) : 0);
      pose.lookAt(h.on ? eye : this.a.copy(h.at).add(h.n)); pose.updateMatrix();
      this.rings.setMatrixAt(i, pose.matrix); this.rings.setColorAt(i, this.tint.setRGB(1.2, 3.2, 4.6).multiplyScalar((1 - r) ** 1.4));
      // the star, facing you, and the hot mark it leaves on the surface
      const s = Math.min(1, h.age / K.star), m = h.age / K.mark;
      pose.scale.setScalar(s < 1 ? h.size * (1.25 - 0.65 * s) : 0); pose.lookAt(eye); pose.rotateZ(h.at.x * 7); pose.updateMatrix();
      this.stars.setMatrixAt(i * 2, pose.matrix); this.stars.setColorAt(i * 2, this.tint.setRGB(4.5, 7, 9).multiplyScalar((1 - s) ** 1.5));
      pose.scale.setScalar(h.on ? 0.24 : 0.36); pose.lookAt(this.a.copy(h.at).add(h.n)); pose.updateMatrix();
      this.stars.setMatrixAt(i * 2 + 1, pose.matrix); this.stars.setColorAt(i * 2 + 1, this.tint.setRGB(5 * (1 - m) ** 1.5, 2.6 * (1 - m) ** 3, 1.6 * (1 - m) ** 7));
      if ((h.redraw -= dt) > 0) continue;
      h.redraw = K.flicker;
      this.crawl(i, h);
    }
    for (const mesh of [this.arcs, this.rings, this.stars]) { mesh.instanceMatrix.needsUpdate = true; mesh.instanceColor!.needsUpdate = true; }
  }

  /** new lightning: forked, jagged, thinning out as it goes, and fewer each time */
  private crawl(i: number, h: Hit) {
    const { a, b, u, v, pose } = this, left = 1 - h.age / T.voltHit.arcs;
    this.away = Math.min(30, h.at.distanceTo(this.g.player.eye()));
    u.copy(Math.abs(h.n.y) < 0.9 ? UP : this.a.set(1, 0, 0)).cross(h.n).normalize(); v.crossVectors(h.n, u);
    for (let j = 0; j < BOLTS; j++) {
      const on = Math.random() < left * 1.25, turn = (j / BOLTS) * Math.PI * 2 + rnd(-0.4, 0.4), long = h.size * rnd(0.9, 2.1) * (0.45 + 0.55 * Math.max(0, left));
      a.copy(h.at);
      for (let k = 0; k < JOINTS; k++) {
        const id = (i * BOLTS + j) * JOINTS + k;
        if (!on) { this.arcs.setMatrixAt(id, HIDDEN); continue; }
        const f = (k + 1) / JOINTS, bend = turn + rnd(-0.5, 0.5);
        // along a wall it hugs the surface; round a robot it wraps back over the body
        b.copy(h.at).addScaledVector(u, Math.cos(bend) * long * f).addScaledVector(v, Math.sin(bend) * long * f).addScaledVector(h.n, h.on ? rnd(0.05, 0.3) - h.size * 0.8 * f * f : rnd(0.02, 0.16));
        pose.position.copy(a).add(b).multiplyScalar(0.5); pose.quaternion.setFromUnitVectors(UP, this.dir.copy(b).sub(a).normalize());
        const thick = (0.02 + 0.0032 * this.away) * (1.25 - f); pose.scale.set(thick, a.distanceTo(b), thick); pose.updateMatrix();
        this.arcs.setMatrixAt(id, pose.matrix); this.arcs.setColorAt(id, this.tint.setRGB(3, 7, 11).multiplyScalar(rnd(0.5, 1.3) * (1.1 - 0.6 * f)));
        a.copy(b);
      }
    }
  }
  private dir = new THREE.Vector3(); private away = 0; // m to the player: distant lightning is drawn thicker, so it still reads
}
