import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { digitGap, HAND, JOINTS, pose, REACH, slants, solveArm, type Fingers, type Range } from '../src/render/grip';
import { pressureArm, suitMaterials } from '../src/render/pressure-suit';
import { ClimbHands, valveStroke } from '../src/render/climb-hands';
import { LEVER, valveTurn } from '../src/game/hand-gear';
import { makeLadder } from '../src/game/climb';
import { T } from '../src/tuning';
import { Player } from '../src/game/player';
import type { Game } from '../src/game/game';

const { suit } = T, V = THREE.Vector3;
/** Every bar in the game, as the hand sees it once it is drawn nearer. Only rungs are ever held at arm's length, below the eye. */
const RADII = [[T.valve.tubeRadius, 0.8], [T.valve.tubeRadius, 0.84], [LEVER.radius, 0.8], [LEVER.radius, 0.84],
  [T.climb.rungGrip, 0.5], [T.climb.rungGrip, 0.68], [T.climb.rungGrip, 0.84]].map(([r, k]) => r! * k! / suit.gloveScale);

function within(value: number, [lo, hi]: Range, what: string) {
  expect(value, what).toBeGreaterThanOrEqual(lo - 1e-6); expect(value, what).toBeLessThanOrEqual(hi + 1e-6);
}
function human(fingers: Fingers, what: string) {
  for (const [i, { splay, bends }] of fingers.fingers.entries()) {
    expect(Math.abs(splay), what).toBeLessThanOrEqual(JOINTS.splay);
    bends.forEach((b, j) => within(b, JOINTS.finger[j]!, `${what}, finger ${i} joint ${j}`));
  }
  within(fingers.thumb.sweep, JOINTS.thumbSweep, what);
  fingers.thumb.bends.forEach((b, j) => within(b, JOINTS.thumb[j]!, `${what}, thumb joint ${j}`));
}

describe('a gloved hand', () => {
  it('bends only as a hand can, from open to closed on every bar, and no digit passes through another', () => {
    for (const side of [-1, 1]) for (const radius of RADII) for (const slant of [slants(side)[0], 0, slants(side)[1]]) for (const close of [0, 0.25, 0.5, 0.75, 1]) {
      const p = pose(side, close, radius, slant), what = `radius ${radius.toFixed(3)} slant ${slant} close ${close}`;
      human(p, what);
      for (const [a, b] of [[4, 0], [4, 1], [0, 1], [1, 2], [2, 3]]) expect(digitGap(side, p, a!, b!), `${what}, digits ${a} and ${b}`).toBeGreaterThan(-0.0025); // rubber pads give this much
    }
    human(pose(1, 1, 0, 0, true), 'pressed flat');
  });

  it('closes on the bar: every digit touches it and none sinks in', () => {
    const fabric = suitMaterials(), p = new V();
    for (const side of [-1, 1]) {
      const arm = pressureArm(side, fabric), digits = arm.hand.children.filter((o) => o instanceof THREE.Mesh && o.material === fabric.digit) as THREE.Mesh[];
      expect(digits).toHaveLength(5);
      for (const radius of RADII) for (const slant of [slants(side)[0], 0, slants(side)[1]]) {
        const closed = pose(side, 1, radius, slant); arm.shapeTo(closed);
        const along = new V(Math.cos(slant), -Math.sin(slant), 0), middle = new V(0, HAND.seat, -HAND.palm - radius);
        for (const [i, mesh] of digits.entries()) {
          mesh.updateMatrix();
          const at = mesh.geometry.getAttribute('position'); let nearest = Infinity;
          for (let k = 0; k < at.count; k++) {
            p.fromBufferAttribute(at, k).applyMatrix4(mesh.matrix).sub(middle);
            nearest = Math.min(nearest, p.addScaledVector(along, -p.dot(along)).length() - radius);
          }
          const what = `side ${side} digit ${i} on ${radius.toFixed(3)} at ${slant}`;
          expect(nearest, what).toBeGreaterThan(-0.002); // rubber pads give this much
          // on a thin bar the thumb lies over the fingers instead
          expect(i === 4 ? Math.min(nearest, digitGap(side, closed, 4, 0), digitGap(side, closed, 4, 1)) : nearest, what).toBeLessThan(0.003);
        }
      }
    }
  });

  it('keeps both arms finite, and one skin over every bend', () => {
    const fabric = suitMaterials();
    for (const side of [-1, 1]) {
      const arm = pressureArm(side, fabric);
      for (const radius of RADII) for (const close of [0, 0.5, 1]) {
        arm.shapeTo(pose(side, close, radius));
        for (const root of [arm.hand, arm.forearm, arm.upper]) root.traverse((o) => {
          if (o instanceof THREE.Mesh) for (const attr of ['position', 'normal']) expect(o.geometry.getAttribute(attr).array.every(Number.isFinite)).toBe(true);
        });
      }
    }
  });
});

