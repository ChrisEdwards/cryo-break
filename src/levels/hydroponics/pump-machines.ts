// The Pump Hall's heroes (picture PH4): three vertical pumps, nine to eleven metres of cast volute, coupling housing and
// finned motor, each on its own machinery plinth. Every shape stays inside the footprint the blockout gave it, so its
// collider still tells the truth. y = 0 is the floor; a quarter turn of any angle here is +x, none is +z.
import * as THREE from 'three';
import { AMBER, bulkhead, JADE, lantern } from '../kit/fixtures';
import { fringe } from '../kit/ice';
import { boltRing, circleIce, nameplate } from '../kit/machines';
import { hash, Part, pick, type Paint } from '../kit/paint';
import { handle, hexBolt } from '../kit/panels';
import { gauge, pipe, support } from '../kit/pipes';
import { barX, box, plate, rod, tube, turn, type V2, type V3 } from '../kit/shape';

const TAU = Math.PI * 2;
/** The blockout's casing: a rectangle with its corners cut by a quarter of its short side. */
export const casingPlan = (w: number, l: number, inset = 0): V2[] => {
  const c = Math.min(w, l) * 0.25 - inset * 0.41, x = w / 2 - inset, z = l / 2 - inset;
  return [[-x + c, -z], [x - c, -z], [x, -z + c], [x, z - c], [x - c, z], [-x + c, z], [-x, z - c], [-x, -z + c]];
};
/** Work on each side of a plan facing out: x along the side, z away from the middle. */
function sides(plan: V2[], f: (length: number, at: THREE.Matrix4, i: number) => void) {
  plan.forEach((a, i) => {
    const c = plan[(i + 1) % plan.length]!, dx = c[0] - a[0], dz = c[1] - a[1];
    f(Math.hypot(dx, dz), new THREE.Matrix4().makeRotationY(Math.atan2(dz, -dx)).setPosition(c[0], 0, c[1]), i);
  });
}
/** An upright fin, its shape given as [out from the axis, up], turned about the axis. */
const fin = (shape: V2[], thick: number, angle: number) => plate(shape, thick, { back: true, c: 0.006 }).translate(0, 0, thick / 2).rotateY(angle - Math.PI / 2);
const polar = (angle: number, r: number, y: number): V3 => [Math.sin(angle) * r, y, Math.cos(angle) * r];

/** What a machine stands on: bolted steel with a rounded coping, a hatch, a louvre and taped corners. */
export function plinth(w: number, l: number, h: number, seed: number, frost = 0.3): Part {
  const p = new Part(), inner = casingPlan(w, l, 0.12);
  p.add('charcoal', plate(inner.map(([x, z]): V2 => [x, -z]), 0.05, { c: 0.01 }).rotateX(-Math.PI / 2).translate(0, h - 0.004, 0), { slide: true, frost: frost * 0.8 });
  sides(casingPlan(w, l, 0.03), (L, m, i) => {
    const q = new Part(), corner = i % 2 === 1;
    q.add('black', box(L, 0.12, 0.02, 0.001, { open: ['-z', '+x', '-x', '-y'] }).translate(L / 2, 0.06, -0.06), {});
    q.add(corner ? 'steelDark' : 'sageDark', box(L - 0.012, h - 0.2, 0.08, 0.012, { open: ['-z'], border: 0.25 }).translate(L / 2, 0.1 + (h - 0.2) / 2, -0.055), { slide: true, frost, shade: pick(0.9, 1.1, seed, i) });
    q.add('aluminiumDark', barX([[-0.12, h - 0.1], [-0.005, h - 0.1], [0.012, h - 0.085], [0.012, h - 0.012], [0, h + 0.004], [-0.14, h + 0.004]], L, { bevel: 0.006 }), { slide: true, frost: frost * 1.4 });
    if (corner) q.decal({ kind: 'hazard', w: L * 0.86, h: 0.16 }, L / 2, h - 0.24, -0.014);
    else {
      for (const x of [0.08, L - 0.08]) for (const y of [0.18, h - 0.2]) q.add('stainless', hexBolt(0.017).translate(x, y, -0.015), { frost });
      if (i % 4 === 0) {
        q.add('black', box(L * 0.42, 0.42, 0.004, 0.001, { open: ['-z'] }).translate(L * 0.31, 0.4, -0.012), {});
        for (let k = 0; k < 6; k++) q.add('galvDark', barX([[-0.012, 0.03], [0.014, 0], [0.014, -0.008], [-0.012, 0.022]], L * 0.42).translate(L * 0.1, 0.22 + k * 0.066, 0), { frost });
      } else {
        q.add('stainless', box(L * 0.36, h * 0.56, 0.03, 0.01, { open: ['-z'] }).translate(L * 0.7, h * 0.46, 0), { slide: true, frost });
        handle(q, L * 0.83, h * 0.46, 0.015, 0.13, frost);
      }
      q.decal({ kind: 'rust', w: L * 0.4, h: 0.3, seed: seed + i, strength: 0.5 }, L * 0.24, h * 0.36, i % 4 === 0 ? 0.016 : -0.014);
    }
    q.decal({ kind: 'frost', w: L * 0.98, h: 0.3, seed: seed + i * 3, strength: 0.7 }, L / 2, 0.24, 0.018);
    p.mergeAt(q, m);
  });
  return p;
}

