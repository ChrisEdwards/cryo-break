// Runs an Eel's body on a turntable, without the game: `pose` picks what it is doing.
import * as THREE from 'three';
import { EelBody } from '../game/eel-body';
import { EEL, type EelRig } from '../render/robots-hydro';

export type EelPose = 'straight' | 'run' | 'rear' | 'strike' | 'bore';
export class EelMotor {
  body = new EelBody();
  pose: EelPose = 'run';
  private head = new THREE.Vector3(0, EEL.ride, 0); private t = 0; private zero = new THREE.Vector3();
  constructor(private root: THREE.Object3D, private rig: EelRig) { root.position.setScalar(0); this.set('run'); }
  set(pose: EelPose) {
    this.pose = pose; this.t = 0;
    const line: THREE.Vector3[] = [], S = pose === 'straight' || pose === 'bore' ? 0 : 1;
    for (let i = 60; i >= 0; i--) { const z = i * 0.09; line.push(new THREE.Vector3(S * 0.55 * Math.sin(z * 2.3), EEL.ride, z - 2)); }
    this.body.trail.seed(line); this.head.copy(line[60]!);
    this.body.braced = () => pose === 'bore';
    Object.assign(this.body, { rear: 0, reach: 0, jaw: 0, load: 0, cutter: 0 });
  }
  update(dt: number) {
    this.t += dt;
    const b = this.body, k = (rate: number) => 1 - Math.exp(-rate * dt);
    b.aim.set(this.head.x, 1.2, this.head.z - 4);
    if (this.pose === 'rear') { b.rear += (1 - b.rear) * k(9); b.jaw += (1 - b.jaw) * k(9); b.load += (1 - b.load) * k(4); b.cutter = 1; }
    if (this.pose === 'strike') { b.rear += (0.25 - b.rear) * k(12); b.reach += (1 - b.reach) * k(20); b.jaw = 1; b.cutter = 1; }
    if (this.pose === 'bore') { b.jaw = 0.5; b.cutter = 1; }
    b.advance(this.head); b.solve(dt);
    b.pose(this.rig, this.zero, 0, dt, this.pose === 'run' || this.pose === 'bore' ? dt * 2 : 0);
    void this.root;
  }
}
