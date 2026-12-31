import { describe, it, expect } from 'vitest';
import { Guide, aimAt, wrap, turnTime, turnCurve, barFraction, craneCurve, minJerk, sweep, type GuideOpts, type GuideLine, type Vec3 } from '../src/game/guided';
import { Dialogue } from '../src/game/dialogue';
import { T } from '../src/tuning';
import { heatReadoutBeat } from '../src/levels/hydroponics/heat-readout';

const G = T.guided;
const DT = 1 / 60;

/**
 * A stand-in Game: the player's eye and view, the real dialogue director (with a fixed-length voice per line), and the
 * game's half of the bargain: while the moment owns the camera, the view it asks for is the view the player has.
 */
function rig(o: { voice?: number; yaw?: number; pitch?: number } = {}) {
  const view = { yaw: o.yaw ?? 0, pitch: o.pitch ?? 0 };
  const eye: Vec3 = { x: 0, y: 1.6, z: 0 };
  let alive = true, voiceLeft = 0;
  const said: string[] = [], cut: string[] = [], cues: string[] = [];
  const d = new Dialogue({
    start: (l) => { said.push(l.text); voiceLeft = o.voice ?? 1.5; return true; },
    end: (l, c) => { if (c) cut.push(l.text); voiceLeft = 0; },
    voiceBusy: () => voiceLeft > 0,
  });
  const g = new Guide({
    eye: () => eye, view: () => ({ ...view }), alive: () => alive,
    say: (group, lines) => { for (const l of lines) d.say(l.who, l.text, { priority: 'story', group, after: l.after, onStart: l.onStart }); },
    pending: (group) => d.pending(group), cut: (group) => d.cut(group),
    cue: (k) => cues.push(k),
  });
  const input = { dYaw: 0, dPitch: 0, skip: false };
  const frames: { t: number; yaw: number; pitch: number; owns: boolean; bars: number; roll: number; lookScale: number; talking: boolean }[] = [];
  let t = 0;
  const step = () => {
    t += DT; voiceLeft -= DT;
    const f = g.update(DT, input);
    if (f.owns) { view.yaw = f.yaw; view.pitch = f.pitch; }
    else view.yaw -= input.dYaw * -f.lookScale; // free look (dYaw already signed as a turn)
    d.update(DT);
    frames.push({ t, yaw: f.yaw, pitch: f.pitch, owns: f.owns, bars: f.bars, roll: f.roll, lookScale: f.lookScale, talking: !!d.current });
    input.dYaw = 0; input.dPitch = 0;
    return f;
  };
  const run = (s: number) => { for (let i = 0; i < Math.round(s / DT); i++) step(); };
  const until = (cond: () => boolean, max = 60) => { for (let i = 0; i < max / DT && !cond(); i++) step(); return cond(); };
  return { g, d, view, eye, input, said, cut, cues, frames, step, run, until, kill: () => { alive = false; }, revive: () => { alive = true; } };
}
const behind: Vec3 = { x: 0, y: 1.6, z: 10 }; // yaw π: straight behind
const LINES: GuideLine[] = [
  { who: 'spark', text: 'The board. It read twenty-one eighty-four.' },
  { who: 'spark', text: 'Now it reads fourteen seventy-two.' },
];

