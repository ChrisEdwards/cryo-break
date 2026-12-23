// The removable panels a wall, casing or ceiling is skinned with. Drawn in the wall's own space (see run.ts) into a
// Part. No two neighbours match: each takes its own lot of paint, its own patch of the texture and its own wear.
import { barX, barY, box, rod, tube, turn, type V2 } from './shape';
import { hash, pick, type Paint, type Part } from './paint';

export type PanelKind = 'plain' | 'pressed' | 'hatch' | 'vent' | 'perf' | 'ribbed' | 'cabinet' | 'split';
export interface PanelOptions {
  paint?: Paint;
  /** What it is fixed with and trimmed in. */
  metal?: Paint;
  frost?: number;
  seed?: number;
  /** Printed on it, if the kind has room. */
  text?: string;
  /** Leave the fixings off: far above eye level, nobody sees them. */
  far?: boolean;
}
/** Low dome-headed screw standing on +z. */
export const screw = (r = 0.011) => turn([[r, 0], [r * 0.85, r * 0.45], [0, r * 0.6]], 6, { soft: true }).rotateX(Math.PI / 2);
export const hexBolt = (r = 0.016, h = r * 0.9) => turn([[r, 0], [r, h * 0.8], [r * 0.86, h], [0, h]], 6).rotateX(Math.PI / 2);

/** The same bolt for places you only see from across the room: a third of the triangles. */
export const stud = (r = 0.013, h = r * 0.8) => turn([[r, 0], [r * 0.86, h], [0, h]], 5).rotateX(Math.PI / 2);

