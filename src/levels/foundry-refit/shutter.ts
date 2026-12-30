import { Part } from '../kit/paint';
import { box } from '../kit/shape';
import { freightDrive, travel } from './freight-drive';
import { Mesh, Vector3 } from 'three';
import { audio } from '../../audio';
import type { Game } from '../../game/game';
import { doorSound } from '../../game/door-sound';
import { KEYS } from '../../game/keys';
import type { Card } from '../../game/level';
import { RING } from '../../render/materials/ring';
import { T } from '../../tuning';
import { foundryLeaves, type FoundryDoor } from '../kit/foundry-door';
import type { Point } from './layout';

/** What the freight gate sounds like, by seconds into its opening (freight-drive.ts moves it): four lock bars top to bottom, the teeth, the stop. `floor` is how much of it comes up through your feet. */
const GATE: readonly [at: number, sound: 'gate_bolt' | 'gate_run' | 'gate_stop', y: number, floor: number][] = [
  [0.02, 'gate_bolt', 9.9, 0], [0.24, 'gate_bolt', 7.3, 0], [0.46, 'gate_bolt', 4.8, 0], [0.68, 'gate_bolt', 2.2, 0], [0.9, 'gate_run', 2, 0.35], [3.32, 'gate_stop', 1, 0.5],
];

/** A door across a chord of the plan. Its leaves run into their pockets, and the way is clear once they are half gone. */
export class Shutter {
  readonly middle: Vector3;
  private readonly leaves: { mesh: Mesh; shut: Vector3; open: Vector3 }[];
  private readonly body;
  private at = 1; // 1 is shut
  private want = 1;
  private readonly through: Vector3;
  private readonly half: number;
  private readonly drive?: ReturnType<typeof freightDrive>;
  private refused = -9;

  private jammed = false;
  jam() {
    this.jammed = true;
    this.set(true);
    // Commit while the player is still clear, even if they dash back.
    this.lay();
  }
  get travel() { return 1-this.at; }

  constructor(private g: Game, [a, b]: readonly Point[], readonly height: number, readonly base: number, kind: FoundryDoor | 'roller' | 'bars', private seconds: number = T.foundry.doorOpen) {
    const dx = b[0] - a[0], dz = b[1] - a[1], width = Math.hypot(dx, dz), yaw = -Math.atan2(dz, dx);
    const along = new Vector3(dx / width, 0, dz / width);
    this.half = width / 2;
    this.through = new Vector3(-along.z, 0, along.x);
    this.middle = new Vector3(a[0] + dx / 2, base, a[1] + dz / 2);
    const panels = (open: number) => {
      if (kind !== 'roller' && kind !== 'bars') return foundryLeaves(width,height,kind,open);
      const part = new Part();
      if (kind === 'roller') {
        const count = Math.ceil(height/0.32), h = height/count;
        for(let i=0;i<count;i++) part.add('steel',box(width,h-0.003,0.19,0.012).translate(0,(i+0.5)*h-height/2,0));
      } else {
        for(let i=0;i<=10;i++) part.add('steel',box(0.054,height,0.08,0).translate((width-0.06)*(i/10-0.5),0,0));
        for(const y of [-height/2+0.08,0,height/2-0.08]) part.add('foundryOrange',box(width,0.14,0.13,0).translate(0,y,0));
      }
      return [{ part, x:0, y:height*(0.5+open) }];
    };
    const gone = panels(1);
    this.leaves = panels(0).map((leaf, i) => {
      const mesh = new Mesh(leaf.part.bake(), g.mats[RING]);
      mesh.castShadow = mesh.receiveShadow = true;
      mesh.rotation.y = yaw;
      const place = (x: number, y: number) => this.middle.clone().addScaledVector(along, x).setY(base + y);
      const shut = place(leaf.x, leaf.y);
      mesh.position.copy(shut);
      g.scene.add(mesh);
      return { mesh, shut, open: place(gone[i].x, gone[i].y) };
    });
    if (kind === 'freight') {
      this.drive = freightDrive(g, this.leaves.map(l => l.mesh), this.middle, yaw, this.half, height);
      this.drive(0, 0);
    }
    this.body = g.physics.addStaticBox(this.middle.clone().setY(base + height / 2), new Vector3(width / 2, height / 2, 0.12), this.leaves[0].mesh.quaternion);
  }

