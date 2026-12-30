import { ladderGeometry } from '../../render/ladder';
import type { LevelBuilder } from '../../game/level';
import { fringe, rime } from '../kit/ice';
import { boltCircle, Part, pol, rect, ringBar, shell, soaked } from '../kit/round';
import { BORE, boreMouth, innerRing, lines, MOUTH_RISE, QUENCH_WHITE, stains, THROAT, ties } from '../shared/main-bore';
import { channel, MOUTH, plan, polar } from './layout';

export const MOUTH_SPANS = 3, MOUTH_FOOT = -8.7;
export const mouthFloor = plan(channel.slice(0, MOUTH_SPANS + 1));
const { x, y, z } = MOUTH;
export const mouthHole = (r: number) => Array.from({ length: 96 }, (_, i) => polar(x, z, r, i * 3.75));

export function quenchMouth(b: LevelBuilder) {
  const base = MOUTH_FOOT + 0.2, lip = y - MOUTH_RISE, joint = -6.1, white = QUENCH_WHITE;
  const top = y - 0.46, reach = 0.95;
  // The guide owns the grip. Once covered, these rungs cannot be grabbed from the deck.
  ladderGeometry(top - base, false, (mat, geo) => b.geo(mat, geo.rotateY(Math.PI).translate(x, base, z + reach)));
  soaked(b, 'feed-lining', { round: { x, z, r: 0 }, wet: 0.66, runs: 0.5, drops: 0.5, soak: 0.24, chips: 0.5, lines: [joint], crust: 0.7 }, () => {
    const p = new Part();
    shell(p, BORE, { side: 'in', courses: [base, joint, lip], plates: 3, start: 71, paint: 'boreLining', weld: 'tank', step: 2.5, seed: 33 });
    p.add('hullBlack', ringBar(rect(0, BORE, base - 0.08, base), 0, 360, { step: 5 }), { shade: 0.04 });
    innerRing(p, joint, { lamps: [0], glow: { color: white, strength: 2.2 } });
    lines(p, 166, base, lip, [joint]);
    stains(p, joint, 31);
    ties(p, 90, base, top, reach);
    boreMouth(p, lip);
    p.add('castDark', ringBar(rect(1.41, 1.76, y - 0.18, y + 0.014), 0, 360, { bevel: 0.012 }), { wear: 1 });
    boltCircle(p, 1.59, y + 0.014, 32, 0.026, true, { stud: 0.012 });
    p.decal({ kind: 'stencil', text: 'QUENCH FEED', size: 0.19, worn: 0.25, color: 0xffcd68 }, 0, y + 0.012, 1.98, 0, -Math.PI / 2);
    p.place(b, [x, 0, z], 0, { shadow: false });
  });
  b.lamp([x + 0.65, joint, z], white, 17, 7);
  const ice = new Part();
  for (let a = 130; a < 410; a += 10) {
    const u = pol(THROAT, a, y - 0.08), v = pol(THROAT, a + 10, y - 0.08);
    rime(ice, u, v, { seed: a, r: 0.048 });
    fringe(ice, u, v, { max: 0.45, seed: a, cover: 0.65 });
  }
  ice.place(b, [x, 0, z]);
}
