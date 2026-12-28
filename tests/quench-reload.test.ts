import { describe, expect, it, vi } from 'vitest';
import { Euler, MathUtils, Object3D, PerspectiveCamera, Quaternion, Vector3 } from 'three';

vi.mock('../src/audio', () => ({ audio: { play: vi.fn() } }));
import { BEATS, QuenchReload, type Beat } from '../src/game/quench-reload';
import { reloadPose } from '../src/render/quench-pose';
import { QuenchHands } from '../src/render/quench-hands';
import { flaskMaterials, GUN, quenchGun, SEAT } from '../src/render/quench-gun';
import { suitMaterials } from '../src/render/pressure-suit';
import { MeshStandardMaterial } from 'three';
import { T } from '../src/tuning';

const K = T.quench.reload, F = 1 / 60;
/** Runs it until it is ready, or for `max` seconds; how long that took, and what happened on the way. */
function run(r: QuenchReload, canisters: number, { max = 5, dt = F, held = false } = {}) {
  const beats: Beat[] = [];
  let s = 0;
  while (!r.ready && s < max) { beats.push(...r.step(dt, canisters, held)); s += dt; }
  return { s, beats };
}
const shot = () => { const r = new QuenchReload(); r.step(F, 10); r.fire(); return r; };

describe('the quench gun reload', () => {
  it('starts loaded, and loads itself after a shot, every beat once and in order', () => {
    const r = new QuenchReload();
    expect(r.ready).toBe(true);
    expect(r.step(F, 10)).toEqual([]);
    r.fire();
    expect(r.ready).toBe(false);
    const { s, beats } = run(r, 9);
    expect(s).toBeGreaterThanOrEqual(K.seconds - 1e-9);
    expect(s).toBeLessThan(K.seconds + 2 * F);
    expect(beats).toEqual([...BEATS]);
    expect(run(r, 9).beats).toEqual([]);
  });
  it('is never shorter, whatever the frame rate, and drops no beat in a long frame', () => {
    for (const dt of [1 / 240, 1 / 144, 1 / 30, 0.1, 0.7]) {
      const { s, beats } = run(shot(), 9, { dt });
      expect(s).toBeGreaterThanOrEqual(K.seconds - 1e-9);
      expect(beats).toEqual([...BEATS]);
    }
  });
  it('waits while the hands are on something else, and takes up where it stopped', () => {
    const r = shot();
    for (let i = 0; i < 36; i++) r.step(F, 9);
    const t = r.t;
    for (let i = 0; i < 300; i++) expect(r.step(F, 9, true)).toEqual([]);
    expect(r.t).toBe(t);
    expect(t + run(r, 9).s).toBeGreaterThanOrEqual(K.seconds - 1e-9);
  });
  it('stands open after the last canister, and never pretends to load', () => {
    const r = shot(), { beats } = run(r, 0);
    expect(beats).toEqual(['drop', 'eject']);
    expect([r.ready, r.empty, r.t]).toEqual([false, true, K.reach]);
    expect(reloadPose(r.t, 0, 1).hand).toBeNull();
  });
  it('goes on by itself when you find a canister, with the hand still to come', () => {
    const r = shot();
    run(r, 0);
    const { s, beats } = run(r, 5);
    expect(beats).toEqual(['reach', 'shove', 'seat', 'shut', 'ready']);
    expect(s).toBeGreaterThanOrEqual(K.seconds - K.reach - 1e-9);
    expect(r.empty).toBe(false);
  });
  it('takes a canister found on the way without a pause', () => {
    const r = shot();
    for (let i = 0; i < 10; i++) r.step(F, 0);
    expect(run(r, 5).s + 10 * F).toBeLessThan(K.seconds + 3 * F);
  });
  it('is loaded again after a restart, unless there is nothing to load', () => {
    const r = shot();
    r.step(0.3, 9);
    r.reset();
    expect(r.ready).toBe(true);
    r.reset(); r.step(F, 0);
    expect([r.ready, r.empty]).toEqual([false, true]);
    r.step(F, 3); // handed out with the level: no show for a gun nobody has fired
    expect(r.ready).toBe(true);
  });
  it('keeps its beats in order, and three canisters inside the time the Titan stays cold', () => {
    const at = [K.drop, K.eject, K.reach, K.shove, K.seat, K.shut, K.seconds];
    expect([...at].sort((a, b) => a - b)).toEqual(at);
    expect(K.early).toBeLessThan(K.seconds - K.shut);
  });
});

