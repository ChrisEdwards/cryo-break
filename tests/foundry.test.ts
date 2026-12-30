import { describe, it, expect } from 'vitest';
import { titanArmour, titanHp } from '../src/game/titan';

describe('the Foundry Titan', () => {
  it('has ~2400 health, ~1700 on Operator', () => {
    expect(titanHp('veteran')).toBe(2400); expect(titanHp('ironclad')).toBe(2400);
    expect(Math.abs(titanHp('operator') - 1700)).toBeLessThan(25);
  });
  it('its armour holds at half health until exposed', () => {
    const max = 2400;
    let hp = max;
    for (let i = 0; i < 200; i++) hp -= titanArmour(hp, max, 120, false);
    // only a trickle gets under the floor: 200 big hits leave it well above a quarter
    expect(hp).toBeGreaterThan(max * 0.25);
    expect(titanArmour(max, max, 100, false)).toBe(100); // above the floor, every hit lands in full
    expect(titanArmour(max * 0.51, max, 100, false)).toBeLessThan(100);
  });
  it('once exposed every hit lands', () => expect(titanArmour(300, 2400, 500, true)).toBe(500));
});
