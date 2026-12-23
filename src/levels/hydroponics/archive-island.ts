// The sorting island: where everything in the room was handled, once, by somebody. Steel benches round a drum of drying
// cabinets, and on the benches facing the door the work as it was left, under the one warm lamp.
import * as THREE from 'three';
import type { LevelBuilder } from '../../game/level';
import { cards, speciesIndex, type Card } from '../../render/materials/accession';
import { ARCHIVE_FLOOR, CORE, CORE_TOP, ISLAND, ISLAND_TOP } from './archive-layout';
import { balance, bean, carryCase, countingMat, ledger, lensLamp, mug, sampleBoxes, vialRack, WARM } from './archive-props';
import { rime } from '../kit/ice';
import { hash, pick, Part, type Paint } from '../kit/paint';
import { hexBolt, panel } from '../kit/panels';
import { runs, type Run } from '../kit/run';
import { ball, barX, box, plate, rod, turn, type V2 } from '../kit/shape';
import { accessionTag, CARD, drawerFront, drawerTray, packet, type Print } from './seed-drawers';

const at = (run: Run, x: number, y: number, z: number, yaw = 0) => run.matrix.clone().multiply(new THREE.Matrix4().makeRotationY(yaw).setPosition(x, y, z));
const quad = (w: number, h: number, x: number, y: number, z: number) => new THREE.Matrix4().makeScale(w, h, 1).setPosition(x, y, z);

/** Bench cabinets below, steel top above. */
function bench(b: LevelBuilder, run: Run) {
  const p = new Part(), i = run.edge, L = run.length, y = ARCHIVE_FLOOR, top = ISLAND_TOP, n = Math.max(2, Math.round(L / 0.95)), w = (L - 0.16) / n, metal = { slide: true as const, frost: 0.12 };
  p.add('black', box(L, top - y - 0.05, 0.02, 0.001, { open: ['-z'] }).translate(L / 2, (y + top) / 2, -0.03), {});
  p.add('rubber', box(L, 0.1, 0.02, 0.003, { open: ['-z', '-y'] }).translate(L / 2, y + 0.05, -0.02), metal);
  for (let k = 0; k < n; k++) {
    const x0 = 0.08 + k * w, x1 = x0 + w, cx = x0 + w / 2, s = hash(i, k, 3), lo = y + 0.12, hi = top - 0.09;
    if (s < 0.4) {
      // Plan drawers: wide and shallow, for sheets and trays.
      const h = (hi - lo) / 5;
      for (let j = 0; j < 5; j++) {
        const cy = lo + (j + 0.5) * h;
        p.add('vaultGreen', box(w - 0.02, h - 0.012, 0.03, 0.006, { open: ['-z'], border: 0.25 }).translate(cx, cy, -0.004), { ...metal, shade: pick(0.86, 1.12, i, k, j) });
        p.add('stainless', barX([[0, 0.006], [0.013, 0.008], [0.019, 0.002], [0.018, -0.011], [0.022, -0.012], [0.024, 0.004], [0.016, 0.014], [0, 0.012]], 0.2, { bevel: 0.0008 }).translate(cx - 0.1, cy + 0.02, 0.011), {});
      }
    } else panel(p, s < 0.6 ? 'hatch' : s < 0.78 ? 'vent' : 'cabinet', x0, x1, lo, hi, s < 0.78 ? -0.026 : -0.1, { paint: 'vaultGreen', metal: 'aluminiumDark', seed: s, frost: 0.1 });
    if (k) p.add('aluminiumDark', box(0.035, hi - lo, 0.02, 0.004, { open: ['-z'] }).translate(x0, (lo + hi) / 2, 0), metal);
  }
  for (const x of [0.04, L - 0.04]) {
    p.add('aluminiumDark', box(0.1, top - y - 0.02, 0.04, 0.008, { open: ['-z'] }).translate(x, (y + top) / 2 - 0.01, 0), metal);
    for (let h = 0.18; h < 1; h += 0.26) p.add('stainless', hexBolt(0.011).translate(x, y + h, 0.02), {});
  }
  p.add('aluminium', box(L, 0.065, 0.024, 0.005, { open: ['-z', '+x', '-x'] }).translate(L / 2, top - 0.056, 0.004), metal);
  p.add('stainless', barX([[-0.02, -0.03], [0.03, -0.03], [0.038, -0.024], [0.038, -0.002], [0.032, 0.004], [-0.02, 0.004]], L + 0.03, { bevel: 0.003 }).translate(-0.015, top, 0), { slide: true });
  p.place(b, run.matrix);
}

