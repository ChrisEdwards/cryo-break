// How an Eel's body moves, with no game attached: the showroom and the tests drive it too.
//   on the floor  every link follows the exact line the head took, so nothing slides sideways: real lateral undulation
//   raised        the front links leave that line as one jointed neck, built outward from the last link still on the floor.
//                 Rearing and striking only turn the neck's joints, so the links never stretch apart
//   limp          the floor has gone and nothing holds it: a chain that drops, whips, rolls over and piles up (`limp`)
//   in a bore     the wheel arms swing out and brace on the wall, and the body turns slowly round its own axis
import * as THREE from 'three';
import { EEL, type EelRig } from '../render/robots-hydro';

type V = THREE.Vector3;
const UP = new THREE.Vector3(0, 1, 0);
const N = EEL.links;
/** links that can leave the floor. The one behind them carries the load */
export const NECK = 6;
/** pitch of each neck joint when reared, nose first: an S that folds back over the body, then levels the head at you */
const REAR = [-0.12, 0.62, 1.3, 1.72, 1.42, 0.72];
/** how much of the turn toward the target each joint takes */
const TWIST = [1, 0.96, 0.84, 0.64, 0.4, 0.18];
/** as far as a boot lets two links fold, in radians */
const BEND = 1.15;
const STEP = 0.05;
/** the size of a link that has come off. Never zero: a zero-length normal is NaN, and bloom spreads one NaN pixel over the whole screen */
export const GONE = 1e-4;
const clamp = THREE.MathUtils.clamp, smooth = THREE.MathUtils.smoothstep;
const ease = (rate: number, dt: number) => 1 - Math.exp(-rate * dt);

/** The line the head has taken, as points a few centimetres apart, newest last. */
export class Trail {
  private pts: V[] = [];
  private head = new THREE.Vector3();
  constructor(private keep: number) {}
  /** start again with this line, tail first */
  seed(points: V[]) {
    this.pts = [];
    this.head.copy(points[points.length - 1]!);
    for (let i = 1; i < points.length; i++) {
      const a = points[i - 1]!, b = points[i]!, n = Math.max(1, Math.round(a.distanceTo(b) / STEP));
      for (let k = 0; k < n; k++) this.pts.push(a.clone().lerp(b, k / n));
    }
    this.pts.push(this.head.clone());
  }
  advance(p: V) {
    this.head.copy(p);
    const last = this.pts[this.pts.length - 1];
    if (last && last.distanceToSquared(p) < STEP * STEP) return;
    this.pts.push(p.clone());
    const most = Math.ceil(this.keep / STEP) + 20;
    if (this.pts.length > most * 1.5) this.pts.splice(0, this.pts.length - most);
  }
  /** `out[i]` = the point `marks[i]` metres back along the line. Past its end the line carries on straight */
  sample(marks: number[], out: V[]) {
    let from = this.head, i = this.pts.length - 1, run = 0;
    for (let k = 0; k < marks.length; k++) {
      const want = marks[k]!;
      for (;;) {
        if (i < 0) {
          const n = this.pts.length, far = n > 4 ? this.pts[4]! : this.head;
          _d.copy(from).sub(far);
          if (_d.lengthSq() < 1e-8) _d.set(0, 0, 1);
          out[k]!.copy(from).addScaledVector(_d.normalize(), want - run);
          break;
        }
        const to = this.pts[i]!, gap = from.distanceTo(to);
        if (run + gap >= want && gap > 1e-6) { out[k]!.copy(from).lerp(to, (want - run) / gap); break; }
        run += gap; from = to; i--;
      }
    }
  }
}

const _d = new THREE.Vector3(), _x = new THREE.Vector3(), _z = new THREE.Vector3(), _u = new THREE.Vector3(), _f = new THREE.Vector3(), _r = new THREE.Vector3(), _t = new THREE.Vector3();
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion();
const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
const heading = (d: V) => Math.atan2(-d.x, -d.z);

