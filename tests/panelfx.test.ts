import { describe, it, expect } from 'vitest';
import { PanelPower, type PowerCfg } from '../src/render/panelfx';

const CFG: PowerCfg = { offBelow: 0.42, onAbove: 0.7, bootHold: 0.4, bootFor: 2 };
/** run the panel at a fixed mains for `secs`, 60 steps a second; returns the events it reported */
function run(p: PanelPower, mains: number, secs: number) {
  const ev: string[] = [];
  for (let i = 0; i < Math.round(secs * 60); i++) { const e = p.step(mains, 1 / 60); if (e) ev.push(e); }
  return ev;
}

describe('a live panel on the room\'s mains', () => {
  it('stays on through a sag that never drops below the cut-off', () => {
    const p = new PanelPower(CFG, () => 0.9);
    expect(run(p, 0.5, 3)).toEqual([]);
    expect(p.live).toBe(true); expect(p.level).toBe(1); expect(p.boot).toBe(1);
  });
  it('dies in a stutter of the backlight, then is dark', () => {
    const p = new PanelPower(CFG, () => 0.9);
    expect(run(p, 0.1, 1 / 60)).toEqual(['dying']);
    const seen = new Set<number>();
    for (let i = 0; i < 12; i++) { p.step(0.1, 1 / 60); seen.add(p.level); }
    expect(seen.size).toBeGreaterThan(2); // it flickers, it doesn't just cut
    run(p, 0.1, 0.5);
    expect(p.state).toBe('off'); expect(p.dark).toBe(true); expect(p.level).toBe(0);
  });
  it('boots only once the supply has held steady, then comes up live after bootFor', () => {
    const p = new PanelPower(CFG, () => 0.9);
    run(p, 0.1, 0.5);
    // the banks clacking back on: mains flickers above and below the threshold, so it waits
    for (let i = 0; i < 6; i++) { expect(run(p, 0.9, 0.2)).toEqual([]); run(p, 0.3, 0.05); }
    expect(p.state).toBe('off');
    expect(run(p, 0.9, CFG.bootHold + 0.05)).toEqual(['boot']);
    expect(p.boot).toBeLessThan(0.1);
    expect(run(p, 0.9, CFG.bootFor)).toEqual(['on']);
    expect(p.live).toBe(true); expect(p.level).toBe(1);
  });
  it('a second brownout mid-boot kills it again', () => {
    const p = new PanelPower(CFG, () => 0.9);
    run(p, 0.1, 0.5); run(p, 0.9, CFG.bootHold + 0.5);
    expect(p.state).toBe('boot');
    expect(run(p, 0.1, 0.05)).toEqual(['dying']);
    run(p, 0.1, 0.5); expect(p.dark).toBe(true);
  });
});