/** A glazed bay of the drying cabinets: a framed door, and lit shelves of jars, envelopes and trays behind it. */
function glazed(p: Part, run: Run, k: number, x0: number, x1: number, lo: number, hi: number, prints: Print[]) {
  const i = run.edge, w = x1 - x0, cx = (x0 + x1) / 2, cy = (lo + hi) / 2, W = w - 0.012, H = hi - lo, bar = 0.055, back = -0.4, metal = { slide: true as const, frost: 0.1 };
  for (const [gx, gy, bw, bh] of [[0, H / 2 - bar / 2, W, bar], [0, -H / 2 + bar / 2, W, bar], [-W / 2 + bar / 2, 0, bar, H - 2 * bar], [W / 2 - bar / 2, 0, bar, H - 2 * bar]] as const)
    p.add('aluminium', box(bw, bh, 0.04, 0.007, { open: ['-z'] }).translate(cx + gx, cy + gy, 0.004), metal);
  const pane = (inset: number): V2[] => { const a = W / 2 - bar + inset, c = H / 2 - bar + inset; return [[-a, -c], [a, -c], [a, c], [-a, c]]; };
  p.add('rubber', plate(pane(0.004), 0.01, { holes: [pane(-0.01)], c: 0.003 }).translate(cx, cy, 0.018), {});
  p.ice(box(W - 2 * bar, H - 2 * bar, 0.004, 0.0005, { open: ['-z', '+x', '-x', '+y', '-y'] }).translate(cx, cy, 0.004), 0.1);
  p.add('stainless', box(0.022, 0.15, 0.03, 0.006).translate(x1 - 0.034, cy, 0.036), {});
  for (const h of [-0.36, 0.36]) p.add('stainless', rod(0.009, 0.07, 8).translate(x0 + 0.012, cy + h * H - 0.035, 0.028), {});
  p.add('cream', box(w, H, 0.01, 0.001, { open: ['-z'], border: 0.5 }).translate(cx, cy, back), { shade: 0.7, slide: true });
  for (const s of [-1, 1]) p.add('cream', box(0.01, H, -back - 0.03, 0.001).translate(cx + s * (w / 2 - 0.008), cy, back / 2 - 0.02), { shade: 0.55 });
  p.lens(box(W - 0.2, 0.014, 0.05, 0.003).translate(cx, hi - bar - 0.012, -0.07), WARM, 4);
  const rows = 4, sh = (H - bar) / rows;
  for (let j = 0; j < rows; j++) {
    const sy = lo + bar * 0.6 + j * sh, kind = Math.floor(hash(i, k, j, 6) * 3);
    p.add('stainless', box(w - 0.03, 0.008, -back - 0.09, 0.002).translate(cx, sy, back / 2 - 0.03), { shade: 0.8, slide: true });
    if (j < rows - 1) p.lens(box(W - 0.24, 0.004, 0.012, 0.001).translate(cx, sy + sh - 0.009, -0.055), WARM, 2.2);
    for (let x = x0 + 0.075, m = 0; x < x1 - 0.1; m++) {
      const id = i * 997 + k * 131 + j * 29 + m, q = hash(id, 7);
      const label = (lw: number, lh: number, ly: number, lz: number, lean = 0, dx = 0) => prints.push({ at: run.matrix.clone().multiply(new THREE.Matrix4().makeRotationX(lean).multiply(new THREE.Matrix4().makeScale(lw, lh, 1)).setPosition(x + dx, ly, lz)), card: { number: 410000 + id, species: id % 48, note: q < 0.6 ? id % 31 : -1, age: pick(0, 0.7, id, 8) } });
      if (kind === 0) {
        // Jars: glass over seed, tin lid, a label pasted on.
        const r = pick(0.036, 0.05, id), h = Math.min(sh - 0.07, pick(0.11, 0.2, id, 2)), z = back + 0.13 + q * 0.09;
        p.add((['cream', 'copper', 'verdigris', 'amber', 'jacketGrey', 'vaultGreen'] as const)[Math.floor(hash(id, 4) * 6)]!, rod(r * 0.92, h * pick(0.35, 0.85, id, 3), 12, 0.004).translate(x, sy + 0.006, z), { shade: 0.6 + 0.2 * (id % 3), slide: true });
        p.ice(turn([[r * 0.9, 0], [r, 0.006], [r, h * 0.84], [r * 0.8, h * 0.94]], 14, { soft: true }).translate(x, sy + 0.004, z), 0.3);
        p.add('aluminium', rod(r * 0.84, 0.018, 14).translate(x, sy + h * 0.94, z), { shade: 0.75 + 0.15 * (id % 3) });
        label(r * 1.25, r * 0.62, sy + h * 0.42, z + r + 0.002); x += r * 2 + pick(0.012, 0.04, id, 9);
      } else if (kind === 1) {
        for (let e = 0, n = 3 + Math.floor(q * 5); e < n; e++) p.add(e % 3 ? 'cream' : 'quilt', packet(id + e, 0.1, 0.13).rotateX(-0.2 + e * 0.012).rotateY(pick(-0.05, 0.05, id, e)).translate(x + 0.02, sy + 0.006, -0.11 - e * 0.026), { shade: 0.65 + 0.1 * (e % 4), slide: true });
        label(0.078, 0.03, sy + 0.08, -0.115, -0.2, 0.02); x += 0.125;
      } else {
        p.add('aluminiumDark', box(0.17, 0.03, 0.22, 0.004).translate(x + 0.045, sy + 0.02, back / 2 - 0.02), { slide: true, shade: 0.8 + 0.1 * (id % 3) });
        for (let e = 0; e < 14; e++) p.add(id % 2 ? 'cream' : 'verdigris', bean(0.009, id + e, false).translate(x + 0.045 + pick(-0.07, 0.07, id, e), sy + 0.034, back / 2 - 0.02 + pick(-0.09, 0.09, id, e, 2)), { shade: 0.7 + 0.2 * (e % 3) });
        label(0.07, 0.022, sy + 0.021, back / 2 + 0.092, 0, 0.045); x += 0.2;
      }
    }
  }
}