export class EelBody {
  readonly trail = new Trail(N * EEL.pitch + 1);
  /** each link's middle and the way it points, in the world */
  readonly at = Array.from({ length: N }, () => new THREE.Vector3());
  readonly facing = Array.from({ length: N }, () => new THREE.Quaternion());
  private ground = Array.from({ length: N }, () => new THREE.Vector3());
  private dirs = Array.from({ length: N }, () => new THREE.Vector3(0, 0, -1));
  private up = new THREE.Vector3(0, 1, 0);
  private marks: number[] = new Array(N).fill(0);
  private armAt: number[] = [];
  private spinning = 0;
  private travelled = 0;
  private roll: number[] = new Array(N).fill(0);
  private jolt = Infinity; private joltSide = 1;
  private speed: V[] | null = null; private slump = 0;

  /** what the pilot asks for */
  aim = new THREE.Vector3(0, 0, -1);
  rear = 0; reach = 0; jaw = 0; cutter = 0;
  /** draws the neck's coils tighter as it loads (0..1), and lets them run long in the strike */
  load = 0;
  /** links still inside a bore of this radius brace on its wall */
  braced: (i: number) => boolean = () => false;
  bore = 0.545;
  /** links left: a severed tail is gone */
  count = N;

  /** a shock down the spine: a bite landing, a wall hit, a tail torn off */
  whip(side = Math.random() < 0.5 ? -1 : 1) { this.jolt = 0; this.joltSide = side; }

  /** the head's place on the floor (its axis, one ride height up) has moved to `head` */
  advance(head: V) { this.trail.advance(head); }

  /** Nothing holds it up any more. `vel` is how it was moving. */
  loosen(vel: V) { this.speed = this.at.map((_, i) => vel.clone().multiplyScalar(1 - 0.05 * i)); }
  /** One frame of falling. `floor` is the ground under a point, and `stiff` means a body frozen solid. Returns how hard
   *  each link that has just landed hit, by link. */
  limp(dt: number, gravity: number, floor: (p: V) => number, stiff = false): Map<number, number> {
    const landed = new Map<number, number>(), { at, speed } = this;
    if (!speed || dt <= 0) return landed;
    const steps = Math.max(1, Math.ceil(dt * 120)), h = dt / steps, was = at.map((p) => p.clone());
    this.slump += (1 - this.slump) * ease(3.2, dt);
    for (let k = 0; k < steps; k++) {
      let resting = false;
      for (let i = 0; i < N; i++) { was[i]!.copy(at[i]!); speed[i]!.y -= gravity * h; at[i]!.addScaledVector(speed[i]!, h); }
      const low = at.map((p, i) => floor(p) + EEL.ride * (i ? 0.72 : 0.84));
      for (let n = 0; n < 10; n++) {
        if (!stiff) for (let i = 1; i < N; i++) {
          hold(at[i - 1]!, at[i]!, EEL.pitch, EEL.pitch);
          if (i > 1) hold(at[i - 2]!, at[i]!, EEL.pitch * 1.72, Infinity); // its boots only fold so far
        }
        for (let i = 0; i < N; i++) if (at[i]!.y < low[i]!) { at[i]!.y = low[i]!; resting = true; }
        if (stiff) break;
      }
      for (let i = 0; i < N; i++) {
        const v = speed[i]!, hit = -v.y, on = at[i]!.y <= low[i]! + 0.004;
        v.copy(at[i]!).sub(was[i]!).divideScalar(h);
        if (!on) continue;
        if (hit > 2.4) { landed.set(i, Math.max(hit, landed.get(i) ?? 0)); if (!stiff) v.y = Math.min(2.6, hit * 0.16); } else v.y = Math.max(0, v.y);
        const drag = Math.exp(-7 * h); v.x *= drag; v.z *= drag;
      }
      if (stiff && resting) break;
    }
    for (let i = 0; i < N; i++) this.ground[i]!.copy(at[i]!);
    this.orient(dt);
    return landed;
  }
  /** It has its grip back, and goes on from the line it lies along. */
  gather(ride: (p: V) => number) {
    this.speed = null;
    const line = this.at.map((p) => p.clone().setY(ride(p) + EEL.ride)).reverse();
    line.unshift(line[0]!.clone().addScaledVector(_d.copy(line[0]!).sub(line[1]!).setY(0).normalize(), 1));
    this.trail.seed(line);
  }