it('keeps the hand on the bar, both bones their length and the wrist in range, all round a wheel', () => {
  // the part of the rim each hand works on: from half past twelve to three, and its mirror image
  for (const side of [-1, 1]) for (const depth of [0.46, 0.52, 0.58]) for (let clock = 0.5; clock <= 3; clock += 0.125) {
    const angle = Math.PI / 2 - side * clock * Math.PI / 6, rim = T.valve.rimRadius * suit.viewScale;
    const socket = new V(rim * Math.cos(angle), rim * Math.sin(angle) - 0.1, -depth), axis = new V(Math.sin(angle), -Math.cos(angle), 0);
    const { shoulder, elbow, wrist, orientation, slant, joints } = solveArm(side, { socket, axis, radius: 0.02 });
    expect(elbow.distanceTo(shoulder)).toBeCloseTo(suit.upperLength, 6);
    expect(wrist.distanceTo(elbow)).toBeCloseTo(suit.foreLength, 6);
    const what = `side ${side} depth ${depth} at ${clock} o'clock`;
    within(joints.back, JOINTS.wristBack, what); within(joints.side, [-JOINTS.wristSide, JOINTS.wristSide], what);
    const hold = new V(0, HAND.seat - HAND.wrist, -HAND.palm).multiplyScalar(suit.gloveScale).add(new V(0, 0, -0.02)).applyQuaternion(orientation).add(wrist);
    expect(hold.distanceTo(socket)).toBeLessThan(1e-6);
    // the bar still runs across the palm, turned by no more than the slant
    expect(new V(Math.cos(slant), -Math.sin(slant), 0).applyQuaternion(orientation).dot(axis)).toBeCloseTo(1, 6);
  }
});