/** One side of the drying cabinets. The two toward the door are lit, and full. */
function cabinet(b: LevelBuilder, run: Run, prints: Print[]) {
  const p = new Part(), i = run.edge, L = run.length, y0 = ISLAND_TOP + 0.004, y1 = CORE_TOP, metal = { slide: true as const, frost: 0.1 }, n = Math.max(2, Math.round(L / 0.95)), w = (L - 0.14) / n, lo = y0 + 0.13, hi = y1 - 0.17;
  p.add('aluminiumDark', box(L, 0.13, 0.04, 0.008, { open: ['-z', '-y'] }).translate(L / 2, y0 + 0.065, -0.004), metal);
  p.add('aluminiumDark', box(L, 0.17, 0.045, 0.008, { open: ['-z'] }).translate(L / 2, y1 - 0.085, -0.004), metal);
  p.add('aluminium', box(L + 0.08, 0.045, 0.09, 0.01, { open: ['-z'] }).translate(L / 2, y1 - 0.012, 0.01), { slide: true, frost: 0.45 });
  for (const x of [0.035, L - 0.035]) p.add('aluminiumDark', box(0.09, y1 - y0, 0.05, 0.01, { open: ['-z'] }).translate(x, (y0 + y1) / 2, 0), metal);
  if (i === PINNED) pinboard(p, run, lo, hi, prints);
  else for (let k = 0; k < n; k++) {
    const x0 = 0.07 + k * w, s = hash(i, k, 5);
    if (i < 2) { glazed(p, run, k, x0, x0 + w, lo, hi, prints); continue; }
    p.add('black', box(w, hi - lo, 0.01, 0.001, { open: ['-z'] }).translate(x0 + w / 2, (lo + hi) / 2, -0.035), {});
    panel(p, s < 0.7 ? 'hatch' : 'vent', x0, x0 + w, lo, hi, -0.03, { paint: 'vaultGreen', metal: 'aluminiumDark', seed: s, frost: 0.12 });
  }
  p.place(b, run.matrix);
}

