import * as THREE from 'three';
import { audio } from '../audio';
import { T } from '../tuning';
import type { V3 } from './level';
import { Q_WORLD, type Physics } from './physics';

const C = T.climb;
const DOWN = new THREE.Vector3(0, -1, 0);
export const HAND_STRIDE = C.rungSpacing * C.rungsPerReach;

export interface LadderOptions {
  iced?: boolean;
}

export interface Ladder {
  base: THREE.Vector3;
  top: THREE.Vector3;
  /** +Z rotated by the authored yaw. This is the side the player stands on. */
  out: THREE.Vector3;
  side: THREE.Vector3;
  iced: boolean;
}

/** Endpoints are in the rung plane, at the heights of the lower and upper decks. */
export function makeLadder(base: V3, top: V3, yaw: number, { iced = false }: LadderOptions = {}): Ladder {
  if (base[0] !== top[0] || base[2] !== top[2] || top[1] <= base[1]) {
    throw new Error('A ladder needs vertical endpoints in ascending order');
  }
  const out = new THREE.Vector3(Math.sin(yaw), 0, Math.cos(yaw));
  return { base: new THREE.Vector3(...base), top: new THREE.Vector3(...top), out, side: new THREE.Vector3(out.z, 0, -out.x), iced };
}

function landing(physics: Physics, point: THREE.Vector3, above: number, below: number): THREE.Vector3 | null {
  const origin = point.clone().addScaledVector(DOWN, -above);
  const floor = physics.ray(origin, DOWN, above + below, Q_WORLD);
  if (!floor || floor.normal.y < 0.7) return null;
  // A lip, pipe or rail under the centre ray alone isn't a landing.
  const span = T.player.radius * 0.56;
  for (const [x, z] of [[span, 0], [-span, 0], [0, span], [0, -span]]) {
    const edge = physics.ray(origin.clone().add(new THREE.Vector3(x, 0, z)), DOWN, above + below, Q_WORLD);
    if (!edge || edge.normal.y < 0.7 || Math.abs(edge.point.y - floor.point.y) > 0.13) return null;
  }
  return floor.point.addScaledVector(DOWN, -C.landingSkin);
}

interface Mantle {
  from: THREE.Vector3;
  crest: THREE.Vector3;
  to: THREE.Vector3;
  t: number;
  split: number;
}

export function findMantle(physics: Physics, feet: THREE.Vector3, forward: THREE.Vector3): Mantle | null {
  const chest = feet.clone().add(new THREE.Vector3(0, 1, 0));
  const hit = physics.ray(chest, forward, C.mantleReach, Q_WORLD);
  if (!hit || Math.abs(hit.normal.y) > 0.3) return null;
  // Probe into the face normal, so oblique and off-centre approaches can clear the edge.
  const normal = hit.normal.setY(0).normalize();
  const tangent = new THREE.Vector3(normal.z, 0, -normal.x);
  const probe = hit.point.clone().addScaledVector(normal, -(T.player.radius + 0.16)).setY(feet.y + C.mantleMax);
  for (const offset of [0, -0.24, 0.24, -0.44, 0.44]) {
    const to = landing(physics, probe.clone().addScaledVector(tangent, offset), 0.34, C.mantleMax - C.mantleMin);
    if (!to || to.y - feet.y > C.mantleMax + C.landingSkin) continue;
    const crest = feet.clone().setY(to.y);
    if (!physics.traversalClear(feet, crest) || !physics.traversalClear(crest, to)) continue;
    const split = (crest.y - feet.y) / (crest.y - feet.y + crest.distanceTo(to));
    return { from: feet.clone(), crest, to, t: 0, split };
  }
  return null;
}

/** Check each leg of the path, even when a slow frame crosses its corner. */
export function advanceMantle(physics: Physics, feet: THREE.Vector3, mantle: Mantle, dt: number) {
  const old = mantle.t;
  mantle.t = Math.min(1, old + dt / C.mantleTime);
  const t = mantle.t * mantle.t * (3 - 2 * mantle.t);
  const was = old * old * (3 - 2 * old);
  const { split, crest, from, to } = mantle;
  if (t >= split && was < split) {
    if (!physics.traversalClear(feet, crest)) return 'blocked';
    feet.copy(crest);
  }
  const next = t < split ? from.clone().lerp(crest, t / split) : crest.clone().lerp(to, (t - split) / (1 - split));
  if (!physics.traversalClear(feet, next)) return 'blocked';
  if (mantle.t === 1 && !landing(physics, next, 0.05, 0.10)) return 'blocked';
  feet.copy(next);
  return mantle.t === 1 ? 'landed' : 'moving';
}

interface Grip {
  ladder: Ladder;
  lateral: number;
  /** Cross the lip at deck height, then descend, or climb first then cross onto the deck. */
  crossing: boolean;
}

export class Climb {
  private grip: Grip | null = null;
  private lock = 0;
  private distance = 0;
  private effort = 0;
  private contacts = 0;
  blend = 0;
  cadence = 0;
  get ladder() { return this.grip?.ladder ?? null; }
  get active() { return this.grip !== null; }