describe('hands on what the player holds', () => {
  const vm = new THREE.PerspectiveCamera(62), world = new THREE.PerspectiveCamera(68), hands = new ClimbHands(vm);
  const solid: THREE.Mesh[] = [];
  function check(what: string) {
    expect(hands.posed.length, what).toBeGreaterThan(0);
    vm.updateMatrixWorld();
    for (const { side, root, joints, fingers, pose: at } of hands.posed) {
      const who = `${what}, ${side > 0 ? 'right' : 'left'}`;
      human(fingers, who);
      if (at.close < 1) continue; // on its way
      within(joints.back, at.flat ? [JOINTS.wristBack[0], JOINTS.wristBackFlat] : JOINTS.wristBack, who);
      within(joints.side, [-JOINTS.wristSide, JOINTS.wristSide], who);
      within(joints.roll, JOINTS.roll, who);
      // the sleeve's open end is never in the picture
      expect(root.children[2]!.localToWorld(new V(0, -0.3, 0)).z, who).toBeGreaterThan(0);
    }
  }
  /** Where a hand is drawn, and where the thing it holds is, on screen. */
  function onScreen(at: THREE.Vector3, root: THREE.Object3D, target: THREE.Vector3) {
    world.updateMatrixWorld(); vm.updateMatrixWorld();
    return root.localToWorld(at.clone()).project(vm).sub(target.clone().project(world)).setZ(0).length();
  }

  it.each([54, 68, 88])('climbs up and down with a hand on a rung at every moment, at a field of view of %s', (fov) => {
    const player = new Player({} as Game), ladder = makeLadder([0, 0, 0], [0, 6, 0], 0);
    world.fov = fov; world.updateProjectionMatrix();
    (player.climb as unknown as { grip: object }).grip = { ladder, lateral: 0, crossing: false }; player.climb.blend = 1;
    for (const pitch of [-0.7, 0, 0.5]) for (const way of [1, -1]) for (let i = 0; i <= 120; i++) {
      const y = way > 0 ? i / 120 * 6 : 6 - i / 120 * 6;
      player.climb.cadence = y / (T.climb.rungSpacing * T.climb.rungsPerReach);
      world.position.set(0, y + T.player.eye, T.climb.standOff); world.rotation.set(pitch, 0, 0);
      hands.update(player, world, null, 1 / 60);
      const seen = hands.posed;
      if (!seen.length) continue; // both are behind the eye
      check(`height ${y.toFixed(2)} pitch ${pitch}`);
      for (const h of seen.filter((s) => s.pose.close === 1)) {
        const rungs = Array.from({ length: 17 }, (_, n) => new V(h.side * 0.326, T.climb.rungStart + n * T.climb.rungSpacing, 0));
        expect(Math.min(...rungs.map((r) => onScreen(h.pose.socket, h.root, r))), `height ${y.toFixed(2)}`).toBeLessThan(1e-3);
      }
    }
  });

  it.each(['valve', 'lever', 'crank'] as const)('works a %s from start to finish', (kind) => {
    const player = new Player({} as Game);
    world.fov = 68; world.updateProjectionMatrix(); world.position.set(0, 0, 0);
    for (const pitch of [-0.5, -0.1, 0.2]) for (const x of kind === 'valve' ? [0, 0.15] : [-0.2, 0, 0.2]) {
      world.rotation.set(0, 0, 0); hands.update(player, world, null, 1);
      world.rotation.x = pitch;
      for (let i = -20; i <= 60; i++) {
        const progress = Math.max(0, i / 60), turn = kind === 'lever' ? 0.72 - 1.55 * progress : -3 * Math.PI * progress, pivot = new V(x, -0.25, -0.66);
        const rotation = new THREE.Quaternion().setFromAxisAngle(new V(0, 0, 1), kind === 'lever' ? turn : 0);
        const center = kind === 'valve' ? pivot : new V(0, 0.248, 0).applyAxisAngle(new V(0, 0, 1), turn).add(pivot);
        hands.update(player, world, { kind, center, rotation, progress, solid }, 1 / 60);
        check(`${kind} at ${progress.toFixed(2)}, pitch ${pitch}, ${x} to the side`);
        if (kind !== 'valve' && i > 0) expect(onScreen(hands.posed[0]!.pose.socket, hands.posed[0]!.root, center)).toBeLessThan(3e-3);
      }
    }
  });

  it('slaps a button flat-handed, whether it lies flat or slopes, from in front and from the side', () => {
    const player = new Player({} as Game);
    for (const tilt of [Math.PI / 2, 1.07]) for (const x of [-0.3, 0, 0.3]) for (const depth of [0.45, 0.6, 0.95]) {
      const center = new V(x, -0.55, -depth), rotation = new THREE.Quaternion().setFromAxisAngle(new V(1, 0, 0), -tilt);
      world.rotation.set(0, 0, 0); hands.update(player, world, null, 1);
      world.rotation.x = -0.6;
      for (let i = 0; i <= 30; i++) {
        hands.update(player, world, { kind: 'button', center, rotation, progress: i / 30, solid }, T.button.seconds / 30);
        if (hands.posed.length) check(`button leaning ${tilt.toFixed(2)}, ${x} across, ${depth} off, at ${i}/30`);
      }
      expect(onScreen(hands.posed[0]!.pose.socket, hands.posed[0]!.root, center)).toBeLessThan(0.02);
    }
  });

  it('presses down on a ledge without bending the wrists past their range', () => {
    const player = new Player({} as Game), hits: number[] = [];
    world.rotation.set(-0.3, 0, 0);
    for (let t = 0; t <= 1; t += 0.05) {
      player.mantle = { from: new V(0, 0, 0), crest: new V(0, 1.7, 0), to: new V(0, 1.7, -1), t, split: 0.6 };
      world.position.set(0, T.player.eye + 1.7 * Math.min(1, t / 0.6), -Math.max(0, t - 0.6) * 2.5);
      hands.update(player, world, null, 1 / 60);
      if (hands.posed.length) { check(`mantle at ${t.toFixed(2)}`); hits.push(t); }
    }
    expect(hits.length).toBeGreaterThan(5);
  });
});

it('reaches the furthest control it is let work', () => {
  // the eye stops at contactRange from the grip; drawn nearer, that has to be inside the arm's reach
  expect(T.suit.contactRange * suit.viewScale).toBeLessThan(REACH + 0.05);
});

