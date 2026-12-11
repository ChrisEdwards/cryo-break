import { describe, it, expect } from 'vitest';
import { Sleepers, Pod, PODS, PER_BAY, GRID_W, GRID_H, VAULT, YOUR_POD, FAMILY_PODS, podIndex, podName, podCell, bayOf, lossOrder, dropTime, formatCount } from '../src/game/sleepers';
import { odoPlace, mapCell, bayCounts, MAP, MAP_W, MAP_H } from '../src/render/sleeperboard';
import { Prop } from '../src/game/furniture';
import type { ScreenDef } from '../src/game/level';
import { T } from '../src/tuning';

describe('the count: the vault', () => {
  it('holds 2,184 residents in 12 bays of 182, one matrix of 84 × 26', () => {
    expect(PODS).toBe(2184); expect(PER_BAY).toBe(182); expect(GRID_W * GRID_H).toBe(PODS);
  });
  it('names pods the station way, and every pod has its own cell', () => {
    expect(podName(YOUR_POD)).toBe('2-07');
    expect(FAMILY_PODS.map(podName)).toEqual(['2-08', '2-09']);
    expect(podName(podIndex(11, 142))).toBe('11-142');
    const seen = new Set<number>();
    for (let i = 0; i < PODS; i++) { const [c, r] = podCell(i); expect(c).toBeLessThan(GRID_W); expect(r).toBeLessThan(GRID_H); seen.add(r * GRID_W + c); }
    expect(seen.size).toBe(PODS);
  });
  it('your family lies beside you on the map', () => {
    const [yc, yr] = podCell(YOUR_POD);
    for (const f of FAMILY_PODS) { const [c, r] = podCell(f); expect(r).toBe(yr); expect(Math.abs(c - yc)).toBeLessThanOrEqual(2); }
  });
  it('starts as you wake: 2,184 residents, 1 awake, 2,183 in cryosleep', () => {
    const s = new Sleepers();
    expect(s.snapshot()).toEqual({ residents: 2184, awake: 1, asleep: 2183, lost: 0, dropping: false });
    expect(s.state[YOUR_POD]).toBe(Pod.Awake);
  });
});

describe('the count: the strike (712)', () => {
  it('the board reads 1,472 when the loss has landed', () => {
    const s = new Sleepers();
    s.lose(712);
    expect(s.dropping).toBe(true);
    for (let t = 0; t < T.sleepers.dropFor + 0.5; t += 1 / 60) s.update(1 / 60);
    expect(s.snapshot()).toEqual({ residents: 1472, awake: 1, asleep: 1471, lost: 712, dropping: false });
    expect(formatCount(s.residents)).toBe('1,472');
  });
  it('never takes you, your family or anyone in bay 2', () => {
    const s = new Sleepers(); s.lose(712, { duration: 0 });
    for (let i = 0; i < PODS; i++) if (bayOf(i) === 2) expect(s.state[i]).not.toBe(Pod.Lost);
    for (const f of FAMILY_PODS) expect(s.state[f]).toBe(Pod.Asleep);
  });
  it('is the same 712 every play, a physical blob round the epicentre: whole bays gone, a ragged edge', () => {
    const a = lossOrder(712, new Sleepers().state), b = lossOrder(712, new Sleepers().state);
    expect([...a]).toEqual([...b]);
    const s = new Sleepers(); s.lose(712, { duration: 0 });
    const alive = bayCounts(s);
    expect(alive.filter((n) => n === 0).length).toBeGreaterThanOrEqual(1); // at least one bay with no one left
    expect(alive.filter((n) => n > 0 && n < PER_BAY).length).toBeGreaterThanOrEqual(2); // and bays partly lost
    expect(alive.filter((n) => n === PER_BAY).length).toBeGreaterThanOrEqual(5); // most of the vault untouched
    // the first to go are near the epicentre, the last further out
    const d = (i: number) => { const [c, r] = podCell(i); return Math.hypot(c - T.sleepers.epicentre[0], r - T.sleepers.epicentre[1]); };
    const head = [...a.slice(0, 50)].reduce((x, i) => x + d(i), 0) / 50, tail = [...a.slice(-50)].reduce((x, i) => x + d(i), 0) / 50;
    expect(tail).toBeGreaterThan(head * 2);
  });
  it('drops slow at first, races, then trickles out in a long tail (monotonic, ends on time)', () => {
    let prev = -1;
    for (let k = 0; k < 712; k++) { const t = dropTime(k, 712); expect(t).toBeGreaterThanOrEqual(prev); prev = t; }
    expect(dropTime(0, 712)).toBe(0); expect(dropTime(711, 712)).toBeCloseTo(1, 6);
    // the first and last tenths of the pods take longer than a middle tenth
    const span = (a: number, b: number) => dropTime(Math.round(a * 711), 712) - dropTime(Math.round(b * 711), 712);
    expect(span(0.1, 0)).toBeGreaterThan(span(0.5, 0.4));
    expect(span(1, 0.9)).toBeGreaterThan(span(0.5, 0.4) * 2);
  });
  it('the count falls one pod at a time, in step with the cells (any frame rate lands the same)', () => {
    const a = new Sleepers(), b = new Sleepers();
    a.lose(712); b.lose(712);
    let last = a.residents;
    for (let t = 0; t < 3; t += 1 / 144) { a.update(1 / 144); expect(a.residents).toBeLessThanOrEqual(last); last = a.residents; }
    for (let t = 0; t < 3; t += 1 / 20) b.update(1 / 20);
    expect(Math.abs(a.residents - b.residents)).toBeLessThan(25); // the same moment, read at very different rates
    let lost = 0; for (let i = 0; i < PODS; i++) if (a.state[i] === Pod.Lost) lost++;
    expect(PODS - lost).toBe(a.residents);
  });
  it('a respawn mid-drop lands the rest at once, and calls back once', () => {
    const s = new Sleepers(); let done = 0;
    s.lose(712, { onDone: () => done++ });
    s.update(1); s.finishRun(); s.update(10);
    expect(s.residents).toBe(1472); expect(done).toBe(1);
  });
  it('tells listeners, and records the loss for the delta line', () => {
    const s = new Sleepers(); let calls = 0; s.onChange(() => calls++);
    s.lose(712, { duration: 0 });
    expect(calls).toBeGreaterThan(0); expect(s.lastLoss?.n).toBe(712);
  });
});