  /** Told every frame. `now` puts it there with no movement and no sound. */
  set(closed: boolean, now = false) {
    const want = closed ? 1 : 0;
    if (want === this.want && !now) return;
    this.want = want;
    if (!closed) this.jammed = false;
    if (now) { this.at = want; this.lay(); return; }
  }
  get shut() { return this.at > 0.98; }

  tick(dt: number) {
    if (this.at === this.want) return;
    const from = (1 - this.at) * this.seconds;
    const was = this.at;
    this.at += Math.sign(this.want - this.at) * Math.min(Math.abs(this.want - this.at), dt / (this.jammed ? 0.34 : this.seconds));
    if (this.drive && this.want === 0) for (const [t, sound, y, floor] of GATE)
      if (t > from && t <= (1 - this.at) * this.seconds) {
        const pos = this.middle.clone().setY(this.base + y);
        audio.play(sound, { pos });
        if (floor) audio.play('impact_sub', { pos, volume: floor });
      }
    if (!this.drive) doorSound(1 - was, 1 - this.at, this.middle.clone().setY(this.base + 1.6), 'heavy');
    else if (this.at === 1) audio.play('bulkhead_slam', { pos: this.middle.clone().setY(this.base + 1.6) });
    this.lay();
  }
  private lay() {
    const k = this.drive ? 1 - travel(1 - this.at) : this.at * this.at * (3 - 2 * this.at);
    this.drive?.(1 - this.at, this.half * (1 - k));
    for (const { mesh, shut, open } of this.leaves) {
      mesh.position.lerpVectors(open, shut, k);
      // Bow the lower slats out of their guides on impact. The original shut plane still seals the opening.
      const buckled = this.jammed && k>0.97;
      if (buckled !== !!mesh.userData.buckled) {
        const vertices = mesh.geometry.getAttribute('position');
        for(let i=0;i<vertices.count;i++){
          const y=vertices.getY(i)+this.height/2;
          const dent=Math.max(0,1-Math.abs(y-0.72)/0.7)*Math.max(0,1-(vertices.getX(i)/this.half)**2);
          vertices.setZ(i,vertices.getZ(i)+(buckled?1:-1)*0.42*dent);
        }
        vertices.needsUpdate=true;
        mesh.geometry.computeVertexNormals();
        mesh.userData.buckled=buckled;
        mesh.rotation.z=buckled?-0.053:0;
      }
      mesh.visible = this.at > 0.01;
    }
    this.body.setEnabled(this.jammed || this.at > 0.5);
  }

  /** Is the player close enough for it to open to them? */
  near(reach: number) {
    const p = this.g.player?.pos; // nobody yet, while the level is being set up
    return !!p && Math.abs(p.y - this.base) < this.height && Math.hypot(p.x - this.middle.x, p.z - this.middle.z) < reach;
  }
  /** Walking into a shut door is asking it a question: the buzzer, and why not. */
  refuse(why: () => string, card?: Card) {
    const g = this.g, p = g.player, D = T.doorIntent;
    if (!this.near(this.half + 1) || g.time.now - this.refused < 2.5) return;
    const to = this.middle.clone().sub(p.pos), away = to.dot(this.through), side = Math.sign(away), facing = p.forward().setY(0).normalize();
    if (Math.abs(away) - 0.12 - T.player.radius > D.gap || p.wish.dot(this.through) * side < D.push || facing.dot(this.through) * side < D.facing) return;
    this.refused = g.time.now;
    audio.play('door_locked', { pos: this.middle.clone().setY(this.base + 1.5) });
    g.hud.lockMsg(card ? `${KEYS[card].name} KEYCARD REQUIRED` : why(), card);
  }
}