describe('guided moment maths', () => {
  it('aims the way Player.forward looks: yaw 0 down -z, +yaw to the left, pitch up', () => {
    const e = { x: 0, y: 0, z: 0 };
    expect(aimAt(e, { x: 0, y: 0, z: -5 }).yaw).toBeCloseTo(0);
    expect(aimAt(e, { x: -5, y: 0, z: 0 }).yaw).toBeCloseTo(Math.PI / 2);
    expect(aimAt(e, { x: 5, y: 0, z: 0 }).yaw).toBeCloseTo(-Math.PI / 2);
    expect(aimAt(e, { x: 0, y: 5, z: -5 }).pitch).toBeCloseTo(Math.PI / 4);
  });
  it('wraps angles into (-π, π]', () => {
    expect(wrap(3 * Math.PI)).toBeCloseTo(Math.PI);
    expect(wrap(-Math.PI / 2 - 4 * Math.PI)).toBeCloseTo(-Math.PI / 2);
    expect(wrap(0.1 + 10 * Math.PI)).toBeCloseTo(0.1);
  });
  it('a bigger turn takes longer, within the clamps', () => {
    expect(turnTime(0.01)).toBe(G.turnMin);
    expect(turnTime(Math.PI / 2)).toBeGreaterThan(turnTime(Math.PI / 6));
    expect(turnTime(Math.PI)).toBeLessThanOrEqual(G.turnMax);
  });
  it('the turn curve starts and ends at rest, peaks early, and the yaw leads the pitch', () => {
    const c = turnCurve, e = 1e-3;
    expect(c(e).yaw - c(0).yaw).toBeLessThan(1e-4);
    expect(c(1).yaw - c(1 - e).yaw).toBeLessThan(1e-4);
    expect(c(0.5).yaw).toBeGreaterThan(0.5); // bias: past halfway by half time
    for (const u of [0.1, 0.25, 0.5, 0.75]) expect(c(u).yaw).toBeGreaterThan(c(u).pitch);
    expect(c(1).pitch).toBe(1);
    expect(minJerk(0)).toBe(0); expect(minJerk(1)).toBe(1);
  });
  it('letterboxes a 16:9 screen to 2.39:1, and never below the minimum on ultrawides', () => {
    expect(barFraction(1920, 1080)).toBeCloseTo((1 - 16 / 9 / 2.39) / 2, 4);
    expect(barFraction(3440, 1440)).toBe(G.barsMin);
  });
});

describe('a camera sweep', () => {
  const at = { x: 0, y: 0, z: 0 }, keys = [{ t: 1, eye: { x: -5, y: 0, z: 4 }, at }, { t: 3, eye: { x: 2, y: 0, z: 4 }, at }, { t: 5, eye: { x: 0, y: 0, z: 9 }, at }];
  const x = (t: number) => sweep(keys, t).eye.x;
  it('passes through every framing on time, and holds the first and the last', () => {
    for (const k of keys) expect(sweep(keys, k.t).eye.x).toBeCloseTo(k.eye.x);
    expect(x(-Infinity)).toBe(-5); expect(x(0)).toBe(-5); expect(x(99)).toBe(0);
  });
  it('never jumps in place or in speed', () => {
    const d = 0.01; let was = 0;
    for (let t = 0.5; t < 5.5; t += d) { const speed = (x(t + d) - x(t)) / d; expect(Math.abs(speed - was)).toBeLessThan(0.4); was = speed; }
  });
});

