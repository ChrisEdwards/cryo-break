// The inside of the irrigation main, for both ends of the climb between Hydroponics and the Foundry: its bolted joint rings,
// instrument lines, ladder ties and the throat it ends in. Built round the origin at world height, like kit/round.ts.
import * as THREE from 'three';
import { AMBER, bulkhead, type Glow } from '../kit/fixtures';
import { fringe, rime } from '../kit/ice';
import { pick, type Paint } from '../kit/paint';
import { hexBolt } from '../kit/panels';
import { box, plate as cutPlate, rod } from '../kit/shape';
import { boltCircle, clear, facing, grating, Part, pol, pool, print, rect, ringBar, type Gap } from '../kit/round';
import { risers } from '../hydroponics/main-pipe';
import { RISER_RUNGS, SKIN } from '../hydroponics/riser-layout';

/** The lining's radius, and the throat's: what you squeeze through at the top. */
export const BORE = SKIN.inner, THROAT = 1.2;
const R = BORE;

/** A joint seen from inside: a bright machined ring standing off the lining, bolted through from below. */
export function innerRing(p: Part, y: number, o: { glow?: Glow; lamps?: number[]; gaps?: Gap[] } = {}) {
  const inner = 1.6, h = 0.1;
  for (const [a, c] of clear(y, o.gaps)) {
    p.add('stainless', ringBar([[inner, y - h], [R + 0.02, y - h], [R + 0.02, y + h * 0.7], [inner + 0.035, y + h * 0.7], [inner, y + h * 0.35]], a, c, { bevel: 0.009, step: 2.5 }), { slide: true, shade: pick(0.94, 1.06, y) });
    p.add('rubber', ringBar(rect(inner + 0.05, R, y - h - 0.012, y - h), a, c, { bevel: 0.003, step: 3 }), {});
    p.add('stainless', ringBar(rect(inner + 0.07, R + 0.01, y - h - 0.04, y - h - 0.012), a, c, { bevel: 0.005, step: 2.5 }), { slide: true, shade: 1.1, wear: 1 });
  }
  boltCircle(p, inner + 0.12, y - h - 0.04, 24, 0.034, false, { gaps: o.gaps });
  for (const deg of o.lamps ?? []) {
    const cage = bulkhead({ color: AMBER, strength: 2.1, housing: 'castDark', ...o.glow }, 0.085);
    pool(p, o.glow?.color ?? AMBER, 0.13, 1.5, 1.3, R, deg, y - 0.42, 'in');
    p.mergeAt(cage, facing(inner + 0.004, deg, y - 0.015, 'in'));
  }
}

/** Arms that tie a ladder to the wall behind it. `deg` is where it stands, `rungs` metres off the axis, its back to the wall. */
export function ties(p: Part, deg: number, y0: number, y1: number, rungs = RISER_RUNGS) {
  for (let y = y0 + 0.7; y < y1 - 0.2; y += 1.66) for (const s of [-1, 1]) {
    const back = Math.sqrt(R * R - 0.52 * 0.52) - rungs, q = new Part();
    q.add('stainless', box(0.05, 0.05, back, 0.005).translate(0, 0, back / 2), { slide: true });
    q.add('stainless', cutPlate([[0, -0.03], [back * 0.8, -0.03], [back * 0.8, -0.05], [0.02, -0.2], [0, -0.2]], 0.01, { back: true, c: 0.002 }).rotateY(-Math.PI / 2).rotateY(Math.PI).translate(s * 0.005, 0, back), {});
    q.add('stainless', box(0.13, 0.34, 0.018, 0.005).translate(0, -0.06, back - 0.02), { slide: true });
    for (const h of [0.07, -0.19]) q.add('stainless', hexBolt(0.0125).rotateY(Math.PI).translate(0, h, back - 0.029), {});
    q.add('stainless', box(0.09, 0.1, 0.05, 0.006).translate(0, 0, 0.03), {});
    const m = facing(rungs, deg, y).multiply(new THREE.Matrix4().makeTranslation(s * 0.52, 0, 0));
    p.mergeAt(q, m);
  }
}