/** The west side is where they pinned things up: every card that came back with something good to say. */
const PINNED = 3, FAVOURITES = ['Triticum aestivum', 'Pisum sativum', 'Solanum lycopersicum', 'Malus domestica', 'Helianthus annuus', 'Quercus robur', 'Zea mays'];
function pinboard(p: Part, run: Run, lo: number, hi: number, prints: Print[]) {
  const L = run.length;
  p.add('jacketGrey', box(L - 0.16, hi - lo, 0.02, 0.004, { open: ['-z'], border: 0.3 }).translate(L / 2, (lo + hi) / 2, -0.004), { slide: true, shade: 0.8 });
  for (let k = 0; k < 46; k++) {
    const big = hash(k, 40) < 0.3, w = big ? 0.2 : 0.125, h = big ? 0.078 : 0.05, x = pick(0.24, L - 0.24, k, 41), y = pick(lo + 0.08, hi - 0.08, k, 42), z = 0.0075 + k * 0.00022;
    prints.push({ at: run.matrix.clone().multiply(new THREE.Matrix4().makeRotationZ(pick(-0.12, 0.12, k, 43)).multiply(new THREE.Matrix4().makeScale(w, h, 1)).setPosition(x, y, z)), card: { number: 400100 + k * 311, species: speciesIndex(FAVOURITES[k % 7]!), note: (k * 5 + 1) % 31, age: pick(0.1, 0.9, k, 44) } });
    p.add(k % 5 ? 'stainless' : 'red', ball(0.0055, 7, 5).translate(x, y + h * 0.36, z + 0.003), {});
  }
}