/** One panel filling x0..x1, y0..y1, its back at z and its face about 4 cm in front. */
export function panel(p: Part, kind: PanelKind, x0: number, x1: number, y0: number, y1: number, z: number, o: PanelOptions = {}) {
  const gap = 0.008, w = x1 - x0 - gap * 2, h = y1 - y0 - gap * 2, cx = (x0 + x1) / 2, cy = (y0 + y1) / 2;
  if (w < 0.05 || h < 0.05) return;
  const s = o.seed ?? hash(x0, y0, z), paint = o.paint ?? 'sage', metal = o.metal ?? 'aluminium', frost = o.frost ?? 0, d = 0.04;
  const lot = pick(0.86, 1.12, s, 1), slide: [number, number] = [pick(0, 9, s, 2), pick(0, 9, s, 3)], coat = { shade: lot, slide, frost };
  const trim = { shade: pick(0.9, 1.08, s, 4), slide, frost };
  const lean = (hash(s, 5) - 0.5) * 0.006;
  const face = z + d + lean;
  const fix = (inset = 0.045, step = 0.62) => {
    if (o.far) return;
    const nx = Math.max(1, Math.round((w - 2 * inset) / step)), ny = Math.max(1, Math.round((h - 2 * inset) / step));
    for (let i = 0; i <= nx; i++) for (let j = 0; j <= ny; j++) {
      if (i > 0 && i < nx && j > 0 && j < ny) continue;
      // One in twenty never went back in after the last service.
      if (hash(s, i, j, 9) < 0.05) continue;
      p.add(metal, screw().translate(cx - w / 2 + inset + (w - 2 * inset) * i / nx, cy - h / 2 + inset + (h - 2 * inset) * j / ny, face), { frost });
    }
  };
  const sheet = (m: Paint, sw: number, sh: number, x: number, y: number, at: number, depth: number, border: number, c = 0.007) =>
    p.add(m, box(sw, sh, depth, c, { open: ['-z'], border }).translate(x, y, at - depth / 2), coat);
  /** Four mitred-looking bars round a hole. */
  const frame = (m: Paint, bar: number, at: number, depth: number) => {
    for (const k of [-1, 1]) {
      p.add(m, box(w, bar, depth, 0.006, { open: ['-z'] }).translate(cx, cy + k * (h - bar) / 2, at - depth / 2), coat);
      p.add(m, box(bar, h - 2 * bar, depth, 0.006, { open: ['-z', '+y', '-y'] }).translate(cx + k * (w - bar) / 2, cy, at - depth / 2), coat);
    }
  };
  switch (kind) {
    case 'plain': sheet(paint, w, h, cx, cy, face, d, 0.32); fix(); break;
    case 'pressed': {
      sheet(paint, w, h, cx, cy, face, d, 0.3); fix();
      const m = Math.min(0.13, w * 0.16, h * 0.16);
      sheet(paint, w - 2 * m, h - 2 * m, cx, cy, face + 0.013, 0.013, 0.12, 0.012);
      break;
    }
    case 'split': {
      const cut = h * (hash(s, 6) < 0.5 ? 0.36 : 0.64);
      panel(p, 'plain', x0, x1, y0, y0 + cut, z, { ...o, seed: s + 0.13 }); panel(p, h > 1.1 ? 'pressed' : 'plain', x0, x1, y0 + cut, y1, z, { ...o, seed: s + 0.41 });
      break;
    }
    case 'hatch': {
      const bar = Math.min(0.07, w * 0.12);
      frame(metal, bar, face + 0.006, d); sheet(paint, w - 2 * bar - 0.012, h - 2 * bar - 0.012, cx, cy, face - 0.004, d - 0.01, 0.34);
      // Quarter-turn latches and two drop handles in recessed cups.
      for (const sx of [-1, 1]) for (const sy of [-1, 1]) {
        const x = cx + sx * (w / 2 - bar - 0.05), y = cy + sy * (h / 2 - bar - 0.05);
        p.add('stainless', rod(0.021, 0.009, 12).rotateX(Math.PI / 2).translate(x, y, face - 0.004), { frost });
        p.add('black', box(0.028, 0.005, 0.003, 0.0008).rotateZ(hash(s, sx, sy) < 0.12 ? 0.9 : 0).translate(x, y, face + 0.0062), {});
      }
      if (w > 0.45 && h > 0.35) for (const sx of w > 0.8 ? [-1, 1] : [0]) handle(p, cx + sx * w * 0.24, cy + h * (h > 0.8 ? 0.12 : 0), face - 0.004, 0.13, frost);
      if (o.text) p.decal({ kind: 'stencil', text: o.text, size: 0.075, worn: 0.15 }, cx, cy - h * 0.22, face - 0.004);
      break;
    }
    case 'vent': {
      const bar = Math.min(0.05, w * 0.12);
      frame(paint, bar, face + 0.004, d); p.add('black', box(w - 2 * bar, h - 2 * bar, 0.01, 0.001, { open: ['-z'] }).translate(cx, cy, z + 0.002), {});
      const pitch = 0.082, n = Math.floor((h - 2 * bar) / pitch), blade: V2[] = [[0, 0], [0.038, -0.044], [0.042, -0.036], [0.005, 0.012]];
      for (let i = 0; i < n; i++) p.add(paint, barX(blade, w - 2 * bar, { bevel: 0.0015, caps: false })
        .translate(cx - w / 2 + bar, cy - h / 2 + bar + (i + 0.7) * pitch, z + 0.004), { shade: lot * 0.95, slide, frost });
      fix(0.025, 0.7);
      break;
    }
    case 'perf': {
      const bar = Math.min(0.045, w * 0.1);
      frame(metal, bar, face + 0.004, d); sheet(paint, w - 2 * bar, h - 2 * bar, cx, cy, face - 0.012, 0.012, 0.25, 0.002); fix(0.022, 0.5);
      break;
    }
    case 'ribbed': {
      const n = Math.max(3, Math.round(w / (o.far ? 0.17 : 0.115))), pitch = w / n, prof: V2[] = [];
      for (let i = 0; i < n; i++) prof.push([i * pitch, d - 0.014], [i * pitch + pitch * 0.3, d - 0.014], [i * pitch + pitch * 0.42, d], [i * pitch + pitch * 0.88, d]);
      prof.push([w, d - 0.014]);
      p.add(paint, barY([...prof].reverse(), h, { closed: false, bevel: o.far ? 0 : 0.004 }).translate(cx - w / 2, cy - h / 2, z), coat);
      for (const k of [-1, 1]) p.add(metal, box(w, 0.045, d + 0.008, 0.005, { open: ['-z'] }).translate(cx, cy + k * (h / 2 - 0.022), z + (d + 0.008) / 2), trim);
      break;
    }
    case 'cabinet': {
      const deep = 0.11; p.add(paint, box(w, h, deep, 0.012, { open: ['-z'], border: 0.18 }).translate(cx, cy, z + deep / 2), coat);
      p.add(paint, box(w - 0.05, h - 0.05, 0.016, 0.007, { open: ['-z'], border: 0.2 }).translate(cx, cy, z + deep + 0.008), { ...coat, shade: lot * 1.04 });
      for (const k of [-0.32, 0.32]) p.add('stainless', rod(0.011, 0.075, 8).translate(cx - w / 2 + 0.012, cy + k * h - 0.037, z + deep + 0.012), { frost });
      p.add('stainless', box(0.03, 0.11, 0.022, 0.006).translate(cx + w / 2 - 0.06, cy, z + deep + 0.026), { frost });
      if (o.text) p.decal({ kind: 'plate', title: o.text, w: Math.min(0.2, w * 0.5), h: 0.06 }, cx, cy + h * 0.3, z + deep + 0.016);
      break;
    }
  }
}

/** A bow handle on two feet, long side up, standing off z. */
export function handle(p: Part, x: number, y: number, z: number, length: number, frost = 0, paint: Paint = 'stainless') {
  const r = 0.008, out = 0.042, h = length / 2;
  p.add(paint, tube([[x, y - h, z], [x, y - h, z + out * 0.6], [x, y - h + 0.012, z + out], [x, y + h - 0.012, z + out], [x, y + h, z + out * 0.6], [x, y + h, z]], r, 8), { frost });
  for (const k of [-1, 1]) p.add(paint, rod(0.017, 0.005, 10).rotateX(Math.PI / 2).translate(x, y + k * h, z), { frost });
}