describe('the reload as you see it', () => {
  const plain = new MeshStandardMaterial(), flasks = { cap: plain, cold: plain, rime: plain, liquid: plain } as unknown as ReturnType<typeof flaskMaterials>;
  const gun = quenchGun({ steel: plain, rubber: plain, dark: plain, hull: plain, hazard: plain, cyan: plain }, flasks);
  const camera = new PerspectiveCamera(62, 16 / 9, 0.01, 10), holder = new Object3D();
  holder.position.set(0.15, -0.135, -0.33);
  holder.add(gun.group); camera.add(holder);
  const hands = new QuenchHands(camera, suitMaterials(), flasks);
  const show = (t: number, gone = 0) => {
    const pose = reloadPose(t), h = pose.held;
    gun.group.position.set(GUN.rest.x + h.x, GUN.rest.y + h.y, GUN.rest.z + h.z);
    gun.group.rotation.copy(new Euler(h.pitch, h.yaw, h.roll));
    gun.work(pose.parts, 9);
    camera.updateMatrixWorld(true);
    hands.update(F, gun.group, gun.barrel, pose, gone, 1);
    return { pose, ...hands.posed };
  };
  it('begins and ends exactly where the gun rests', () => {
    for (const t of [0, K.seconds]) for (const v of Object.values(reloadPose(t).held)) expect(v).toBeCloseTo(0, 9);
    expect(reloadPose(K.seconds).parts).toMatchObject({ hinge: 0, jacket: 0, twist: 0, out: 0 });
  });
  it('never jumps: gun, wrist and hand move smoothly from one 1/240 s to the next', () => {
    const last: Partial<Record<'left' | 'right', { wrist: Vector3; turn: Quaternion }>> = {};
    let gunAt: Vector3 | null = null;
    for (let t = 0; t <= K.seconds; t += 1 / 240) {
      const now = show(t);
      if (gunAt) expect(gun.group.position.distanceTo(gunAt), `gun at ${t}`).toBeLessThan(0.02);
      gunAt = gun.group.position.clone();
      for (const side of ['left', 'right'] as const) {
        const arm = now[side], was = last[side];
        if (arm && was) {
          expect(arm.wrist.distanceTo(was.wrist), `${side} wrist at ${t.toFixed(3)}`).toBeLessThan(0.03);
          expect(MathUtils.radToDeg(arm.orientation.angleTo(was.turn)), `${side} turn at ${t.toFixed(3)}`).toBeLessThan(8);
        }
        if (arm) { expect(arm.wrist.toArray().every(Number.isFinite)).toBe(true); last[side] = { wrist: arm.wrist.clone(), turn: arm.orientation.clone() }; } else delete last[side];
      }
    }
  });
  it('comes and goes out of sight: the left hand is below the picture at both ends', () => {
    let first: Vector3 | null = null, end: Vector3 | null = null;
    for (let t = 0; t <= K.seconds; t += F) { const { left } = show(t); if (left) { first ??= left.wrist.clone(); end = left.wrist.clone(); } }
    for (const p of [first!, end!]) expect(-p.y / -p.z).toBeGreaterThan(Math.tan(MathUtils.degToRad(31)));
  });
  it('lines the canister up with the chamber before it goes in', () => {
    show(K.shove);
    const seat = gun.barrel.localToWorld(SEAT.clone()), held = camera.children.find((o) => o.visible && o.type === 'Group' && Math.abs(o.scale.x - GUN.scale) < 1e-9)!;
    const axis = new Vector3(0, 0, 1).transformDirection(gun.barrel.matrixWorld), off = held.position.clone().sub(seat);
    expect(off.clone().addScaledVector(axis, -off.dot(axis)).length()).toBeLessThan(0.002);
    expect(new Vector3(0, 1, 0).applyQuaternion(held.quaternion).dot(axis)).toBeLessThan(-0.9999);
  });
});