export function buildIsland(b: LevelBuilder) {
  const prints: Print[] = [], outer = runs(ISLAND, { outside: true, face: 0 }), inner = runs(CORE, { outside: true, face: 0 });
  const side = (edge: number) => outer.find((r) => r.edge === edge)!;
  for (const run of outer) bench(b, run);
  for (const run of inner) cabinet(b, run, prints);
  // Tops, cut to the outline: brushed steel to work on, frosted sheet over the cabinets.
  const lid = (outline: typeof ISLAND, y: number, paint: Paint, frost: number, shade = 1) =>
    new Part().add(paint, plate(outline.map(([x, z]): V2 => [x, -z]).reverse(), 0.02, { c: 0.002 }).rotateX(-Math.PI / 2).translate(0, y, 0), { slide: true, frost, shade }).place(b, [0, 0, 0]);
  lid(ISLAND, ISLAND_TOP + 0.002, 'aluminium', 0.14, 0.66); lid(CORE, CORE_TOP + 0.002, 'aluminiumDark', 0.55);
  const ice = new Part();
  for (const run of inner) { const [a, c] = [run.at(0, CORE_TOP + 0.012, 0.04), run.at(run.length, CORE_TOP + 0.012, 0.04)]; rime(ice, a, c, { r: 0.034, seed: run.edge + 2, cover: 0.85, needles: 9 }); }
  // Nobody has leaned on the back benches for eleven years.
  for (const run of outer) if (run.edge > 1) rime(ice, run.at(0.05, ISLAND_TOP + 0.008, 0.026), run.at(run.length - 0.05, ISLAND_TOP + 0.008, 0.026), { r: 0.024, seed: run.edge, cover: 0.7, needles: 8 });
  ice.place(b, [0, 0, 0]);

  const y = ISLAND_TOP + 0.004, right = side(0), left = side(1), L = left.length;
  const put = (run: Run, x: number, z: number, yaw: number, build: (p: Part, m: THREE.Matrix4) => void) => { const m = at(run, x, y, z, yaw), p = new Part(); build(p, m); p.place(b, m); };
  const bean409: Card = { number: 409338, species: speciesIndex('Phaseolus vulgaris'), note: 1, age: 0.3 };
  // The work, as you see it from the door: the lamp at the island's corner with the count beneath it.
  put(right, 1.56, -0.5, Math.PI, (p) => { const lamp = new Part(); lensLamp(lamp); p.mergeAt(lamp, new THREE.Matrix4().makeScale(1.3, 1.3, 1.3)); });
  put(right, 0.92, -0.32, 0.06, (p, m) => { countingMat(p); accessionTag(b, m.clone().multiply(new THREE.Matrix4().makeRotationX(-Math.PI / 2).setPosition(0.37, 0.004, -0.1)), bean409, { print: prints, tilt: 0.3, string: 0.03, width: 0.06 }); });
  put(right, 2.14, -0.36, -0.1, (p, m) => ledger(p, prints, m));
  put(right, 1.78, -0.22, 0.7, mug);
  put(right, 2.75, -0.5, 0.12, balance);
  put(right, 3.4, -0.4, -0.2, (p, m) => sampleBoxes(p, prints, m, 3));
  // A drawer brought over to be gone through, and what it is being checked against.
  put(left, L - 0.72, -0.12, 0.16, (p, m) => {
    const lift = new THREE.Matrix4().makeTranslation(0, 0.122, 0), here = m.clone().multiply(lift);
    for (const [paint, g] of drawerFront(true)) p.add(paint, g.applyMatrix4(lift), {});
    p.mergeAt(drawerTray(0.42, 'packets', 91, { print: (q, k) => prints.push({ at: here.clone().multiply(q).multiply(quad(0.092, 0.04, 0, 0, 0)), card: { ...bean409, note: hash(k, 77) < 0.4 ? k % 31 : -1 } }) }), lift);
    prints.push({ at: here.clone().multiply(quad(CARD[0], CARD[1], 0, CARD[2], 0.0205)), card: { ...bean409, note: 14, age: 0.5 } });
  });
  put(left, L - 1.3, -0.42, -0.08, (p) => vialRack(p, 8, 3, 5));
  put(left, L - 1.95, -0.46, 0.1, (p) => carryCase(p, 0.52, 0.2, 0.34));
  put(left, L - 2.7, -0.42, -0.14, (p, m) => sampleBoxes(p, prints, m, 8));
  // Round the back, where nobody sat: what was waiting its turn.
  for (const [edge, x, kind] of [[2, 1.2, 0], [2, 2.6, 1], [2, 3.7, 0], [3, 0.9, 1], [3, 2.6, 2], [4, 1.1, 0], [4, 2.4, 2], [5, 1.6, 1], [5, 3.0, 0], [5, 4.2, 2]] as const) {
    if (x > side(edge).length - 0.4) continue;
    put(side(edge), x, -0.45, pick(-0.25, 0.25, edge, x), (p, m) => { if (kind === 0) sampleBoxes(p, prints, m, edge * 7 + x); else if (kind === 1) carryCase(p, 0.46, 0.17, 0.3); else vialRack(p, 7, 4, edge + x); });
  }
  b.live(cards(prints, 'island cards'), right.at(1, ISLAND_TOP, 0));
}
