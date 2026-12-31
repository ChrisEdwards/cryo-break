import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { HarvesterBody } from '../src/game/harvester-body';
import { HarvesterSwing, makeStride, strideAt, swingBody } from '../src/game/harvester-swing';
import { T } from '../src/tuning';

const K = T.harvester, DT = 1 / 60, AHEAD = new THREE.Vector3(0, 0, -1), DOWN = -Infinity;
const cleat = (i: number) => new THREE.Vector3(0, 12, -i * 1.48);
const mat = () => new THREE.MeshStandardMaterial();

/** Travels a straight rail from rest and calls `look` on every frame with the posed robot. */
function travel(speed: number, seconds: number, look: (f: { t: number; body: HarvesterBody; pos: THREE.Vector3; swing: HarvesterSwing }) => void) {
  const body = new HarvesterBody(new THREE.Group(), { armor: mat(), dark: mat(), steel: mat(), rubber: mat(), eye: mat() }), swing = new HarvesterSwing(body);
  let at = 0, phase = 0, moving = false;
  swing.hang(HarvesterSwing.hold(cleat(0), AHEAD));
  const pos = swingBody(cleat(0), cleat(0), 0);
  const begin = (rested: boolean) => { swing.begin(makeStride(cleat(at), cleat(at + 2), speed, [rested, false]), HarvesterSwing.hold(cleat(at + 3), AHEAD), rested); moving = true; };
  for (let t = 0; t < seconds; t += DT) {
    if (!moving && t > 0.5) { begin(true); phase = -K.reachTime; } else phase += DT;
    if (moving && phase >= swing.stride!.time) { phase -= swing.stride!.time; at += 2; swing.arrive(false); begin(false); }
    if (moving) pos.copy(swingBody(swing.stride!.from, swing.stride!.to, strideAt(swing.stride!, THREE.MathUtils.clamp(phase / swing.stride!.time, 0, 1))));
    swing.pose({ pos, yaw: 0, dt: DT, phase, floor: DOWN, gather: 0 });
    for (const [i, h] of swing.hands.entries()) body.reach(i, h.at.clone().sub(pos), h.turn, h.pole, h.open, 0, h.slack, t ? DT : Infinity);
    look({ t, body, pos: pos.clone(), swing });
  }
}

describe.each([['on its round', K.strollSpeed], ['hunting', K.swingSpeed]])('the Harvester swinging %s', (_, speed) => {
  it('never snaps a hand or an elbow from one place to another', () => {
    let last: THREE.Vector3[] | null = null, worst = { m: 0, what: '' };
    travel(speed, 5, ({ t, body }) => {
      // seen from the chest, which is moving too
      const now = body.rig.arms.flatMap((a) => [a.lower.position.clone(), a.hand.position.clone()]);
      if (last) now.forEach((p, i) => { const m = p.distanceTo(last![i]); if (m > worst.m) worst = { m, what: `${i % 2 ? 'hand' : 'elbow'} ${i >> 1} at ${t.toFixed(2)} s` }; });
      last = now;
    });
    expect(worst.m, `${worst.what}: m in one frame`).toBeLessThan(speed * 0.11);
  });

  it('hangs from an arm that can reach, straightest at the bottom of the swing', () => {
    travel(speed, 5, ({ t, body, swing }) => {
      const arm = body.rig.arms[swing.support], tube = arm.lower.position.distanceTo(arm.tube.position);
      expect(tube, `forearm at ${t.toFixed(2)} s`).toBeLessThan(1.95);
    });
  });

  it('goes fastest under its hand', () => {
    const p: number[] = [];
    travel(speed, 5, ({ t, pos }) => { if (t > 2) p.push(pos.z); });
    const v = p.slice(1).map((z, i) => p[i] - z);
    expect(Math.min(...v)).toBeGreaterThan(0);
    expect(Math.max(...v) / Math.min(...v)).toBeGreaterThan(1.5);
  });
});