it('plants at ten and two and starts the wheel with both hands before the first release', () => {
  expect(valveTurn(T.valve.plant)).toBe(0);
  expect(valveTurn(1)).toBeCloseTo(1);
  const opening = valveTurn(T.valve.plant + T.valve.opening / 2);
  expect(opening * (1 + 2 * T.valve.pulls) * 30).toBeCloseTo(15);
  for (const side of [-1, 1]) {
    const { offset } = valveStroke(0, side);
    expect(Math.atan2(offset.x, offset.y)).toBeCloseTo(side * Math.PI / 3);
    const grip = valveStroke(opening, side);
    expect(grip.release).toBeCloseTo(0);
    expect(grip.offset.distanceTo(offset.applyAxisAngle(new THREE.Vector3(0, 0, 1), -Math.PI / 12))).toBeLessThan(1e-6);
  }
});

it('slows into each handoff and lets the loaded hand lead the free one', () => {
  const { plant, opening, pulls } = T.valve;
  const start = plant + opening;
  const beat = (1 - start) / pulls;
  for (let i = 0; i < pulls; i++) {
    const turn = (t: number) => valveTurn(start + (i + t) * beat);
    expect(turn(1) - turn(0.9)).toBeLessThan(turn(0.5) - turn(0.4));
    const pair = [-1, 1].map(side => valveStroke(turn(0.5), side));
    const planted = pair.find(hand => !hand.release)!;
    const free = pair.find(hand => hand.release)!;
    const height = (hand: typeof free) => hand.offset.y / Math.hypot(hand.offset.x, hand.offset.y);
    expect(Math.abs(height(planted) - height(free))).toBeGreaterThan(0.1);
  }
});

it('pulls clockwise over the outside of the upper rim with one planted glove at all times', () => {
  for (let i = 0; i < 720; i++) {
    const progress = i / 720;
    const pair = [-1, 1].map(side => valveStroke(progress, side));
    expect(Math.min(...pair.map(p => p.release))).toBe(0);
    expect(pair[0].offset.x).toBeLessThan(-0.13);
    expect(pair[1].offset.x).toBeGreaterThan(0.13);
    for (const [index, { offset, rotation, release }] of pair.entries()) {
      const radius = Math.hypot(offset.x, offset.y);
      expect(offset.y).toBeGreaterThanOrEqual(-1e-8);
      const back = new THREE.Vector3(0, 0, 1).applyQuaternion(rotation);
      expect(back.dot(offset) / radius).toBeGreaterThan(0.65);
      if (release > 0) {
        expect(radius).toBeGreaterThan(T.valve.rimRadius);
        expect(offset.z).toBeGreaterThan(0);
      } else {
        expect(radius).toBeCloseTo(T.valve.rimRadius);
        const next = valveStroke(progress + 0.0001, index ? 1 : -1);
        if (!next.release) {
          const turned = offset.applyAxisAngle(new THREE.Vector3(0, 0, 1), -(1 + 2 * T.valve.pulls) * Math.PI / 6 * 0.0001);
          expect(turned.distanceTo(next.offset)).toBeLessThan(1e-6);
        }
      }
    }
  }
});

it.each(['lever', 'crank', 'valve'] as const)('withdraws from a %s before raising the weapon', kind => {
  const vm = new THREE.PerspectiveCamera(62), world = new THREE.PerspectiveCamera();
  const hands = new ClimbHands(vm), player = new Player({} as Game);
  const control = { kind, center: new THREE.Vector3(0, 0, -0.8), rotation: new THREE.Quaternion(), progress: 0.5, solid: [] };
  expect(hands.weaponLower).toBe(0);
  hands.update(player, world, control, 0.3);
  const arms = hands.posed.map(({ root }) => root), visible = arms;
  expect(visible).toHaveLength(kind === 'valve' ? 2 : 1);
  const hand = visible[0].children[0], start = hand.position.clone();
  world.rotation.y = Math.PI;
  hands.update(player, world, null, 0.05);
  expect(hand.position.distanceTo(start)).toBeLessThan(0.03);
  hands.update(player, world, null, 0.19);
  expect(visible.every(arm => arm.visible)).toBe(true);
  expect(hand.position.y).toBeLessThan(start.y);
  expect(hands.weaponLower).toBe(1);
  hands.update(player, world, null, 0.26);
  expect(visible.every(arm => !arm.visible)).toBe(true);
  expect(hands.weaponLower).toBeGreaterThan(0);
  expect(hands.weaponLower).toBeLessThan(1);
  hands.update(player, world, null, 0.2);
  expect(hands.weaponLower).toBe(0);
});
