import { freightDrive, travel } from './freight-drive';
import { Mesh, Vector3 } from 'three';
import { audio } from '../../audio';
import type { Game } from '../../game/game';
import { KEYS } from '../../game/keys';
import type { Card } from '../../game/level';
import { RING } from '../../render/materials/ring';
import { T } from '../../tuning';
import { foundryLeaves, type FoundryDoor } from '../kit/foundry-door';
import type { Point } from './layout';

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

  constructor(private g: Game, [a, b]: readonly Point[], readonly height: number, readonly base: number, kind: FoundryDoor, private seconds: number = T.foundry.doorOpen) {
    const dx = b[0] - a[0], dz = b[1] - a[1], width = Math.hypot(dx, dz), yaw = -Math.atan2(dz, dx);
    const along = new Vector3(dx / width, 0, dz / width);
    this.half = width / 2;
    this.through = new Vector3(-along.z, 0, along.x);
    this.middle = new Vector3(a[0] + dx / 2, base, a[1] + dz / 2);
    const gone = foundryLeaves(width, height, kind, 1);
    this.leaves = foundryLeaves(width, height, kind).map((leaf, i) => {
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
    if (now) { this.at = want; this.lay(); return; }
    audio.play(closed ? 'bulkhead_slam' : 'door_open', { pos: this.middle.clone().setY(this.base + 1.6), volume: closed ? 0.5 : 1 });
  }
  get shut() { return this.at > 0.98; }

  tick(dt: number) {
    if (this.at === this.want) return;
    this.at += Math.sign(this.want - this.at) * Math.min(Math.abs(this.want - this.at), dt / this.seconds);
    this.lay();
  }
  private lay() {
    const k = this.drive ? 1 - travel(1 - this.at) : this.at * this.at * (3 - 2 * this.at);
    this.drive?.(1 - this.at, this.half * (1 - k));
    for (const { mesh, shut, open } of this.leaves) {
      mesh.position.lerpVectors(open, shut, k);
      mesh.visible = this.at > 0.01;
    }
    this.body.setEnabled(this.at > 0.5);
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
