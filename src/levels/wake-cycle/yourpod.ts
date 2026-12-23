// Your pod (2-07), live. The base is part of the level (podbay.ts); the capsule is a moving object that turns on its
// hinge line: it starts lying back like every sleeper's, and at THAW COMPLETE its rams swing it upright so you can
// step out. Everything that rides the capsule rides this pivot: the shell and its fittings, the frosted canopy you
// will break (the game's PodWindow, re-parented here), the unit display by your shoulder, the lap bar across your
// hips, the interior lamp, and your view (camera()). The rams and the braided hoses span base and capsule, so they
// are rebuilt whenever the capsule moves.
import * as THREE from 'three';
import type { Game, Lamp } from '../../game/game';
import { Part } from '../kit/paint';
import { liveGroup } from '../kit/live';
import { box } from '../kit/shape';
import type { Screen } from '../../render/screens';
import { podScreen, podFeed, type PodFeed } from '../../render/podscreen';
import { POD, LAP, EYE_REL, capsule, lapBar, podRig, ensurePodMaterials } from './cryopod';
import { inBayLight } from './podbay-light';
import { YOUR_POD } from './podbay';

const X = new THREE.Vector3(1, 0, 0);
/** the interior display (Q): on the right inner wall by the canopy, turned to your face */
const SCREEN_Q = { pos: new THREE.Vector3(0.5, 1.42, -0.36), w: 0.32, h: 0.226 };

export class YourPod {
  /** the hinge line, in the world: rotation.x is the capsule's recline */
  readonly pivot = new THREE.Group();
  readonly feed: PodFeed;
  /** recline from upright, radians (POD.REST lying back, 0 upright) */
  tilt = POD.REST;
  /** the lap bar: 0 locked across you, 1 swung down out of the way */
  lapOpen = 0;
  private lap = new THREE.Group();
  private rig = new THREE.Group();
  private rigTilt = NaN;
  private lamp: Lamp | null = null;
  private lampLocal = new THREE.Vector3();
  private shake = 0; private shakeT = 0;
  private q = new THREE.Quaternion();
  private v = new THREE.Vector3();
  private screen: Screen;

  constructor(private g: Game) {
    ensurePodMaterials(g.mats);
    const mats = inBayLight(g.mats);
    // the capsule: your own lot, numbered, no sleeper and no frosted shell glass (the breakable pane is the game's)
    this.pivot.position.set(YOUR_POD.x, YOUR_POD.y + POD.PH, YOUR_POD.z);
    this.pivot.add(liveGroup(capsule({ lot: 1, number: '2-07' }), mats));
    // the lap bar on its own hinge
    this.lap.add(liveGroup(lapBar(), mats)); this.lap.position.set(0, LAP.y - POD.pivotQ.y, LAP.z - POD.pivotQ.z);
    this.pivot.add(this.lap);
    // the unit display: a gunmetal bezel on a stub arm, the live screen in it, turned toward your eye
    this.feed = podFeed(g.screenFeeds, 'POD 2-07');
    const mount = new THREE.Group();
    const sp = SCREEN_Q.pos, eye = new THREE.Vector3(0, POD.floor + 1.62, -0.08);
    mount.position.set(sp.x, sp.y - POD.pivotQ.y, sp.z - POD.pivotQ.z);
    mount.rotation.set(0, Math.atan2(eye.x - sp.x, eye.z - sp.z), 0); mount.rotateX(-Math.atan2(eye.y - sp.y, Math.hypot(eye.x - sp.x, eye.z - sp.z)));
    const bez = new Part(); bez.add('castDark', box(SCREEN_Q.w + 0.05, SCREEN_Q.h + 0.05, 0.035, 0.01).translate(0, 0, -0.02)); bez.lens(box(0.03, 0.012, 0.006, 0.002).translate(SCREEN_Q.w / 2 - 0.03, -SCREEN_Q.h / 2 - 0.012, 0), 0xffb040, 2);
    mount.add(liveGroup(bez, mats));
    this.screen = podScreen(g.screenFeeds, 'pod', 'POD 2-07', SCREEN_Q.w, SCREEN_Q.h);
    this.screen.root.position.z = 0.0;
    mount.add(this.screen.root);
    g.screens.push(this.screen);
    this.pivot.add(mount);
    g.scene.add(this.pivot);
    this.rig.position.copy(YOUR_POD); g.scene.add(this.rig); // the rams and hoses live in the base's frame
    // the canopy pane: the game made it standing upright; carry it with the capsule from now on
    if (g.podWindow) this.pivot.attach(g.podWindow.mesh);
    // the pod's own lamp, carried along
    const want = new THREE.Vector3(YOUR_POD.x, YOUR_POD.y + 2.3, YOUR_POD.z - 0.3);
    this.lamp = g.lamps.find((l) => l.pos.distanceTo(want) < 0.05) ?? null;
    if (this.lamp) this.lampLocal.copy(this.lamp.pos).sub(this.pivot.position);
    this.apply();
  }

  /** fighting the restraints: the capsule and the bar rattle in their mounts */
  strain(k = 1) { this.shake = Math.min(1, this.shake + 0.6 * k); }

  update(dt: number) {
    this.shakeT += dt; this.shake *= Math.exp(-dt * 5);
    this.apply();
  }

  private apply() {
    const jit = this.shake * 0.006 * Math.sin(this.shakeT * 61);
    this.pivot.rotation.set(this.tilt + jit, 0, 0);
    this.lap.rotation.set(-this.lapOpen * 1.45 + this.shake * 0.04 * Math.sin(this.shakeT * 47), 0, 0);
    if (!(Math.abs(this.tilt - this.rigTilt) < 1e-4)) this.rebuildRig(); // (NaN at first)
    if (this.lamp) this.lamp.pos.copy(this.lampLocal).applyAxisAngle(X, this.tilt).add(this.pivot.position);
  }

  /** the rams and hoses for the capsule's current angle (they span the base and the moving capsule) */
  private rebuildRig() {
    this.rigTilt = this.tilt;
    for (const c of [...this.rig.children]) { const m = c as THREE.Mesh; m.geometry.dispose(); this.rig.remove(m); }
    this.rig.add(...liveGroup(podRig(this.tilt), inBayLight(this.g.mats)).children);
  }

  /** your eye, carried by the capsule: the view rides the pod's recline (look stays yours, in the pod's frame) */
  camera(cam: THREE.PerspectiveCamera) {
    if (this.tilt < 1e-4 && this.shake < 1e-3) return;
    this.q.setFromAxisAngle(X, this.pivot.rotation.x);
    this.v.copy(cam.position).sub(this.pivot.position).applyQuaternion(this.q).add(this.pivot.position);
    cam.position.copy(this.v);
    cam.quaternion.premultiply(this.q);
  }

  /** where your eye is right now (world): for sounds and the frost cloud at the canopy */
  eye(out = new THREE.Vector3()) { return out.copy(EYE_REL).applyAxisAngle(X, this.tilt).add(this.pivot.position); }
  /** a point on the capsule given pivot-relative upright coordinates (vents, the canopy) */
  point(rel: THREE.Vector3, out = new THREE.Vector3()) { return out.copy(rel).applyAxisAngle(X, this.tilt).add(this.pivot.position); }
}