describe('guided moments', () => {
  it('reveals the readout on SPARK’s cue while the bars are up and the gameplay HUD is hidden', () => {
    const r = rig();
    let reveal: typeof r.g.frame | undefined;
    const beat = heatReadoutBeat({ unlockHeatReadout: () => { reveal ??= { ...r.g.frame }; } });
    r.g.start({ target: behind, lines: [beat.line], onEnd: beat.settle });
    expect(reveal).toBeUndefined();
    expect(r.until(() => !!reveal)).toBe(true);
    expect(r.said).toEqual(["…Then we stay cold. Check your HUD. That's how hot we look from out there."]);
    expect(reveal?.bars).toBeCloseTo(1);
    expect(reveal?.hud).toBeCloseTo(0);
  });

  it('settles the readout if you skip before SPARK reaches his cue', () => {
    const r = rig();
    let unlocked = false;
    const beat = heatReadoutBeat({ unlockHeatReadout: () => { unlocked = true; } });
    const scene = r.g.start({ target: behind, lines: [{ ...beat.line, after: 3 }], onEnd: beat.settle });
    r.step(); r.input.skip = true;
    expect(r.until(() => scene.reason === 'skipped')).toBe(true);
    expect(r.said).toEqual([]);
    expect(unlocked).toBe(true);
  });
  it('turns the short way round to a point behind, smoothly, with no overshoot, and lands on it', () => {
    const r = rig({ yaw: 0.2 });
    r.g.start({ target: behind });
    r.run(G.turnMax + 0.2);
    const owned = r.frames.filter((f) => f.owns);
    // monotonic: every step moves the same way, and no further than the target
    const steps = owned.slice(1).map((f, i) => wrap(f.yaw - owned[i].yaw));
    expect(steps.every((s) => s >= -1e-9)).toBe(true);
    expect(Math.abs(wrap(r.view.yaw - Math.PI))).toBeLessThan(1e-3);
    // starts gently: the first frame barely moves
    expect(Math.abs(steps[0])).toBeLessThan(0.01);
  });

  it('takes the short way round even from a wound-up yaw (many turns of the mouse)', () => {
    const r = rig({ yaw: 8 * Math.PI - 2.9 }); // ≈ -166°, wound four times
    r.g.start({ target: { x: -Math.sin(2.9), y: 1.6, z: -Math.cos(2.9) } }); // ≈ +166°: 28° away across the back
    r.run(1.5);
    const travelled = r.frames.filter((f) => f.owns).reduce((a, f, i, arr) => (i ? a + Math.abs(f.yaw - arr[i - 1].yaw) : 0), 0);
    expect(travelled).toBeLessThan(0.6);
    expect(Math.abs(wrap(r.view.yaw - 2.9))).toBeLessThan(1e-3);
  });

  it('owns the camera, letterboxes, speaks once the view lands, holds until the lines end, then hands back', () => {
    const r = rig({ voice: 1.5 });
    let ended: string | null = null, started = 0;
    const h = r.g.start({ target: behind, lines: LINES, onStart: () => started++, onEnd: (why) => { ended = why; } });
    expect(h.state).toBe('queued');
    r.step();
    expect(h.state).toBe('active'); expect(started).toBe(1); expect(r.cues).toEqual(['in']);
    const dur = turnTime(Math.PI);
    r.run(dur * G.lineAt - 0.05);
    expect(r.said).toEqual([]); // nothing said while the view is still swinging
    r.run(0.2);
    expect(r.said).toEqual([LINES[0].text]);
    expect(r.g.frame.bars).toBe(1); expect(r.g.frame.hud).toBe(0); expect(r.g.frame.lower).toBe(1);
    expect(r.until(() => !r.g.frame.owns)).toBe(true);
    expect(r.said).toEqual(LINES.map((l) => l.text));
    expect(ended).toBe('done'); expect(h.state).toBe('ended');
    // the hold outlasted the last line by the linger
    const lastWord = r.frames.filter((f) => f.talking).at(-1)!.t, released = r.frames.find((f) => f.t > lastWord && !f.owns)!.t;
    expect(released - lastWord).toBeGreaterThan(G.linger - 0.05);
    expect(released - lastWord).toBeLessThan(G.linger + 0.1);
    // bars ease out behind the returned control, the look ramps back in
    expect(r.g.frame.bars).toBeGreaterThan(0.9);
    r.run(G.barsOut + 0.05);
    expect(r.g.frame.bars).toBe(0); expect(r.g.frame.hud).toBe(1); expect(r.g.frame.lookScale).toBe(1);
    expect(r.g.busy).toBe(false);
  });

  it('a moment with no lines holds for T.guided.hold once it lands', () => {
    const r = rig();
    r.g.start({ target: { x: 0, y: 1.6, z: -10 } }); // dead ahead: a minimum turn
    r.step();
    r.until(() => !r.g.frame.owns);
    const owned = r.frames.filter((f) => f.owns).length * DT;
    expect(owned).toBeGreaterThan(G.turnMin + G.hold - 0.05);
    expect(owned).toBeLessThan(G.turnMin + G.hold + 0.1);
  });

  it('bars slide in and out without a jump', () => {
    const r = rig();
    r.g.start({ target: behind });
    r.run(8);
    const bars = r.frames.map((f) => f.bars);
    const jumps = bars.slice(1).map((b, i) => Math.abs(b - bars[i]));
    expect(Math.max(...jumps)).toBeLessThan(0.1);
    expect(Math.max(...bars)).toBe(1); expect(bars.at(-1)).toBe(0);
  });

  it('a tap of Space does nothing; holding it skips, cutting the line playing and every line still queued', () => {
    const r = rig({ voice: 4 });
    let ended: string | null = null;
    r.g.start({ target: behind, lines: LINES, onEnd: (w) => { ended = w; } });
    r.run(2);
    expect(r.said).toEqual([LINES[0].text]);
    // a tap
    for (let i = 0; i < 6; i++) { r.input.skip = true; r.step(); }
    r.input.skip = false; r.run(0.5);
    expect(r.g.frame.owns).toBe(true); expect(r.g.frame.skip.fill).toBe(0);
    // a hold
    r.input.skip = true;
    r.run(G.skipHold * 0.5);
    expect(r.g.frame.skip.held).toBe(true);
    expect(r.g.frame.skip.fill).toBeGreaterThan(0.4); expect(r.g.frame.owns).toBe(true);
    r.run(G.skipHold * 0.5 + 0.05);
    expect(ended).toBe('skipped');
    expect(r.g.frame.owns).toBe(false); expect(r.g.frame.skip.done).toBe(true);
    expect(r.cut).toEqual([LINES[0].text]);
    expect(r.d.current).toBeNull(); expect(r.d.pending('guide:m1')).toBe(0);
    expect(r.cues).toEqual(['in', 'skip', 'out']);
    r.input.skip = false; r.run(5);
    expect(r.said).toEqual([LINES[0].text]); // the second line never plays
    // a skip clears the bars faster than a moment that plays out
    const out = r.frames.filter((f) => !f.owns && f.bars > 0).length * DT;
    expect(out).toBeLessThanOrEqual(G.barsOutFast + DT);
  });

  it('Space already held as the moment begins (mid-jump) does not count until it is let go', () => {
    const r = rig();
    r.input.skip = true;
    r.g.start({ target: behind });
    r.run(2);
    expect(r.g.frame.owns).toBe(true); expect(r.g.frame.skip.fill).toBe(0);
    r.input.skip = false; r.step(); r.input.skip = true;
    r.run(G.skipHold + 0.05);
    expect(r.g.frame.owns).toBe(false);
  });

  it('cannot be skipped when the moment says so', () => {
    const r = rig();
    r.g.start({ target: behind, skippable: false, hold: 3 });
    r.step(); r.input.skip = true; r.run(2.5);
    expect(r.g.frame.owns).toBe(true); expect(r.g.frame.skip.show).toBe(0);
  });

  it('the skip prompt appears after a beat, not on the first frame', () => {
    const r = rig();
    r.g.start({ target: behind });
    r.step(); expect(r.g.frame.skip.show).toBe(0);
    r.run(G.promptDelay + 0.35); expect(r.g.frame.skip.show).toBe(1);
  });

  it('a real hit hands control straight back and lets the lines play on; a graze does not', () => {
    const r = rig({ voice: 1.2 });
    let ended: string | null = null;
    r.g.start({ target: behind, lines: LINES, onEnd: (w) => { ended = w; } });
    r.run(2);
    r.g.hurt(G.breakDamage * 0.4); r.step();
    expect(r.g.frame.owns).toBe(true);
    r.g.hurt(G.breakDamage * 0.7); r.step();
    expect(ended).toBe('interrupted'); expect(r.g.frame.owns).toBe(false);
    expect(r.cut).toEqual([]);
    r.run(5);
    expect(r.said).toEqual(LINES.map((l) => l.text));
  });

  it('dying after a hit broke the moment still silences its lines', () => {
    const r = rig({ voice: 3 });
    r.g.start({ target: behind, lines: LINES });
    r.run(2);
    r.g.hurt(G.breakDamage); r.step();
    expect(r.g.frame.owns).toBe(false); expect(r.cut).toEqual([]);
    r.run(1); expect(r.g.busy).toBe(false); expect(r.g.frame.bars).toBe(0); // long gone from the screen, still talking
    r.kill(); r.step();
    expect(r.cut).toEqual([LINES[0].text]); expect(r.d.pending('guide:m1')).toBe(0);
  });

  it('breakOnDamage: false sits through any amount of fire (the scan)', () => {
    const r = rig();
    r.g.start({ target: behind, breakOnDamage: false, grace: false });
    r.run(1); r.g.hurt(500); r.step();
    expect(r.g.frame.owns).toBe(true); expect(r.g.frame.grace).toBe(false);
  });

  it('robots hold fire (grace) while it owns the camera, by default', () => {
    const r = rig();
    expect(r.g.frame.grace).toBe(false);
    r.g.start({ target: behind }); r.step();
    expect(r.g.frame.grace).toBe(true);
    r.until(() => !r.g.frame.owns);
    expect(r.g.frame.grace).toBe(false);
  });

  it('death ends it at once and cuts its lines; one asked for while dead waits for the respawn', () => {
    const r = rig({ voice: 3 });
    let ended: string | null = null;
    r.g.start({ target: behind, lines: LINES, onEnd: (w) => { ended = w; } });
    r.run(2);
    r.kill(); r.step();
    expect(ended).toBe('died'); expect(r.g.frame.owns).toBe(false); expect(r.cut).toEqual([LINES[0].text]);
    const h = r.g.start({ target: behind });
    r.run(3);
    expect(h.state).toBe('queued'); expect(r.g.frame.bars).toBe(0);
    r.revive(); r.step();
    expect(h.state).toBe('active'); expect(r.g.frame.owns).toBe(true);
  });

  it('the leash: the mouse nudges the view a few degrees, softly limited, and it springs back', () => {
    const r = rig();
    r.g.start({ target: behind });
    r.run(turnTime(Math.PI) + 0.1);
    const settled = r.view.yaw;
    for (let i = 0; i < 30; i++) { r.input.dYaw = 0.05; r.step(); } // a hard, long shove: 1.5 rad of mouse
    const off = wrap(r.view.yaw - settled);
    expect(off).toBeGreaterThan(G.leashYaw * 0.8);
    expect(off).toBeLessThanOrEqual(G.leashYaw + 1e-9);
    r.run(G.leashHold * 0.5);
    expect(wrap(r.view.yaw - settled)).toBeCloseTo(off, 5); // holds a moment where you put it
    r.run(G.leashHold + G.leashReturn * 6);
    expect(Math.abs(wrap(r.view.yaw - settled))).toBeLessThan(0.01);
  });

  it('keeps a moving target framed during the hold', () => {
    const r = rig();
    const p = { x: 0, y: 1.6, z: -10 };
    r.g.start({ target: () => p, hold: 30 });
    r.run(1);
    for (let i = 0; i < 180; i++) { p.x -= 0.05; r.step(); } // drifting left at 3 m/s
    const want = aimAt(r.eye, p).yaw;
    expect(Math.abs(wrap(r.view.yaw - want))).toBeLessThan(0.05);
  });

  it('banks a little into a fast turn, the way it turns, and levels out', () => {
    const left = rig(); left.g.start({ target: { x: -10, y: 1.6, z: 0.5 } }); left.run(0.5);
    const right = rig(); right.g.start({ target: { x: 10, y: 1.6, z: 0.5 } }); right.run(0.5);
    expect(left.g.frame.roll).toBeGreaterThan(0.002); expect(right.g.frame.roll).toBeLessThan(-0.002);
    expect(Math.max(...left.frames.map((f) => Math.abs(f.roll)))).toBeLessThanOrEqual(G.maxLean);
    left.run(5); expect(left.g.frame.roll).toBe(0);
  });

  it('narrows the view on the hold and gives it back', () => {
    const r = rig();
    r.g.start({ target: behind, hold: 4 });
    r.run(3.5); expect(r.g.frame.zoom).toBeCloseTo(G.zoom, 3);
    r.until(() => !r.g.busy && r.g.frame.bars === 0); expect(r.g.frame.zoom).toBe(0);
  });

  it('mouse look comes back over a moment, not all at once', () => {
    const r = rig();
    r.g.start({ target: behind, hold: 0.1 });
    r.step(); expect(r.g.frame.lookScale).toBe(0);
    r.until(() => !r.g.frame.owns);
    expect(r.g.frame.lookScale).toBeLessThan(0.2);
    r.run(G.handover * 0.5); expect(r.g.frame.lookScale).toBeGreaterThan(0.2); expect(r.g.frame.lookScale).toBeLessThan(1);
    r.run(G.handover); expect(r.g.frame.lookScale).toBe(1);
  });

  it('with a camera of its own it cuts away, and the player comes back looking where they were', () => {
    const r = rig({ yaw: 0.7, pitch: -0.2 });
    const shot = { eye: { x: 5, y: 9, z: 5 }, at: { x: 0, y: 2, z: 0 } };
    const scene = r.g.start({ target: behind, camera: () => shot, lines: LINES });
    r.step();
    expect(r.g.frame.shot).toBeNull();
    expect(r.until(() => !!r.g.frame.shot)).toBe(true);
    expect(r.g.frame).toMatchObject({ shot, zoom: 0 }); // no zoom on top of the shot's own lens
    expect(r.g.frame.bars).toBeGreaterThan(0.95);
    expect(r.g.frame.dip).toBeGreaterThan(0.8); // the cut itself is hidden
    r.run(1);
    expect(r.g.frame.dip).toBe(0);
    r.input.dYaw = 0.5; r.step();
    expect(r.view).toEqual({ yaw: 0.7, pitch: -0.2 });
    expect(r.until(() => scene.state === 'ended')).toBe(true);
    expect(r.g.frame.shot).toBeNull();
    expect(r.view).toEqual({ yaw: 0.7, pitch: -0.2 });
    r.run(1);
    expect(r.g.frame).toMatchObject({ dip: 0, bars: 0 });
    expect(r.said).toEqual(LINES.map((l) => l.text));
  });

  it('a skip while the bars are still closing never shows the shot or a blink of black on the way out', () => {
    const r = rig();
    const scene = r.g.start({ target: behind, camera: () => ({ eye: behind, at: behind }) });
    r.run(0.2); scene.cancel(); r.step();
    expect(r.g.frame).toMatchObject({ shot: null, dip: 0 });
  });

  it('a crane starts from rest and is still moving long after', () => {
    const at = (t: number) => craneCurve(t, 4);
    expect(at(0)).toBe(0);
    expect(at(0.1)).toBeLessThan(0.001);
    expect(at(20) - at(19)).toBeGreaterThan(0.005);
    expect(at(200)).toBeLessThanOrEqual(1);
  });

  it('moments queue; the next follows straight on with the bars still up', () => {
    const r = rig();
    const order: string[] = [];
    const a = r.g.start({ target: behind, id: 'a', onStart: () => order.push('a') });
    const b = r.g.start({ target: { x: -10, y: 1.6, z: 0 }, id: 'b', onStart: () => order.push('b') });
    r.step();
    expect(a.state).toBe('active'); expect(b.state).toBe('queued');
    r.until(() => b.state === 'active');
    expect(order).toEqual(['a', 'b']);
    r.until(() => b.state === 'ended');
    // never a frame without bars, and only one 'in' cue for the pair
    const between = r.frames.filter((f) => f.t > 0.7);
    expect(Math.min(...between.map((f) => f.bars))).toBeGreaterThan(0.9);
    expect(r.cues.filter((c) => c === 'in')).toHaveLength(1);
    expect(Math.abs(wrap(r.view.yaw - Math.PI / 2))).toBeLessThan(1e-3);
  });

  it('a queued moment that is no longer worth playing is dropped', () => {
    const r = rig();
    let stale = false, why: string | null = null;
    r.g.start({ target: behind, hold: 0.5 });
    r.g.start({ target: behind, valid: () => !stale, onEnd: (w) => { why = w; } });
    stale = true;
    r.run(6);
    expect(why).toBe('cancelled'); expect(r.g.busy).toBe(false);
  });

  it('cancel(): drops a queued moment, or ends the running one with its lines', () => {
    const r = rig({ voice: 5 });
    const reasons: string[] = [];
    const opts = (o: Partial<GuideOpts>): GuideOpts => ({ target: behind, onEnd: (w) => reasons.push(w), ...o });
    const a = r.g.start(opts({ lines: LINES }));
    const b = r.g.start(opts({}));
    r.run(2);
    b.cancel(); expect(b.state).toBe('ended');
    a.cancel(); r.step();
    expect(reasons).toEqual(['cancelled', 'cancelled']);
    expect(r.cut).toEqual([LINES[0].text]); expect(r.g.frame.owns).toBe(false);
  });

  it('clear() (level teardown) forgets everything without callbacks', () => {
    const r = rig();
    let calls = 0;
    r.g.start({ target: behind, onEnd: () => calls++ }); r.g.start({ target: behind, onEnd: () => calls++ });
    r.run(1); r.g.clear();
    expect(calls).toBe(0); expect(r.g.busy).toBe(false);
    expect(r.g.frame).toMatchObject({ owns: false, bars: 0, hud: 1, zoom: 0, lookScale: 1 });
  });

  it('line cues fire as their line starts', () => {
    const r = rig({ voice: 1 });
    const at: number[] = [];
    r.g.start({ target: behind, lines: [{ who: 'spark', text: 'One.' }, { who: 'spark', text: 'Two.', onStart: () => at.push(r.said.length) }] });
    r.run(8);
    expect(at).toEqual([2]);
  });

  it('offers hold-to-skip over a scripted stretch with no camera: held, armed, drained, and gone when it ends', () => {
    const r = rig();
    let live = true, skipped = 0;
    r.input.skip = true; // already held when it is offered: doesn't count until let go
    r.g.offerSkip({ id: 'intro', live: () => live, skip: () => { skipped++; live = false; } }, r.input);
    r.run(G.skipHold * 1.5);
    expect(skipped).toBe(0); expect(r.g.frame.skip.fill).toBe(0);
    expect(r.g.frame.owns).toBe(false);
    expect(r.g.frame.skip.show).toBeGreaterThan(0.9); // the prompt is up, the camera is still the player's
    r.input.skip = false; r.run(0.2);
    r.input.skip = true; r.run(G.skipHold * 0.4);
    expect(r.g.frame.skip.held).toBe(true);
    r.input.skip = false; r.run(G.skipDrain + 0.05);
    expect(r.g.frame.skip.fill).toBe(0); // let go: it drains
    r.input.skip = true; r.run(G.skipHold + 0.05);
    expect(skipped).toBe(1); expect(r.cues).toEqual(['skip']);
    expect(r.g.frame.skip.done).toBe(true);
    r.run(0.5);
    expect(r.g.offered).toBe(null); expect(r.g.frame.skip.show).toBe(0);
    r.run(2); expect(skipped).toBe(1);
  });
  it('a skippable stretch that ends by itself drops its prompt, and yields to a moment holding the camera', () => {
    const r = rig();
    let live = true;
    r.g.offerSkip({ id: 'intro', live: () => live, skip: () => { throw new Error('not skipped'); } });
    r.run(1);
    expect(r.g.frame.skip.show).toBeGreaterThan(0.9);
    r.g.start({ target: behind, hold: 1 });
    r.input.skip = true; r.run(G.skipHold * 0.3); r.input.skip = false; // the moment owns the prompt now
    expect(r.g.offered).toBe('intro');
    live = false; r.run(5);
    expect(r.g.offered).toBe(null); expect(r.g.frame.skip.show).toBe(0);
  });
});
