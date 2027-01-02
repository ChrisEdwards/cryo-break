// Level 4 is still a drawing. This walks the map's own floors, so a gap, a missed pad or a low ceiling shows before anyone builds it.
// Once the level has a layout.ts, test that instead and delete this.
import { describe, expect, it } from 'vitest';
import { JUMP_HEADROOM } from '../src/game/level';
import { T } from '../src/tuning';

type V2 = [number, number];
type Floor = { k: number; poly: V2[]; h0: number; h1: number; a?: number; b?: number; r0?: number; r1?: number };
type Leg = [string, [number, number, number][]];
const html = Object.values(import.meta.glob<string>('../public/level-4-map.html', { query: '?raw', import: 'default', eager: true }))[0]!;
const data = html.slice(html.indexOf("'use strict';"), html.indexOf('const NS ='));
const { rooms, floors, go, back, pads } = new Function(`${data}; return { rooms, floors, go, back, pads };`)() as {
  rooms: { id: string; poly: V2[] }[]; floors: Floor[]; go: Leg[]; back: Leg[]; pads: [number, [number, number, number], [number, number, number]][];
};

const SLAB = 0.5, STEP = 0.45;
function inside([x, z]: V2, q: V2[]) {
  let c = false;
  for (let i = 0, j = q.length - 1; i < q.length; j = i++) {
    const [ax, az] = q[i]!, [bx, bz] = q[j]!;
    if (az > z !== bz > z && x < ((bx - ax) * (z - az)) / (bz - az) + ax) c = !c;
  }
  return c;
}
/** The height of floor `f` at a point, or undefined when it isn't there. */
function heightAt(f: Floor, p: V2): number | undefined {
  if (f.r0 === undefined) return inside(p, f.poly) ? f.h0 : undefined;
  const r = Math.hypot(...p), a = (Math.atan2(p[0], p[1]) * 180) / Math.PI;
  if (r < f.r0 - 0.01 || r > f.r1! + 0.01) return undefined;
  const turn = [a, a + 360].find((v) => v >= f.a! - 0.05 && v <= f.b! + 0.05);
  return turn === undefined ? undefined : f.h0 + ((f.h1 - f.h0) * (turn - f.a!)) / (f.b! - f.a!);
}
const floorsAt = (p: V2) => floors.flatMap((f) => { const h = heightAt(f, p); return h === undefined ? [] : [h]; });

describe('Level 4 map', () => {
  for (const [name, legs] of [['to your home', go], ['on to the tram', back]] as const)
    for (const side of [-0.8, 0, 0.8])
      it(`has floor all the way ${name}, ${side} m off the line`, () => {
        const pts = legs.flatMap(([id, p]) => p.map((q) => ({ id, q }))), faults: string[] = [];
        let y = pts[0]!.q[2];
        for (let i = 1; i < pts.length; i++) {
          const [a, b] = [pts[i - 1]!.q, pts[i]!.q], run = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.ceil(run / 0.2);
          const off: V2 = [(-(b[1] - a[1]) / run) * side, ((b[0] - a[0]) / run) * side];
          for (let k = 1; k <= n; k++) {
            const t = k / n, p: V2 = [a[0] + (b[0] - a[0]) * t + off[0], a[1] + (b[1] - a[1]) * t + off[1]];
            const next = floorsAt(p).filter((h) => Math.abs(h - y) <= STEP).sort((u, v) => v - u)[0];
            if (next === undefined) { faults.push(`${pts[i]!.id} at ${p.map((v) => v.toFixed(1))}, height ${y.toFixed(1)}: floors ${floorsAt(p).map((h) => h.toFixed(1))}`); break; }
            y = next;
          }
          if (Math.abs(y - b[2]) > 0.6) { faults.push(`${pts[i]!.id} point ${i}: on ${y.toFixed(1)}, drawn ${b[2].toFixed(1)}`); y = b[2]; }
        }
        expect(faults).toEqual([]);
      });

  it('lands every jump pad well inside a floor, without touching anything on the way', () => {
    const faults: string[] = [], g = T.player.gravity;
    for (const [, from, to] of pads)
      for (const [dx, dz] of [[0, 0], [0.6, 0], [-0.6, 0], [0, 0.6], [0, -0.6]] as const) {
        const a = [from[0] + dx, from[1] + dz] as const, name = `pad at ${from.map((v) => v.toFixed(0))}`;
        if (!floorsAt([a[0], a[1]]).some((h) => Math.abs(h - from[2]) < 0.05)) faults.push(`${name} stands on nothing level`);
        for (const e of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) if (!floorsAt([to[0] + e[0], to[1] + e[1]]).some((h) => Math.abs(h - to[2]) < 0.05)) faults.push(`${name} lands on an edge`);
        // as Player.launch
        const apex = Math.max(from[2], to[2]) + 2.5, vy = Math.sqrt(2 * g * (apex - from[2])), end = vy / g + Math.sqrt((2 * (apex - to[2])) / g);
        for (let t = 0.05; t < end - 0.03; t += 0.01) {
          const y = from[2] + vy * t - (g * t * t) / 2;
          for (const [ex, ez] of [[0, 0], [0.4, 0], [-0.4, 0], [0, 0.4], [0, -0.4]] as const) {
            const p: V2 = [a[0] + ((to[0] - a[0]) * t) / end + ex, a[1] + ((to[1] - a[1]) * t) / end + ez];
            for (const h of floorsAt(p)) if (h - SLAB < y + 1.9 && h > y + 0.05 && h > from[2] + 0.1) faults.push(`${name} hits the floor at ${h.toFixed(1)} from ${y.toFixed(1)}`);
          }
        }
      }
    expect([...new Set(faults)]).toEqual([]);
  });

  it('leaves room to jump under every flat floor', () => {
    // a quarter of a metre in from every edge, so floors that only meet don't count as stacked
    const over = (f: Floor, x: number, z: number) => f.h0 === f.h1 && [[0, 0], [0.25, 0], [-0.25, 0], [0, 0.25], [0, -0.25]].every(([u, v]) => heightAt(f, [x + u!, z + v!]) !== undefined);
    const low = new Map<string, number>();
    for (let x = -55; x <= 55; x += 0.5)
      for (let z = -55; z <= 55; z += 0.5) {
        const here = [...new Set(floors.filter((f) => over(f, x, z)).map((f) => f.h0))].sort((a, b) => a - b);
        for (let i = 1; i < here.length; i++) { const gap = here[i]! - SLAB - here[i - 1]!; if (here[i]! - here[i - 1]! > 1.5 && gap < JUMP_HEADROOM) low.set(`${here[i - 1]} under ${here[i]}`, gap); }
      }
    expect([...low]).toEqual([]);
  });

  it('keeps every room inside the hull', () => {
    // radius by height above the landing: docs/station.md, scripts/station/schematic.py
    const out = Object.entries({ lift: 56, receiving: 56, dining: 56, street: 57, home: 57, walls: 57, terminal: 45 }).filter(([id, hull]) => Math.max(...rooms.find((r) => r.id === id)!.poly.map((p) => Math.hypot(...p))) > hull - 2);
    expect(out).toEqual([]);
  });
});
