import * as THREE from 'three';
import { expect, it } from 'vitest';
import { pressureArm, suitMaterials } from '../src/render/pressure-suit';
import { ClimbHands, solveArm, valveStroke } from '../src/render/climb-hands';
import { valveTurn } from '../src/game/hand-gear';
import { T } from '../src/tuning';
import { Player } from '../src/game/player';
import type { Game } from '../src/game/game';

it('keeps both gloves finite from open palm through the three grip sizes', () => {
  const fabric = suitMaterials();
  for (const side of [-1, 1]) {
    const arm = pressureArm(side, fabric);
    for (const radius of [T.valve.tubeRadius, 0.034, 0.051]) for (const bend of [0, 0.5, 1]) {
      arm.curl(bend, radius);
      arm.hand.traverse(o => {
        if (!(o instanceof THREE.Mesh)) return;
        for (const attr of ['position', 'normal']) {
          expect(o.geometry.getAttribute(attr).array.every(Number.isFinite)).toBe(true);
        }
      });
    }
  }
});

it('keeps the sleeve ends behind the camera through a valve turn and retracts both hands', () => {
  const vm = new THREE.PerspectiveCamera(62), world = new THREE.PerspectiveCamera();
  const hands = new ClimbHands(vm), player = new Player({} as Game);
  for (const fov of [40, 100]) for (const pitch of [-1.3, 0, 1.3]) {
    world.fov = fov;
    world.rotation.x = pitch;
    const center = new THREE.Vector3(0, 0, -1).applyQuaternion(world.quaternion);
    for (let i = 0; i <= 16; i++) {
      hands.update(player, world, { kind: 'valve', rotation: world.quaternion, center, progress: i / 16 }, 0.1);
      vm.updateMatrixWorld();
      for (const arm of vm.children) {
        expect(arm.visible).toBe(true);
        const upper = arm.children[2];
        const end = upper.localToWorld(new THREE.Vector3(0, -0.3, 0));
        expect(end.z).toBeGreaterThan(0.1);
      }
    }
  }
  hands.update(player, world, null, 0.5);
  expect(vm.children.every(arm => !arm.visible)).toBe(true);
});

it('preserves both bone lengths, grip position and wrist limits through a full turn', () => {
  for (const side of [-1, 1]) for (const depth of [0.39, 0.5, 0.8]) for (let i = 0; i <= 48; i++) {
    const angle = Math.PI * i / 24;
    const socket = new THREE.Vector3(0.25 * Math.cos(angle), 0.25 * Math.sin(angle), -depth);
    const ray = socket.clone().normalize();
    const rotation = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), angle);
    const { shoulder, elbow, wrist, orientation } = solveArm(side, socket, rotation, 0.034, 0);
    expect(elbow.distanceTo(shoulder)).toBeCloseTo(T.suit.upperLength, 6);
    expect(wrist.distanceTo(elbow)).toBeCloseTo(T.suit.foreLength, 6);
    const fingers = new THREE.Vector3(0, 1, 0).applyQuaternion(orientation);
    expect(wrist.clone().sub(elbow).angleTo(fingers)).toBeLessThan(T.suit.wristLimit);
    const contact = new THREE.Vector3(0, 0.082, -0.055).multiplyScalar(T.suit.gloveScale)
      .applyQuaternion(orientation).add(wrist);
    expect(contact.distanceTo(socket)).toBeLessThan(1e-6);
    expect(contact.angleTo(ray)).toBeLessThan(1e-6);
  }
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
  const control = { kind, center: new THREE.Vector3(0, 0, -0.8), rotation: new THREE.Quaternion(), progress: 0.5 };
  expect(hands.weaponLower).toBe(0);
  hands.update(player, world, control, 0.3);
  const visible = vm.children.filter(arm => arm.visible);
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