/** Instrument lines on the wall: a blue air line, a red fire-water line, signal cable in yellow and black. */
export function lines(p: Part, deg: number, y0: number, y1: number, rings: number[]) {
  const pipes = [{ r: 0.034, paint: 'pvcBlue' as const }, { r: 0.034, paint: 'red' as const }, { r: 0.011, paint: 'amber' as const }, { r: 0.014, paint: 'rubber' as const }];
  risers(p, R, deg, y0, y1, pipes, { side: 'in', every: 0.92, phase: 0.36 });
  for (const y of rings) p.mergeAt(new Part().add('rubber', box(0.27, 0.36, 0.11, 0.012).translate(0, -0.02, 0.05), {}).add('stainless', box(0.31, 0.026, 0.12, 0.004).translate(0, 0.17, 0.05), {}).add('stainless', box(0.31, 0.026, 0.12, 0.004).translate(0, -0.21, 0.05), {}), facing(R, deg, y, 'in'));
}
export const stains = (p: Part, y: number, seed: number, n = 9) => {
  for (let i = 0; i < n; i++) {
    const h = pick(0.4, 1.5, seed, i), kind = i % 3 === 1 ? 'rust' as const : 'leak' as const;
    print(p, { kind, w: pick(0.14, 0.34, seed, i, 1), h, seed: i, strength: pick(0.4, 0.85, seed, i, 2) }, R, i * 360 / n + pick(-12, 12, seed, i, 3), y - 0.13 - h / 2, 'in');
  }
};


/** From the bore's lip up to the quench channel's floor. */
export const MOUTH_RISE = 1.15, QUENCH_WHITE = 0xd6edff;
/** The mouth: the pipe steps in to the quench channel's throat. `mouth` is the height of the bore's lip. */
export function boreMouth(p: Part, mouth: number) {
  p.add('stainless', ringBar([[1.5, mouth], [R + 0.02, mouth], [R + 0.02, mouth + 0.16], [1.5, mouth + 0.16]], 0, 360, { bevel: 0.012 }), { slide: true });
  boltCircle(p, 1.64, mouth, 32, 0.02, false);
  p.add('castDark', ringBar([[1.34, mouth + 0.12], [1.56, mouth + 0.12], [1.56, mouth + 0.42], [1.34, mouth + 0.42]], 0, 360, { bevel: 0.015 }), { slide: true });
  p.add('steelDark', ringBar([[1.2, mouth + 0.38], [1.42, mouth + 0.38], [1.42, mouth + 1.15], [1.2, mouth + 1.15]], 0, 360, { bevel: 0.015 }), { slide: true });
  for (const h of [0.6, 0.85]) p.add('steelDark', ringBar(rect(1.14, 1.22, mouth + h - 0.03, mouth + h + 0.03), 0, 360, { bevel: 0.01 }), {});
}
/** Where the mouth comes out: the bolted ring let into the quench channel's floor at height `y`, and the ice round the throat. */
export function boreRim(p: Part, y: number) {
  p.add('castDark', ringBar(rect(1.41, 1.76, y - 0.18, y + 0.014), 0, 360, { bevel: 0.012 }), { wear: 1 });
  boltCircle(p, 1.59, y + 0.014, 32, 0.026, true, { stud: 0.012 });
}
export function throatIce(p: Part, y: number) {
  for (let a = 130; a < 410; a += 10) {
    const u = pol(THROAT, a, y - 0.08), v = pol(THROAT, a + 10, y - 0.08);
    rime(p, u, v, { seed: a, r: 0.048 });
    fringe(p, u, v, { max: 0.45, seed: a, cover: 0.65 });
  }
}
/** The grate over the mouth, flat, its middle at the origin and its hinge at -`GRATE.r` along x. It stands open at `GRATE.open`
 * when you climb out, and falls shut behind you. */
export const GRATE = { r: 1.19, open: 1.48, lift: 0.024 } as const;
export function feedGrate(orange: Paint = 'foundryOrange') {
  const { r } = GRATE, grate = new Part();
  grating(grate, 0.14, r, 0, 360, 0, { pitch: 0.085, cross: 0.14, depth: 0.046, frame: 'railSteel' });
  grate.add(orange, ringBar(rect(0, 0.14, -0.05, 0.006), 0, 360, { bevel: 0.006 }), { wear: 0.7 });
  for (const dz of [-0.24, 0.24]) grate.add('cutSteel', rod(0.055, 0.28, 12).rotateX(Math.PI / 2).translate(-r, 0, dz));
  return grate;
}