  /** work out where every link is */
  solve(dt: number) {
    let mark = 0;
    for (let i = 0; i < N; i++) {
      this.marks[i] = mark;
      // the boots give: the neck's bunch as it loads and pull long as it lets go
      const slack = i < NECK ? 1 - 0.12 * this.load + 0.1 * this.reach : 1;
      mark += EEL.pitch * slack;
    }
    const { ground, at, dirs } = this;
    this.trail.sample(this.marks, ground);
    // Doubling back over its own trail it can't fold flat. Each link stays a link's length from the one ahead and bends
    // no further than its boot allows, so a hairpin opens into a loop that drags back onto the line
    for (let i = 1; i < N; i++) {
      const pitch = this.marks[i]! - this.marks[i - 1]!, gap = _d.copy(ground[i]!).sub(ground[i - 1]!).length();
      if (gap > 1e-4) _d.divideScalar(gap); else _d.copy(_t);
      let far = clamp(gap, pitch * 0.8, pitch * 1.15);
      const bent = i > 1 ? _t.angleTo(_d) : 0;
      if (bent > BEND * 0.85) { _r.copy(_d); _d.copy(_t); blend(_d, _r, (BEND * 0.85) / bent); far = pitch; }
      if (far !== gap) { const y = ground[i]!.y; ground[i]!.copy(ground[i - 1]!).addScaledVector(_d, far); ground[i]!.y = Math.max(ground[i]!.y, y); }
      _t.copy(_d);
    }
    this.jolt += dt;
    for (let i = NECK; i < N; i++) at[i]!.copy(ground[i]!);

    // the neck, from the first link still on the floor out to the nose
    const root = at[NECK]!, base = heading(_d.copy(ground[NECK - 1]!).sub(ground[NECK]!));
    const target = _z.copy(this.aim).sub(root), want = heading(target), turn = wrap(want - base);
    const lunge = _x.copy(target); lunge.y = clamp(lunge.y, -0.4, 1.5); lunge.normalize();
    for (let j = NECK - 1; j >= 0; j--) {
      const flat = _f.copy(ground[j]!).sub(ground[j + 1]!).normalize();
      const dir = dirs[j]!.copy(flat);
      if (this.rear > 0.001) {
        const h = base + turn * TWIST[j]!, tilt = REAR[j]! + (j === 2 || j === 3 ? 0.18 * this.load : 0) - (j < 2 ? 0.1 * this.load : 0);
        _r.set(-Math.sin(h) * Math.cos(tilt), Math.sin(tilt), -Math.cos(h) * Math.cos(tilt));
        // the raise travels up the neck: the joints nearest the floor lift first
        const lift = smooth(this.rear * 1.5 - (NECK - 1 - j) * 0.12, 0, 1);
        blend(dir, _r, lift);
      }
      if (this.reach > 0.001) blend(dir, lunge, smooth(this.reach * 1.35 - j * 0.07, 0, 1));
      // every joint has a stop. What one can't give, the next one out makes up
      const from = j === NECK - 1 ? _d.copy(ground[NECK]!).sub(ground[NECK + 1]!).normalize() : dirs[j + 1]!, bent = from.angleTo(dir);
      if (bent > BEND) { _r.copy(dir); dir.copy(from); blend(dir, _r, BEND / bent); }
      at[j]!.copy(at[j + 1]!).addScaledVector(dir, this.marks[j + 1]! - this.marks[j]!);
      at[j]!.y = Math.max(at[j]!.y, ground[j]!.y - 0.08); // whatever the joints allow, not through the floor
    }
    // a shock runs back along whatever is on the floor
    if (this.jolt < 1.2) for (let i = 2; i < N; i++) {
      const t = this.jolt - (i - 2) * 0.034;
      if (t <= 0) continue;
      const k = 0.17 * Math.sin(t * 24) * Math.exp(-t * 6.5) * this.joltSide;
      _d.copy(at[Math.max(0, i - 1)]!).sub(at[Math.min(N - 1, i + 1)]!).cross(UP).normalize();
      at[i]!.addScaledVector(_d, k);
      at[i]!.y += Math.abs(k) * 0.5;
    }

    this.slump *= 1 - ease(5, dt);
    this.orient(dt);
  }

