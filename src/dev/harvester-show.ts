// The Harvester on a bare rail, so its swing can be judged frame by frame from a camera that travels with it:
//   npm run showroom -- harvester 90,2,6 --pose swing@0.2,swing@0.3,hunt@0.4,idle@3 --at 4 --cols 6 --settle 0.1
import * as THREE from 'three';
import { HarvesterBody } from '../game/harvester-body';
import { HarvesterSwing, makeStride, strideAt, swingBody } from '../game/harvester-swing';
import { HARVESTER } from '../render/robots-harvester';
import { T } from '../tuning';

const K = T.harvester, AHEAD = new THREE.Vector3(0, 0, -1);
const cleat = (i: number) => new THREE.Vector3(0, K.hang + HARVESTER.center + 2.6, -i * 1.48);

/** Sets the robot `seconds` into a run along the rail that starts from hanging still. Returns the shift that keeps it in view. */
export class HarvesterReel {
  readonly rail = new THREE.Group();
  constructor(private body: HarvesterBody) {
    const steel = new THREE.MeshStandardMaterial({ color: 0x3a4044, roughness: 0.6 }), pale = new THREE.MeshStandardMaterial({ color: 0xb8bcbc, roughness: 0.5 });
    const beam = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.11, 60), steel); beam.position.set(0, cleat(0).y, -14); this.rail.add(beam);
    for (let i = -4; i < 24; i++) { const m = new THREE.Mesh(new THREE.BoxGeometry(0.135, 0.125, 0.3), pale); m.position.copy(cleat(i)); this.rail.add(m); }
  }
  private post: THREE.Mesh | null = null;
  run(kind: 'swing' | 'hunt' | 'idle' | 'drop' | 'climb', seconds: number) {
    if (!this.post) { this.post = new THREE.Mesh(new THREE.BoxGeometry(0.12, 30, 0.12), new THREE.MeshStandardMaterial({ color: 0x3a4044, roughness: 0.6 })); this.rail.add(this.post); }
    for (const m of this.rail.children) m.visible = (m === this.post) === (kind === 'climb');
    const swing = new HarvesterSwing(this.body), speed = kind === 'hunt' ? K.swingSpeed : K.strollSpeed, dt = 1 / 60;
    let at = 0, phase = 0, moving = false;
    swing.hang(HarvesterSwing.hold(cleat(0), AHEAD));
    const pos = swingBody(cleat(0), cleat(0), 0), still = kind === 'idle' || kind === 'drop';
    const begin = (rested: boolean) => {
      swing.begin(makeStride(cleat(at), cleat(at + 2), speed, [rested, false]), HarvesterSwing.hold(cleat(at + 3), AHEAD), rested);
      moving = true;
    };
    if (kind === 'climb') swing.begin(makeStride(cleat(0), cleat(0).setY(40), K.climbSpeed, [true, true]), HarvesterSwing.hold(cleat(0), AHEAD), true);
    for (let t = 0; t < seconds; t += dt) {
      if (kind === 'climb') { pos.y += K.climbSpeed * dt; phase += dt; } else
      if (!still) {
        if (!moving && t > 0.3) { begin(true); phase = -K.reachTime; } else phase += dt;
        if (moving && phase >= swing.stride!.time) { phase -= swing.stride!.time; at += 2; swing.arrive(false); begin(false); }
        if (moving) pos.copy(swingBody(swing.stride!.from, swing.stride!.to, strideAt(swing.stride!, THREE.MathUtils.clamp(phase / swing.stride!.time, 0, 1))));
      }
      swing.pose({ pos, yaw: 0, dt, phase, floor: -Infinity, gather: kind === 'drop' ? THREE.MathUtils.smoothstep(t, 1, 1 + K.dropWarn * 0.75) : 0 });
      for (const [i, h] of swing.hands.entries()) this.body.reach(i, h.at.clone().sub(pos), h.turn, h.pole, h.open, 0, h.slack, t ? dt : Infinity);
    }
    // the camera goes at the robot's mean speed, so a swing's rush and check still show
    const mean = moving ? cleat(at).z - 2.96 * THREE.MathUtils.clamp(phase / swing.stride!.time, 0, 1) : 0;
    this.body.root.position.copy(pos);
    if (kind === 'climb') this.body.root.position.y = 2.6; this.body.root.position.z -= mean; this.rail.position.z = -mean;
  }
}