export interface PumpOptions {
  /** Footprint and height of the casing it stands in for. */
  w: number; l: number; h: number;
  seed: number;
  tag: string;
  /** Which way the delivery pipe stands, and how high it goes. */
  riser: number; reach: number;
  /** The side the ladder climbs. */
  ladder: number;
  body?: Paint; motor?: Paint;
}
export const RISER_R = 0.34;
/** How far from the pump's axis its delivery pipe stands. */
export const riserOut = (o: Pick<PumpOptions, 'w' | 'l' | 'riser'>) => (Math.abs(Math.sin(o.riser)) > 0.5 ? o.w : o.l) / 2 - RISER_R - 0.1;

export function bigPump(o: PumpOptions): Part {
  const p = new Part(), { h, seed } = o, body: Paint = o.body ?? 'castTeal', pale: Paint = o.motor ?? 'castPale', cold = 0.42;
  const base = 0.8, S = Math.min(o.w, o.l) / 4.5, out = riserOut(o);
  p.merge(plinth(o.w, o.l, base, seed));

  // Skid: rolled beams each way on four rubber mounts, its corners taped.
  const sk = 1.5 * S, deck = base + 0.005, half = sk - 0.16;
  const section: V2[] = [[-0.1, 0], [0.1, 0], [0.1, 0.03], [0.02, 0.045], [0.02, 0.195], [0.1, 0.21], [0.1, 0.24], [-0.1, 0.24], [-0.1, 0.21], [-0.02, 0.195], [-0.02, 0.045], [-0.1, 0.03]];
  for (const s of [-1, 1]) {
    p.add('steel', barX(section, half * 2, { bevel: 0.005 }).translate(-half, deck, s * half), { slide: true, frost: cold, shade: 0.9 });
    p.add('steel', barX(section, half * 2, { bevel: 0.005 }).translate(-half, deck, s * half).rotateY(Math.PI / 2), { slide: true, frost: cold, shade: 0.9 });
    for (const t of [-1, 1]) {
      const q = new Part(), k = 0.36;
      q.add('steelDark', box(k, 0.27, k, 0.012, { open: ['-y'] }).translate(0, 0.135, 0), { slide: true, frost: cold });
      for (let e = 0; e < 4; e++) q.decal({ kind: 'hazard', w: 0.3, h: 0.14 }, Math.sin(e * Math.PI / 2) * k / 2, 0.14, Math.cos(e * Math.PI / 2) * k / 2, e * Math.PI / 2);
      for (let n = 0; n < 3; n++) q.add('rubber', turn([[0.05, 0], [0.135, 0.005], [0.165, 0.02], [0.172, 0.047], [0.165, 0.075], [0.135, 0.09], [0.05, 0.095]], 14, { soft: true }).translate(0, 0.27 + n * 0.095, 0), { frost: cold * 0.4 });
      q.add('castSteel', box(k, 0.045, k, 0.01).translate(0, 0.578, 0), { slide: true, frost: cold });
      q.add('stainless', hexBolt(0.05, 0.05).rotateX(-Math.PI / 2).translate(0, 0.6, 0), { frost: cold });
      q.add('stainless', rod(0.026, 0.13, 12).translate(0, 0.63, 0), { frost: cold });
      // The arm that carries the volute's foot out onto this mount.
      q.add(body, box(0.26, 0.09, half * 1.414 - 0.7 * S, 0.014).translate(0, 0.67, -(half * 1.414 - 0.7 * S) / 2 - 0.05).rotateY(Math.atan2(s, t)), { slide: true, frost: cold });
      p.merge(q, s * half, deck, t * half);
    }
  }

  // The volute: a snail whose radius grows round to the delivery nozzle, bolted down through a gasket.
  const foot = deck + 0.72, R = 1.28 * S, belly = foot + 1.1 * S, neck = foot + 2.5 * S;
  const disc = (y: number, thick: number, r: number, paint: Paint, frost: number, seg = 44) => p.add(paint, turn([[r * 0.55, y], [r - 0.012, y], [r, y + 0.012], [r, y + thick - 0.012], [r - 0.012, y + thick], [r * 0.55, y + thick]], seg), { slide: true, frost });
  disc(foot - 0.155, 0.075, R * 1.14, body, cold * 1.3); disc(foot - 0.08, 0.015, R * 1.12, 'rubber', 0, 36); disc(foot - 0.065, 0.075, R * 1.14, body, cold);
  boltRing(p, R * 1.05, foot + 0.01, 20, 0.036, cold);
  circleIce(p, R * 1.13, foot - 0.155, 0.36, seed, 11);
  const snail: V2[] = [[R * 0.88, foot], [R * 0.84, foot + 0.2], [R * 0.93, foot + 0.38 * S], [R * 1.08, foot + 0.6 * S], [R * 1.17, foot + 0.86 * S], [R * 1.19, belly], [R * 1.13, foot + 1.4 * S], [R, foot + 1.66 * S], [R * 0.86, foot + 1.9 * S], [R * 0.79, foot + 2.16 * S], [R * 0.77, neck]];
  const nozzleAt = o.riser - Math.PI / 2; // as `turn` measures round
  const grow = (a: number, i: number) => { const t = (((a - nozzleAt) % TAU) + TAU) % TAU / TAU, full = Math.sin(Math.PI * Math.min(1, Math.max(0, (i - 1) / 8))); return 1 + 0.13 * full * (t < 0.92 ? t : (1 - t) * 11.5); };
  p.add(body, turn(snail, 44, { soft: true, flute: grow }), { slide: true, frost: 0.2 });
  p.add(body, turn([[R * 1.1, belly - 0.035], [R * 1.29, belly - 0.035], [R * 1.3, belly - 0.025], [R * 1.3, belly + 0.025], [R * 1.29, belly + 0.035], [R * 1.1, belly + 0.035]], 44, { flute: (a) => grow(a, 5) }), { slide: true, frost: 0.24 });
  for (let i = 0; i < 26; i++) { const a = i / 26 * TAU, r = R * 1.255 * grow(a, 5); p.add('stainless', hexBolt(0.021).rotateX(-Math.PI / 2).translate(Math.cos(a) * r, belly + 0.035, -Math.sin(a) * r), { frost: 0.3 }); }
  for (let i = 0; i < 10; i++) {
    const a = (i + 0.5) / 10 * TAU;
    p.add(body, fin([[R * 0.7, foot], [R * 1.0, foot], [R * 0.98, foot + 0.22], [R * 1.17, foot + 0.62 * S], [R * 0.9, foot + 0.62 * S]], 0.05, a), { frost: cold });
    p.add(body, fin([[R * 0.9, foot + 1.28 * S], [R * 1.23, foot + 1.3 * S], [R * 1.08, foot + 1.72 * S], [R * 0.94, foot + 2.02 * S], [R * 0.93, neck - 0.08], [R * 0.7, neck - 0.08]], 0.05, a), { frost: 0.15 });
  }

  // Suction side: a big bolted blank facing the room, the thing PH4 stares at you with.
  const bore = 0.5 * S, face = o.riser + Math.PI, front = Math.min(out + 0.3, R * 1.72), q = new Part();
  const lathe = (s: V2[], seg = 34) => turn(s, seg).rotateX(Math.PI / 2);
  q.add(body, turn([[bore * 1.5, R * 0.75], [bore * 1.18, R * 1.12], [bore * 1.04, R * 1.28], [bore * 1.02, front - 0.08]], 34, { soft: true }).rotateX(Math.PI / 2), { slide: true, frost: 0.3 });
  q.add(body, lathe([[bore, front - 0.09], [bore * 1.44, front - 0.09], [bore * 1.46, front - 0.078], [bore * 1.46, front - 0.014], [bore * 1.44, front - 0.004], [bore, front - 0.004]]), { slide: true, frost: cold });
  q.add('castSteel', lathe([[bore, front + 0.004], [bore * 1.44, front + 0.004], [bore * 1.46, front + 0.014], [bore * 1.46, front + 0.066], [bore * 1.44, front + 0.078], [bore * 0.98, front + 0.078], [bore * 0.94, front + 0.05], [bore * 0.5, front + 0.062], [0, front + 0.066]]), { slide: true, frost: 0.34 });
  for (let i = 0; i < 16; i++) { const a = (i + 0.5) / 16 * TAU; q.add('stainless', hexBolt(0.034).translate(Math.cos(a) * bore * 1.25, Math.sin(a) * bore * 1.25, front + 0.078), { frost: cold }); }
  for (const a of [0.4, 0.4 + Math.PI / 2]) q.add('castSteel', box(bore * 1.8, 0.055, 0.05, 0.012, { open: ['-z'] }).rotateZ(a).translate(0, 0, front + 0.085), { frost: cold });
  handle(q, 0, 0, front + 0.1, 0.24, cold);
  q.merge(nameplate(`${o.tag} SUCTION`, ['INSPECTION BLANK', 'DRAIN BEFORE OPENING'], 0.32, 0.13), 0, -bore * 0.72, front + 0.066);
  fringe(q, [-bore, -bore * 1.05, front], [bore, -bore * 1.05, front], { max: 0.42, cover: 0.9, density: 16, seed });
  p.merge(q, 0, belly, 0, face);

  // Delivery: out of the snail, one tight bend, and straight up past the platform to the mains.
  const d = new Part(), rr = RISER_R, start = Math.max(R * 0.95, out - rr * 1.5);
  d.add(body, turn([[rr * 1.9, R * 0.5], [rr * 1.3, R * 0.95], [rr * 1.04, start], [rr * 1.02, start + 0.05]], 30, { soft: true }).rotateX(Math.PI / 2).translate(0, belly, 0), { slide: true, frost: 0.3 });
  const line = pipe(d, [[0, belly, start], [0, belly, out], [0, o.reach, out]], rr, { paint: 'pvcWhite', joint: 'castTeal', sweep: 1.35, flange: 3.1, seg: 26, frost: 0.22, caps: false, label: { text: 'BRINE', out: [0, 0, 1], every: 3.6 } });
  for (const s of [3.9, 6.4]) if (s < line.length - 1.4) support(d, line.station(s), rr, { kind: 'wall', reach: out - R * 0.8, toward: [0, 0, -1] });
  p.merge(d, 0, 0, 0, o.riser);

  // Coupling housing between two bolted joints: louvred guards over the shaft, and white access doors.
  const joint = (y: number, r: number, paint: Paint, n: number) => {
    for (const k of [-0.078, 0.003]) disc(y + k, 0.075, r, paint, 0.22, 40);
    boltRing(p, r * 0.945, y + 0.078, n, 0.026, 0.25);
  };
  joint(neck, R * 0.96, body, 18);
  const top = h - 0.8, motorH = Math.min(3.4, (top - neck) * 0.62), motor = top - motorH, rc = R * 0.76, tall = motor - neck;
  p.add(body, turn([[rc, neck + 0.07], [rc, neck + 0.2], [rc * 0.98, neck + 0.22], [rc * 0.98, motor - 0.24], [rc, motor - 0.22], [rc, motor - 0.07]], 40), { slide: true, frost: 0.14 });
  const H = Math.min(1.1, tall * 0.55 - 0.1), y0 = neck + 0.24;
  if (H > 0.35) for (let i = 0; i < 4; i++) {
    const g = new Part(), band = (y1: number, y2: number, r1: number, r2: number) => turn([[r1, y1], [r2, y1 + 0.008], [r2, y2 - 0.008], [r1, y2]], 8, { from: -0.36, arc: 0.72 });
    g.add(i % 2 ? 'whiteCool' : 'black', band(0, H, rc - 0.01, rc + (i % 2 ? 0.026 : 0.004)), { slide: true, frost: 0.2 });
    if (i % 2) for (const y of [0.12, H - 0.12]) g.add('stainless', box(0.03, 0.05, 0.1, 0.006).translate(rc + 0.02, y, 0.25), {});
    else for (let k = 0; k < 8; k++) g.add('steelDark', band((k + 0.2) * H / 8, (k + 0.65) * H / 8, rc, rc + 0.034), {});
    p.merge(g, 0, y0, 0, i * Math.PI / 2 + o.ladder + 0.1);
  }
  for (let i = 0; i < 4; i++) p.add(body, fin([[rc - 0.03, neck + 0.07], [rc + 0.17, neck + 0.07], [rc + 0.05, neck + 0.36], [rc + 0.05, motor - 0.4], [rc + 0.18, motor - 0.08], [rc - 0.03, motor - 0.08]], 0.05, i * Math.PI / 2 + o.ladder + 0.68), { frost: 0.12 });

  // Service platform: open grating on brackets, a rail with its yellow rubbed through, three caged lamps beneath.
  const py = neck + tall * 0.62, pr = Math.min(o.w, o.l) / 2 - 0.06, ri = rc + 0.16, notch = 0.2;
  const hoop = (r: number, y: number, w: number, t: number, paint: Paint, seg = 40, shadow?: false) => p.add(paint, turn([[r - w / 2, y - t], [r + w / 2, y - t], [r + w / 2, y], [r - w / 2, y]], seg), { slide: true, frost: 0.3, shadow });
  hoop(ri, py + 0.006, 0.05, 0.1, 'steel'); hoop(pr, py + 0.13, 0.012, 0.25, 'steel');
  for (let k = 1; k < 5; k++) hoop(ri + (pr - ri) * k / 5, py - 0.004, 0.012, 0.032, 'galv', 28, false);
  for (let i = 0; i < 46; i++) {
    const a = i / 46 * TAU, e = polar(a, pr * 0.93, 0), v = polar(o.riser, out, 0);
    const reach = Math.hypot(e[0] - v[0], e[2] - v[2]) < RISER_R + 0.2 ? Math.max(ri + 0.05, out - RISER_R - 0.16) : pr;
    p.add('galv', box(0.009, 0.045, reach - ri - 0.02, 0.001).translate(0, -0.024, (ri + reach) / 2).rotateY(a).translate(0, py, 0), { frost: 0.3, shadow: i % 3 ? false : undefined });
  }
  for (let i = 0; i < 8; i++) {
    const a = (i + 0.5) / 8 * TAU + o.ladder;
    p.add('steel', fin([[rc, py - 0.74], [rc + 0.07, py - 0.76], [pr - 0.03, py - 0.2], [pr - 0.03, py - 0.1], [rc, py - 0.1]], 0.03, a), { slide: true, frost: 0.3 });
  }
  const at = (t: number, y: number) => polar(o.ladder + notch + (TAU - 2 * notch) * t, pr - 0.04, py + y);
  for (const [y, r] of [[1.05, 0.026], [0.55, 0.018]] as const) p.add('galv', tube(Array.from({ length: 37 }, (_, i) => at(i / 36, y)), r, 7, { caps: true }), { frost: 0.35 });
  for (let i = 0; i <= 12; i++) {
    p.add('galv', rod(0.022, 1.05, 10).translate(...at(i / 12, 0)), { frost: 0.3 });
    if (hash(seed, i, 4) < 0.62) { const run = 0.036 + 0.04 * hash(seed, i), t = Math.min(1 - run / 2, Math.max(run / 2, i / 12)); p.add('yellow', tube([0, 1, 2, 3].map((k) => at(t + (k / 3 - 0.5) * run, 1.05)), 0.0275, 9, { caps: true }), { frost: 0.2, slide: true }); }
  }
  for (let i = 0; i < 3; i++) {
    const a = o.ladder + Math.PI / 3 + i * TAU / 3 + 0.1, r = (pr + rc) / 2 + 0.2;
    p.merge(lantern({ color: AMBER, strength: 2.6, frost: 0.2 }, 0.34), ...polar(a, r, py - 0.11), 0, Math.PI);
    p.wash(AMBER, 0.5, 2.0, 1.9, ...polar(a, rc + 0.075, py - 0.62), a);
  }
  // Ladder from the coping up through the gap in the rail.
  const lad = new Part(), up = py + 1.05 - base;
  for (const s of [-1, 1]) {
    lad.add('galv', tube([[s * 0.21, base, pr], [s * 0.21, base + up - 0.16, pr], [s * 0.21, base + up - 0.03, pr - 0.04], [s * 0.21, base + up, pr - 0.16], [s * 0.21, base + up, pr - 0.3]], 0.022, 10, { caps: true }), { frost: 0.3 });
    lad.add('steel', box(0.04, 0.05, pr - R * 0.75, 0.006).translate(s * 0.21, neck, (pr + R * 0.75) / 2), { frost: 0.3 });
  }
  for (let y = 0.28; y < up - 0.4; y += 0.29) lad.add('galv', rod(0.015, 0.42, 8).rotateZ(Math.PI / 2).translate(0.21, base + y, pr), { frost: 0.35 });
  p.merge(lad, 0, 0, 0, o.ladder);

  // The motor: a flared foot, forty-four fins, a grille band under the cowl and a dome white with frost.
  const rm = R * 0.9, f0 = motor + 0.78, f1 = top - 0.58;
  joint(motor, rm, pale, 16);
  p.add(pale, turn([[rm * 0.9, motor + 0.07], [rm * 0.94, motor + 0.18], [rm * 0.94, motor + 0.6], [rm * 0.99, motor + 0.68], [rm * 0.99, motor + 0.76], [rm * 0.87, motor + 0.8], [rm * 0.87, f1 - 0.03], [rm * 0.99, f1], [rm * 0.99, top - 0.5]], 44), { slide: true, frost: 0.16 });
  for (let i = 0; i < 44; i++) p.add(pale, fin([[rm * 0.85, f0], [rm * 0.99, f0], [rm * 1.04, f0 + 0.06], [rm * 1.04, f1 - 0.06], [rm * 0.99, f1], [rm * 0.85, f1]], 0.026, i / 44 * TAU), { frost: 0.2, shade: 0.94 + 0.1 * (i % 3) / 2 });
  p.add('black', turn([[rm * 0.9, top - 0.51], [rm * 0.9, top - 0.1]], 36), {});
  for (let k = 0; k < 6; k++) p.add('steelDark', turn([[rm * 0.95, 0], [rm * 0.97, 0], [rm * 0.97, 0.022], [rm * 0.95, 0.022]], 28).translate(0, top - 0.47 + k * 0.062, 0), { frost: 0.3 });
  for (let i = 0; i < 12; i++) p.add(pale, box(0.075, 0.42, 0.1, 0.012).translate(0, top - 0.31, rm * 0.96).rotateY((i + 0.5) / 12 * TAU), { frost: 0.35 });
  p.add(pale, turn([[rm * 0.9, top - 0.13], [rm * 1.05, top - 0.12], [rm * 1.07, top - 0.1], [rm * 1.07, top + 0.02], [rm * 1.04, top + 0.05], [rm * 0.99, top + 0.055]], 44), { slide: true, frost: 0.45 });
  const dome = h - 0.08 - top;
  p.add(pale, turn([[rm, top + 0.05], [rm * 0.98, top + dome * 0.3], [rm * 0.87, top + dome * 0.62], [rm * 0.66, top + dome * 0.84], [rm * 0.36, top + dome * 0.96], [0, top + dome]], 44, { soft: true }), { slide: true, frost: 0.44 });
  circleIce(p, rm * 1.07, top - 0.11, 0.26, seed + 40, 11);
  for (let i = 0; i < 4; i++) {
    const a = i * Math.PI / 2 + 0.4 + o.ladder, e = polar(a, rm * 1.03, 0);
    p.add('castSteel', box(0.13, 0.26, 0.1, 0.014).translate(0, top - 0.02, rm * 1.07).rotateY(a), { frost: 0.6 });
    p.add('stainless', rod(0.03, 0.2, 10).translate(e[0], top + 0.05, e[2]), { frost: 0.6 });
    p.add('stainless', tube(Array.from({ length: 13 }, (_, k): V3 => { const t = k / 12 * TAU; return [Math.sin(t) * 0.1, Math.cos(t) * 0.1, 0]; }), 0.026, 6).rotateY(a + Math.PI / 2).translate(e[0], top + 0.33, e[2]), { frost: 0.7 });
  }

  // Electrics: three terminal boxes and their armoured leads, clipped down the machine to the plinth.
  for (const [a, w, hh, wires] of [[o.ladder + 0.95, 0.52, 0.76, 4], [o.ladder - 0.85, 0.36, 0.46, 2], [o.ladder + 2.5, 0.44, 0.62, 3]] as const) {
    const e = new Part(), y = f0 + 0.62, z = rm * 1.02;
    e.add('castPale', box(w, hh, 0.24, 0.02, { open: ['-z'] }).translate(0, y, z + 0.12), { slide: true, frost: 0.2 });
    e.add('castPale', box(w + 0.03, hh + 0.03, 0.035, 0.012).translate(0, y, z + 0.255), { slide: true, frost: 0.2, shade: 1.06 });
    for (const sx of [-1, 1]) for (const sy of [-1, 1]) e.add('stainless', hexBolt(0.014).translate(sx * w * 0.43, y + sy * hh * 0.44, z + 0.272), {});
    e.decal({ kind: 'warning', title: '690 V', w: 0.2, h: 0.12 }, 0, y + hh * 0.14, z + 0.273);
    for (let k = 0; k < wires; k++) {
      const x = (k - (wires - 1) / 2) * 0.08;
      e.add('stainless', rod(0.037, 0.07, 10).translate(x, y - hh / 2 - 0.06, z + 0.12), {});
      const run: V3[] = [[x, y - hh / 2 - 0.05, z + 0.12], [x, f0 - 0.12, z + 0.1], [x, motor + 0.1, z + 0.08], [x, motor - 0.12, z + 0.07], [x, motor - 0.36, rc + 0.12], [x, neck + 0.4, rc + 0.1], [x, neck + 0.12, R + 0.05], [x, neck - 0.16, R + 0.04], [x, foot + 1.75 * S, R * 1.1], [x, foot + 1.4 * S, R * 1.3], [x, belly, R * 1.42], [x, foot + 0.5 * S, R * 1.36], [x, base, R * 1.36]];
      const curve = new THREE.CatmullRomCurve3(run.map((c) => new THREE.Vector3(...c)), false, 'centripetal').getPoints(20).map((c): V3 => [c.x, c.y, c.z]);
      e.add('rubber', tube(curve, 0.027, 6), { slide: true, frost: 0.18 });
    }
    for (const [cy, cz] of [[motor - 0.46, rc + 0.11], [neck + 0.5, rc + 0.1]] as const) e.add('stainless', box(wires * 0.08 + 0.05, 0.04, 0.09, 0.008).translate(0, cy, cz), {});
    p.merge(e, 0, 0, 0, a);
  }

  // Its name, its maker, a gauge at eye height and the light that says it still has power.
  p.merge(new Part().decal({ kind: 'stencil', text: o.tag, size: 0.42, color: 0x26322d, worn: 0.3 }, 0, 0, 0), ...polar(face, rm * 0.945, motor + 0.39), face);
  p.merge(nameplate('HEAVY WORKS', ['VERTICAL PUMP  VT-900', '1 150 l/s   62 m HEAD', 'RING MAIN'], 0.42, 0.24), ...polar(face + 0.72, R * 1.22, foot + 0.78 * S), face + 0.72);
  const g = polar(face + 0.75, R * 0.98, foot + 1.72 * S); gauge(p, g, polar(face + 0.75, 1, 0), { r: 0.1, unit: 'kPa', max: 900, value: 0, stem: 0.12, frost: 0.2 });
  p.merge(bulkhead({ color: JADE, strength: 1.4, frost: 0.2 }, 0.08), ...polar(face - 0.52, rm * 0.94, motor + 0.4), face - 0.52);
  return p;
}