  private orient(dt: number) {
    const { at } = this;
    // which way each link points, its top carried along from link to link so a raised neck never flips over
    this.up.copy(UP);
    for (let i = N - 1; i >= 0; i--) {
      _f.copy(at[Math.max(0, i - 1)]!).sub(at[Math.min(N - 1, i + 1)]!);
      if (i === 0) _f.copy(at[0]!).sub(at[1]!).normalize().lerp(_d.copy(this.aim).sub(at[0]!).normalize(), Math.max(this.rear * 0.85, 0) * (1 - this.reach));
      _f.normalize();
      if (i >= NECK) this.up.copy(UP);
      this.up.addScaledVector(_f, -this.up.dot(_f));
      if (this.up.lengthSq() < 1e-4) this.up.set(0, 0, 1).addScaledVector(_f, -_f.z);
      this.up.normalize();
      const inBore = this.braced(i);
      this.roll[i]! += ((inBore ? this.travelled * 0.9 : this.slump * (1.9 + 0.13 * i)) - this.roll[i]!) * (inBore ? 1 : ease(7, dt));
      _u.copy(this.up).applyAxisAngle(_f, this.roll[i]!);
      _z.copy(_f).negate(); _x.crossVectors(_u, _z);
      this.facing[i]!.setFromRotationMatrix(_m.makeBasis(_x, _u, _z));
    }
  }

  /** hang the model on the solved links. `origin` and `yaw` are its root's place in the world */
  pose(rig: EelRig, origin: V, yaw: number, dt: number, moved: number) {
    this.travelled += moved;
    // a full turn is a third of the bore's symmetry, so letting go of the wall never spins a link right round
    if (this.travelled > 1e4) this.travelled = 0;
    _q.setFromAxisAngle(UP, -yaw);
    for (let i = 0; i < N; i++) {
      const link = rig.links[i]!;
      if (i >= this.count) { link.scale.setScalar(GONE); if (this.count > 0) link.position.copy(rig.links[this.count - 1]!.position); continue; }
      link.position.copy(this.at[i]!).sub(origin).applyQuaternion(_q);
      link.quaternion.copy(_q).multiply(this.facing[i]!);
    }
    for (const [j, jaw] of rig.jaws.entries()) {
      // the petals don't open quite together
      jaw.rotation.x = 0.035 + this.jaw * (1.02 + 0.09 * Math.sin(j * 2.3 + this.travelled * 3));
    }
    this.spinning += this.cutter * 34 * dt;
    rig.cutter.rotation.z = this.spinning;
    rig.arms.forEach((a, n) => {
      const raised = this.at[a.link]!.y - this.ground[a.link]!.y > 0.12;
      let out: number;
      if (this.braced(a.link)) out = Math.asin(clamp((this.bore - EEL.wheel - EEL.armRoot) / EEL.arm, 0, 1));
      else if (raised || a.phi === 0) out = 0.13;
      else out = Math.asin(clamp(((EEL.ride - 0.03) / 0.5 - EEL.wheel - EEL.armRoot) / EEL.arm, 0, 0.98));
      this.armAt[n] ??= out;
      this.armAt[n]! += (out - this.armAt[n]!) * ease(raised ? 16 : 11, dt);
      a.arm.rotation.x = this.armAt[n]!;
      if (!raised) a.wheel.rotation.x += moved / EEL.wheel; // the wall or floor is on the arm's outer side
    });
  }
}

/** Move two points apart or together, half each, until they are between `least` and `most` metres from each other. */
function hold(a: V, b: V, least: number, most: number) {
  const far = _d.copy(b).sub(a).length(), want = clamp(far, least, most);
  if (far === want || far < 1e-5) return;
  _d.multiplyScalar((far - want) / far / 2);
  a.add(_d); b.sub(_d);
}
/** turn `dir` toward `to` by t, both unit vectors, without stalling when they oppose */
function blend(dir: V, to: V, t: number) {
  if (t <= 0) return;
  if (t >= 1) { dir.copy(to); return; }
  const angle = dir.angleTo(to);
  if (angle < 1e-4) return;
  _u.crossVectors(dir, to);
  if (_u.lengthSq() < 1e-8) _u.crossVectors(dir, UP);
  if (_u.lengthSq() < 1e-8) _u.set(1, 0, 0);
  dir.applyAxisAngle(_u.normalize(), angle * t);
}