describe('the count: the ending', () => {
  it('you lie down: residents unchanged, awake 1 → 0, in cryosleep up by one', () => {
    const s = new Sleepers(); s.lose(712, { duration: 0 });
    let slept = false;
    s.sleep(YOUR_POD, 2, () => { slept = true; });
    s.update(1); expect(s.awake).toBe(1);
    s.update(1.01);
    expect(slept).toBe(true);
    expect(s.snapshot()).toEqual({ residents: 1472, awake: 0, asleep: 1472, lost: 712, dropping: false });
    expect(s.from[YOUR_POD]).toBe(Pod.Awake);
  });
});

describe('the sleeper board: the instrument', () => {
  it('rolls like an odometer: a place turns only while every place below it carries', () => {
    expect(odoPlace(2184, 0)).toEqual({ d: 4, roll: 0 });
    expect(odoPlace(2183.5, 0)).toEqual({ d: 3, roll: 0.5 });
    expect(odoPlace(2183.5, 1).roll).toBe(0); // the tens hold while the ones are mid-digit
    expect(odoPlace(2189.5, 1)).toEqual({ d: 8, roll: 0.5 }); // ...and turn with them from 9 to 0
    expect(odoPlace(1999.25, 3)).toEqual({ d: 1, roll: 0.25 }); // the thousands carry with all three below them
    expect(odoPlace(1999.25, 2).roll).toBe(0.25);
  });
  it('lays the map out in bays with gaps, every cell inside it', () => {
    for (const i of [0, YOUR_POD, PODS - 1, podIndex(7, 1), podIndex(6, 182)]) {
      const [x, y] = mapCell(i); expect(x).toBeGreaterThan(0); expect(x).toBeLessThan(MAP_W); expect(y).toBeGreaterThan(0); expect(y).toBeLessThan(MAP_H);
    }
    // the first pod of bay 2 sits one bay and one gap to the right of the first of bay 1
    expect(mapCell(podIndex(2, 1))[0] - mapCell(podIndex(1, 1))[0]).toBeCloseTo(VAULT.cols + MAP.gapX);
  });
  it('a desk terminal showing the vault status builds the live screen where its atlas quad would go', () => {
    const b = { data: { screens: [] as ScreenDef[] }, emissive: new Map(), raw() {}, geo() {}, physics_box() {}, physics: { addStaticBox() {} } };
    new Prop().live('status', [0, 1, 0], 0.62, 0.38, 'DECK 2').place(b as never, 0, 0, 0, 0);
    expect(b.data.screens[0]?.kind).toBe('status');
  });
});
