import { describe, expect, it } from 'vitest';
import { Controller, B } from '../src/game/controller';
import type { Input } from '../src/game/player';

function sample(held: number[] = [], axes = [0, 0, 0, 0]) {
  const buttons = Array.from({ length: 18 }, (_, i) => ({ pressed: held.includes(i), touched: false, value: 0 }));
  return { connected: true, mapping: 'standard' as const, index: 0, buttons, axes };
}
function frame(pad: Controller, dt = 1 / 60, sensitivity = 0.001) {
  const input = { mouseDX: 0, mouseDY: 0, wheel: 0, pressed: new Set(), padKeys: new Set() } as Input;
  pad.apply(input, dt, sensitivity);
  return input;
}

describe('DualShock via standard gamepad mapping', () => {
  it('rejects radial drift, keeps partial movement and caps diagonals', () => {
    const pad = new Controller();
    pad.poll([sample([], [0.07, -0.08, -0.09, 0.04])]);
    expect(pad.active).toBe(false);
    pad.poll([sample([], [0, -0.55])]);
    expect(frame(pad).forward).toBeCloseTo(0.5);
    pad.poll([sample([], [1, -1])]);
    expect(Math.hypot(pad.x, pad.y)).toBeCloseTo(1);
  });
  it('turns at the same angular rate across frame rates and mouse sensitivities', () => {
    const pad = new Controller();
    pad.poll([sample([], [0, 0, 1, 0])]);
    const yaw = frame(pad).mouseDX * 0.001;
    expect(yaw).toBeGreaterThan(0);
    expect(frame(pad, 1 / 120, 0.002).mouseDX * 0.002 * 2).toBeCloseTo(yaw);
    pad.poll([sample([B.l2], [0, 0, 1, 0])]);
    expect(frame(pad).mouseDX * 0.001).toBeLessThan(yaw);
  });
  it('separates edges from holds and releases on unplug', () => {
    const pad = new Controller();
    const p = sample([0, 1, 2, 5, 17]);
    p.buttons[7].value = 0.4;
    pad.poll([p]);
    const first = frame(pad);
    expect(first.pressed).toEqual(new Set(['Space', 'ShiftLeft', 'KeyE']));
    expect(first.firePressed).toBe(true);
    expect(first.wheel).toBe(1);
    pad.poll([p]);
    const held = frame(pad);
    expect(held.padKeys).toEqual(new Set(['Space', 'KeyE', 'Tab']));
    expect(held.padFire).toBe(true);
    expect(held.pressed.size).toBe(0);
    expect(held.wheel).toBe(0);
    pad.poll([null]);
    expect(pad.lost).toBe(true);
    expect(frame(pad).padFire).toBe(false);
  });
  it('follows the pad being used, whichever comes first in the list', () => {
    const pad = new Controller();
    const second = (held: number[]) => ({ ...sample(held), index: 1 });
    pad.poll([sample(), second([])]);
    pad.poll([sample(), second([B.options])]);
    expect(pad.hit(B.options)).toBe(true);
    pad.poll([sample(), second([])]);
    pad.poll([sample(), null]);
    expect(pad.lost).toBe(true);
    pad.poll([sample(), null]);
    expect(pad.lost).toBe(false);
  });
  it('requires release after confirming a menu', () => {
    const pad = new Controller();
    const p = sample([0, 7]);
    pad.poll([p]); pad.suppressHeld(); pad.poll([p]);
    expect(frame(pad).padKeys.size).toBe(0);
    expect(frame(pad).padFire).toBe(false);
    pad.poll([sample()]); pad.poll([p]);
    expect(frame(pad).pressed.has('Space')).toBe(true);
  });
});