  reset() {
    this.grip = null; this.lock = 0; this.distance = 0; this.effort = 0;
    this.blend = 0; this.cadence = 0; this.contacts = 0;
  }
  release() {
    this.grip = null;
    this.lock = C.releaseTime;
  }
  animate(dt: number) {
    this.lock = Math.max(0, this.lock - dt);
    this.blend = THREE.MathUtils.lerp(this.blend, this.active ? 1 : 0, 1 - Math.exp(-dt * 18));
  }
  kick(velocity: THREE.Vector3) {
    if (!this.grip) return;
    velocity.copy(this.grip.ladder.out).multiplyScalar(C.kickBack).setY(C.kickUp);
    this.release();
    audio.play('jump_effort', { volume: 0.65 });
    audio.play('suit_foley', { volume: 0.55 });
  }
  private contact(feet: THREE.Vector3, ladder: Ladder) {
    const at = feet.clone().addScaledVector(ladder.out, -C.standOff).add(new THREE.Vector3(0, 1.54, 0));
    audio.play(ladder.iced ? 'rung_ice' : 'rung_metal', { pos: at, volume: 0.75, pitch: this.contacts++ % 2 ? 0.95 : 1.06 });
  }

  grab(physics: Physics, ladders: readonly Ladder[], feet: THREE.Vector3, wish: THREE.Vector3, descend: boolean) {
    if (this.lock > 0 || wish.lengthSq() === 0) return;
    for (const ladder of ladders) {
      const rel = feet.clone().sub(ladder.base);
      const depth = rel.dot(ladder.out), lateral = rel.dot(ladder.side);
      const along = wish.dot(ladder.out);
      if (Math.abs(lateral) > C.grabWidth) continue;
      const atLip = descend && Math.abs(feet.y - ladder.top.y) < 0.12 && along > 0.3 && depth >= -C.stepIn && depth < C.standOff;
      const approaching = feet.y >= ladder.base.y - 0.12 && feet.y < ladder.top.y - 0.08
        && (!descend || feet.y > ladder.base.y + 0.24) && depth > 0.20 && depth <= C.grabDepth
        && (along < -0.22 || lateral * wish.dot(ladder.side) < -0.07);
      if (!atLip && !approaching) continue;
      const lane = THREE.MathUtils.clamp(lateral, -0.14, 0.14);
      const anchor = this.anchor(ladder, lane, atLip ? ladder.top.y + C.landingSkin : Math.max(feet.y, ladder.base.y + C.landingSkin));
      if (!physics.traversalClear(feet, anchor)) continue;
      this.grip = { ladder, lateral: lane, crossing: atLip };
      this.distance = 0; this.effort = C.breathEvery - C.firstBreath;
      this.cadence = (feet.y - ladder.base.y) / HAND_STRIDE;
      this.contact(feet, ladder);
      return;
    }
  }

  private anchor(ladder: Ladder, lateral: number, y: number) {
    return ladder.base.clone().addScaledVector(ladder.out, C.standOff).addScaledVector(ladder.side, lateral).setY(y);
  }

  /** Returns a landing or a release to let the regular controller take over on the next tick. */
  move(physics: Physics, feet: THREE.Vector3, dir: number, dt: number) {
    const grip = this.grip!;
    const { ladder, lateral } = grip;
    const bottom = ladder.base.y + C.landingSkin, top = ladder.top.y + C.landingSkin;
    const anchor = this.anchor(ladder, lateral, Math.max(bottom, Math.min(top, feet.y)));
    if (grip.crossing || (dir > 0 && feet.y >= top - 0.001)) {
      const across = dir < 0;
      if (dir === 0) return 'held';
      const target = across ? anchor.setY(top)
        : landing(physics, ladder.top.clone().addScaledVector(ladder.side, lateral).addScaledVector(ladder.out, -C.stepIn), 0.07, 0.07);
      if (!target) return 'held';
      const next = feet.clone().add(target.clone().sub(feet).clampLength(0, C.speed * dt));
      if (!physics.traversalClear(feet, next)) return 'held';
      grip.crossing = true;
      feet.copy(next);
      if (feet.distanceToSquared(target) > 1e-8) return 'held';
      grip.crossing = false;
      if (across) return 'held';
      this.release();
      return 'top';
    }

    const next = feet.clone().add(anchor.clone().sub(feet).setY(0).clampLength(0, C.alignSpeed * dt));
    next.y = THREE.MathUtils.clamp(feet.y + dir * C.speed * dt, bottom, top);
    if (physics.traversalClear(feet, next)) {
      const travel = Math.abs(next.y - feet.y);
      const previous = this.distance;
      this.distance += travel;
      this.cadence = (next.y - ladder.base.y) / HAND_STRIDE;
      feet.copy(next);
      if (Math.floor(previous / HAND_STRIDE) !== Math.floor(this.distance / HAND_STRIDE)) this.contact(feet, ladder);
      if (travel > 0) {
        this.effort += dt;
        if (this.effort >= C.breathEvery) {
          this.effort -= C.breathEvery;
          audio.play('climb_breath', { volume: 0.65 });
        }
      }
    }
    if (dir < 0 && feet.y <= bottom + 0.001) {
      this.release();
      return 'bottom';
    }
    return 'held';
  }
}
