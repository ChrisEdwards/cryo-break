// UNIQUE SKINS, painting half. A FacePaint draws one face of one piece into the atlas's four layers, in the face's own
// metres: origin at the face's top-left, x right, y DOWN, as you look at the face from outside, upright.
//   col  base colour            hgt  relief (128 = the surface; grooves darker, bolt heads lighter)
//   mat  R rough, G metal, B paint (255 = painted: weathering chips it to primer, then bare metal)
//   fx   R heat, G soot, B oil source (drawn additively: each helper touches only its own channel)
// Helpers are named for what they are on a real machine (seam, bolt, weld, data plate, gauge, hazard band...), so a
// piece's art reads like a description of the part. Weathering (weather.ts) runs after every face is painted.
import type { Face, MapSpec } from './atlas';
import type { RGB } from '../materials/recipes';
import { makeRng } from '../materials/noise';

/** what a surface is made of: its colour, how it ages */
export interface Finish {
  color: string; rough: number; metal: number;
  /** painted (chips to primer, then bare) or bare material */
  paint: boolean;
  wear: number; dirt: number; rust: number;
  /** relief noise (sand-cast pitting > orange peel) and roughness variation */
  grain: number; roughVar: number;
  primer: RGB; bare: RGB;
}
export interface SkinSpec extends MapSpec {
  finish: Finish;
  /** the piece's own art, called once per face (check p.axis) */
  decal?: (p: FacePaint) => void;
  /** override the finish's ageing for this piece */
  wear?: number; dirt?: number; rust?: number;
}
export interface Layers { col: CanvasRenderingContext2D; hgt: CanvasRenderingContext2D; mat: CanvasRenderingContext2D; fx: CanvasRenderingContext2D }
type Layer = keyof Layers;

export const FONT = '"DIN Condensed", "Bahnschrift Condensed", "Roboto Condensed", "Arial Narrow", sans-serif';
/** a roughness / metalness / paint triple for the mat layer */
export const surf = (rough: number, metal: number, paint: boolean | number) => `rgb(${rough * 255 | 0},${metal * 255 | 0},${(typeof paint === 'number' ? paint : paint ? 1 : 0) * 255 | 0})`;
const grey = (v: number, a = 1) => `rgba(${v * 255 | 0},${v * 255 | 0},${v * 255 | 0},${a})`;
/** an fx-layer colour: one channel only, so additive strokes never disturb the others */
const FX = { heat: (a: number) => `rgba(255,0,0,${a})`, soot: (a: number) => `rgba(0,255,0,${a})`, oil: (a: number) => `rgba(0,0,255,${a})` };

export class FacePaint {
  readonly w: number; readonly h: number; readonly axis: Face<SkinSpec>['axis'];
  /** wrap faces: the x that faces the piece's front (-z) */
  readonly front: number;
  readonly rnd: () => number;
  private sx: number; private sy: number;
  constructor(private L: Layers, readonly face: Face<SkinSpec>, gutter: number) {
    this.w = face.w; this.h = face.h; this.axis = face.axis; this.front = face.front;
    this.sx = face.pw / face.w; this.sy = face.ph / face.h;
    this.rnd = makeRng(face.id * 7919 + 17);
    for (const c of Object.values(L) as CanvasRenderingContext2D[]) {
      c.save(); c.setTransform(1, 0, 0, 1, 0, 0);
      c.beginPath(); c.rect(face.px - gutter, face.py - gutter, face.pw + 2 * gutter, face.ph + 2 * gutter); c.clip();
      c.setTransform(this.sx, 0, 0, this.sy, face.px, face.py);
      c.globalCompositeOperation = c === L.fx ? 'lighter' : 'source-over';
    }
    // the finish, over the face and its gutter
    const f = face.spec.finish, gx = gutter / this.sx, gy = gutter / this.sy;
    this.fill('col', f.color, -gx, -gy, this.w + 2 * gx, this.h + 2 * gy);
    this.fill('hgt', grey(0.5), -gx, -gy, this.w + 2 * gx, this.h + 2 * gy);
    this.fill('mat', surf(f.rough, f.metal, f.paint), -gx, -gy, this.w + 2 * gx, this.h + 2 * gy);
  }
  /** a layer's context, already in face metres (for one-off shapes) */
  layer(l: Layer): CanvasRenderingContext2D { return this.L[l]; }
  done() { for (const c of Object.values(this.L) as CanvasRenderingContext2D[]) c.restore(); }
  get side() { return this.axis !== '+y' && this.axis !== '-y'; }
  /** a random number in [a, b) (deterministic per face) */
  r(a = 0, b = 1) { return a + this.rnd() * (b - a); }

  // ------------------------------------------------------------------ primitives
  fill(l: Layer, style: string | CanvasGradient, x: number, y: number, w: number, h: number) { const c = this.L[l]; c.fillStyle = style; c.fillRect(x, y, w, h); }
  /** paint an area: any of colour, surface (rough / metal / painted), relief */
  area(x: number, y: number, w: number, h: number, o: { color?: string; surf?: string; hgt?: number }) {
    if (o.color) this.fill('col', o.color, x, y, w, h);
    if (o.surf) this.fill('mat', o.surf, x, y, w, h);
    if (o.hgt !== undefined) this.fill('hgt', grey(o.hgt), x, y, w, h);
  }
  /** a full-width paint band */
  band(y0: number, y1: number, color: string) { this.area(-1, y0, this.w + 2, y1 - y0, { color }); }
  private line(l: Layer, style: string, x0: number, y0: number, x1: number, y1: number, wd: number, cap: CanvasLineCap = 'round') {
    const c = this.L[l]; c.strokeStyle = style; c.lineWidth = Math.max(wd, 1.2 / this.sx); c.lineCap = cap; // never thinner than a texel: it would alias to dashes c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1); c.stroke();
  }
  private disc(l: Layer, style: string | CanvasGradient, x: number, y: number, r: number) { const c = this.L[l]; c.fillStyle = style; c.beginPath(); c.ellipse(x, y, r, r, 0, 0, Math.PI * 2); c.fill(); }
  private radial(l: Layer, x: number, y: number, r: number, stops: [number, string][]) {
    const c = this.L[l], g = c.createRadialGradient(x, y, 0, x, y, r); for (const [t, s] of stops) g.addColorStop(t, s); return g;
  }

  // ------------------------------------------------------------------ construction detail
  /** a panel seam: a groove with a dark line of dirt in it */
  seam(x0: number, y0: number, x1: number, y1: number, wd = 0.012) {
    this.line('hgt', grey(0.18), x0, y0, x1, y1, wd); this.line('hgt', grey(0.38), x0, y0, x1, y1, wd * 2.2);
    this.line('col', 'rgba(0,0,0,0.45)', x0, y0, x1, y1, wd * 0.8);
  }
  /** a removable panel: rounded seam rectangle, optional corner fasteners */
  panel(x: number, y: number, w: number, h: number, o: { r?: number; bolts?: boolean; wd?: number } = {}) {
    const r = o.r ?? 0.04, wd = o.wd ?? 0.012;
    for (const [l, s, k] of [['hgt', grey(0.38), 2.2], ['hgt', grey(0.18), 1], ['col', 'rgba(0,0,0,0.45)', 0.8]] as [Layer, string, number][]) {
      const c = this.L[l]; c.strokeStyle = s; c.lineWidth = wd * k; c.beginPath(); c.roundRect(x, y, w, h, r); c.stroke();
    }
    if (o.bolts) { const i = Math.min(0.05, w / 6, h / 6); for (const [bx, by] of [[x + i, y + i], [x + w - i, y + i], [x + i, y + h - i], [x + w - i, y + h - i]] as const) this.bolt(bx, by, 0.016); }
  }
  /** a hex bolt with its washer (painted over: the head's paint chips first) */
  bolt(x: number, y: number, r = 0.022) {
    this.disc('hgt', this.radial('hgt', x, y, r * 1.45, [[0, grey(0.62)], [0.8, grey(0.6)], [1, grey(0.5)]]), x, y, r * 1.45);
    const c = this.L.hgt; c.fillStyle = this.radial('hgt', x, y, r, [[0, grey(0.95)], [0.7, grey(0.85)], [1, grey(0.66)]]);
    c.beginPath(); const a0 = this.r(0, 1); for (let i = 0; i < 6; i++) { const a = a0 + (i / 6) * Math.PI * 2; c.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r); } c.closePath(); c.fill();
    this.disc('col', 'rgba(0,0,0,0.18)', x, y + r * 0.35, r * 1.3);
  }
  bolts(x0: number, y0: number, x1: number, y1: number, n: number, r = 0.022) { for (let i = 0; i < n; i++) { const t = n === 1 ? 0.5 : i / (n - 1); this.bolt(x0 + (x1 - x0) * t, y0 + (y1 - y0) * t, r); } }
  /** a domed rivet */
  rivet(x: number, y: number, r = 0.012) { this.disc('hgt', this.radial('hgt', x, y, r, [[0, grey(0.85)], [1, grey(0.52)]]), x, y, r); }
  rivets(x0: number, y0: number, x1: number, y1: number, n: number, r = 0.012) { for (let i = 0; i < n; i++) { const t = n === 1 ? 0.5 : i / (n - 1); this.rivet(x0 + (x1 - x0) * t, y0 + (y1 - y0) * t, r); } }
  /** a weld bead: rippled relief, a dark heat-tinted halo */
  weld(x0: number, y0: number, x1: number, y1: number, wd = 0.018) {
    this.line('fx', FX.heat(0.22), x0, y0, x1, y1, wd * 4); this.line('col', 'rgba(20,14,8,0.35)', x0, y0, x1, y1, wd * 1.6);
    const L = Math.hypot(x1 - x0, y1 - y0), n = Math.max(2, Math.round(L / (wd * 0.45)));
    for (let i = 0; i <= n; i++) { const t = i / n, x = x0 + (x1 - x0) * t, y = y0 + (y1 - y0) * t; this.disc('hgt', this.radial('hgt', x, y, wd * 0.6, [[0, grey(0.8)], [1, grey(0.56)]]), x, y, wd * 0.6); }
  }
  /** louvre / grille slots, dark and deep */
  grille(x: number, y: number, w: number, h: number, n: number, vertical = false) {
    this.panel(x - 0.02, y - 0.02, w + 0.04, h + 0.04, { r: 0.02 });
    for (let i = 0; i < n; i++) {
      const t = (i + 0.5) / n;
      const [sx, sy, sw, sh] = vertical ? [x + t * w - w / n * 0.3, y, w / n * 0.6, h] : [x, y + t * h - h / n * 0.3, w, h / n * 0.6];
      this.area(sx, sy, sw, sh, { color: '#0b0c0d', surf: surf(0.75, 0.3, false), hgt: 0.12 });
      this.fill('hgt', grey(0.6), vertical ? sx + sw : sx, vertical ? sy : sy + sh, vertical ? w / n * 0.08 : sw, vertical ? sh : h / n * 0.08);
    }
  }
  /** hazard stripes (yellow / black, 45 degrees), clipped to the rect */
  hazard(x: number, y: number, w: number, h: number, stripe = 0.09, dir = 1) {
    const c = this.L.col; c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip();
    c.fillStyle = '#e0a81c'; c.fillRect(x, y, w, h); c.fillStyle = '#151515';
    for (let s = -h - stripe * 2; s < w + h; s += stripe * 2) { c.beginPath(); c.moveTo(x + s, y + (dir > 0 ? h : 0)); c.lineTo(x + s + stripe, y + (dir > 0 ? h : 0)); c.lineTo(x + s + stripe + h, y + (dir > 0 ? 0 : h)); c.lineTo(x + s + h, y + (dir > 0 ? 0 : h)); c.closePath(); c.fill(); }
    c.restore();
  }
  /** text. paint: a decal; emboss: raised casting letters; engrave: cut into a plate */
  text(s: string, x: number, y: number, size: number, color: string, o: { align?: CanvasTextAlign; weight?: string; rot?: number; style?: 'paint' | 'emboss' | 'engrave'; spacing?: number; font?: string; base?: CanvasTextBaseline } = {}) {
    const st = o.style ?? 'paint', layers: [Layer, string][] = st === 'paint' ? [['col', color]] : st === 'emboss' ? [['hgt', grey(0.78)], ['col', color]] : [['hgt', grey(0.22)], ['col', color]];
    const f = this.face;
    for (const [l, style] of layers) {
      const c = this.L[l]; c.save(); c.setTransform(1, 0, 0, 1, f.px + x * this.sx, f.py + y * this.sy);
      if (o.rot) c.rotate(o.rot);
      c.scale(1, this.sy / this.sx);
      c.font = `${o.weight ?? 'bold'} ${size * this.sx}px ${o.font ?? FONT}`; c.textAlign = o.align ?? 'left'; c.textBaseline = o.base ?? 'middle';
      (c as CanvasRenderingContext2D & { letterSpacing: string }).letterSpacing = `${(o.spacing ?? 0) * this.sx}px`;
      if (st === 'paint') { c.shadowColor = color; c.shadowBlur = Math.max(1, size * this.sx * 0.04); } // overspray
      c.fillStyle = style; c.fillText(s, 0, 0); c.restore();
    }
  }
  /** a riveted data plate: brushed bare steel, engraved lines of text */
  plate(x: number, y: number, w: number, h: number, lines: string[], title?: string) {
    this.area(x, y, w, h, { color: '#9a9ea3', surf: surf(0.55, 0.85, false), hgt: 0.56 });
    this.brushed(x, y, w, h, true);
    this.panel(x, y, w, h, { r: 0.008, wd: 0.006 });
    const pad = Math.min(w, h) * 0.08, ri = Math.min(w, h) * 0.035;
    for (const [rx, ry] of [[x + pad * 0.6, y + pad * 0.6], [x + w - pad * 0.6, y + pad * 0.6], [x + pad * 0.6, y + h - pad * 0.6], [x + w - pad * 0.6, y + h - pad * 0.6]] as const) this.rivet(rx, ry, ri);
    let ty = y + pad * 1.6; const lh = (h - pad * 3) / (lines.length + (title ? 1.6 : 0));
    if (title) { this.area(x + pad * 1.5, ty - lh * 0.45, w - pad * 3, lh * 1.1, { color: '#1d2a3a', surf: surf(0.45, 0.2, true) }); this.text(title, x + w / 2, ty + lh * 0.1, lh * 0.8, '#d8dde2', { align: 'center', style: 'engrave' }); ty += lh * 1.6; }
    for (const l of lines) { this.text(l, x + pad * 1.5, ty, lh * 0.62, '#2b2e31', { style: 'engrave', weight: '600' }); ty += lh; }
  }
  /** a warning triangle (yellow, black border, a symbol) */
  warn(x: number, y: number, s: number, sym: '!' | 'volt' | 'crush' | 'hot' = '!') {
    const c = this.L.col, tri = (k: number) => { c.beginPath(); c.moveTo(x, y - s * 0.5 * k); c.lineTo(x + s * 0.55 * k, y + s * 0.45 * k); c.lineTo(x - s * 0.55 * k, y + s * 0.45 * k); c.closePath(); };
    c.lineJoin = 'round'; c.fillStyle = '#151515'; tri(1.08); c.fill(); c.fillStyle = '#e8b21e'; tri(0.86); c.fill();
    c.fillStyle = '#151515'; c.strokeStyle = '#151515';
    if (sym === '!') { c.fillRect(x - s * 0.05, y - s * 0.22, s * 0.1, s * 0.34); c.fillRect(x - s * 0.05, y + s * 0.18, s * 0.1, s * 0.09); }
    else if (sym === 'volt') { c.beginPath(); c.moveTo(x + s * 0.06, y - s * 0.28); c.lineTo(x - s * 0.12, y + s * 0.06); c.lineTo(x + s * 0.01, y + s * 0.06); c.lineTo(x - s * 0.06, y + s * 0.32); c.lineTo(x + s * 0.13, y - s * 0.04); c.lineTo(x, y - s * 0.04); c.closePath(); c.fill(); }
    else if (sym === 'crush') { c.fillRect(x - s * 0.24, y - s * 0.16, s * 0.48, s * 0.1); c.fillRect(x - s * 0.24, y + s * 0.2, s * 0.48, s * 0.06); c.beginPath(); c.moveTo(x, y + s * 0.16); c.lineTo(x - s * 0.1, y + s * 0.02); c.lineTo(x + s * 0.1, y + s * 0.02); c.fill(); }
    else { for (let i = -1; i <= 1; i++) { c.lineWidth = s * 0.05; c.beginPath(); c.moveTo(x + i * s * 0.12, y + s * 0.26); c.bezierCurveTo(x + i * s * 0.12 - s * 0.08, y + s * 0.1, x + i * s * 0.12 + s * 0.08, y - s * 0.02, x + i * s * 0.12, y - s * 0.18); c.stroke(); } }
  }
  /** a pressure gauge: steel bezel, white dial, ticks, a red needle under glass */
  gauge(x: number, y: number, r: number, frac: number, label = 'BAR') {
    this.disc('hgt', grey(0.85), x, y, r * 1.12); this.disc('hgt', grey(0.6), x, y, r * 0.92);
    this.disc('col', '#8e9398', x, y, r * 1.12); this.disc('mat', surf(0.3, 1, false), x, y, r * 1.12);
    this.disc('col', '#e9e6dc', x, y, r * 0.92); this.disc('mat', surf(0.08, 0, false), x, y, r * 0.92); // under glass
    const c = this.L.col, a0 = Math.PI * 0.75, a1 = Math.PI * 2.25;
    c.strokeStyle = '#c0281e'; c.lineWidth = r * 0.1; c.beginPath(); c.arc(x, y, r * 0.72, a0 + (a1 - a0) * 0.8, a1); c.stroke();
    c.strokeStyle = '#1a1a1a';
    for (let i = 0; i <= 10; i++) { const a = a0 + (a1 - a0) * (i / 10), k = i % 5 ? 0.66 : 0.58; c.lineWidth = r * (i % 5 ? 0.03 : 0.05); c.beginPath(); c.moveTo(x + Math.cos(a) * r * k, y + Math.sin(a) * r * k); c.lineTo(x + Math.cos(a) * r * 0.8, y + Math.sin(a) * r * 0.8); c.stroke(); }
    const a = a0 + (a1 - a0) * frac; c.strokeStyle = '#d0201a'; c.lineWidth = r * 0.06; c.beginPath(); c.moveTo(x - Math.cos(a) * r * 0.15, y - Math.sin(a) * r * 0.15); c.lineTo(x + Math.cos(a) * r * 0.74, y + Math.sin(a) * r * 0.74); c.stroke();
    c.fillStyle = '#1a1a1a'; c.beginPath(); c.arc(x, y, r * 0.08, 0, 7); c.fill();
    this.text(label, x, y + r * 0.4, r * 0.22, '#1a1a1a', { align: 'center' });
  }
  arrow(x: number, y: number, len: number, ang: number, color: string, wd = 0.04) {
    const c = this.L.col, ex = x + Math.cos(ang) * len, ey = y + Math.sin(ang) * len;
    c.strokeStyle = color; c.fillStyle = color; c.lineWidth = wd; c.lineCap = 'butt'; c.beginPath(); c.moveTo(x, y); c.lineTo(ex - Math.cos(ang) * wd * 2, ey - Math.sin(ang) * wd * 2); c.stroke();
    c.beginPath(); c.moveTo(ex, ey); c.lineTo(ex - Math.cos(ang - 0.5) * wd * 3, ey - Math.sin(ang - 0.5) * wd * 3); c.lineTo(ex - Math.cos(ang + 0.5) * wd * 3, ey - Math.sin(ang + 0.5) * wd * 3); c.closePath(); c.fill();
  }
  /** an asset-tag sticker with a barcode (white vinyl, curling a little at one corner) */
  tag(x: number, y: number, w: number, h: number, code: string) {
    this.area(x, y, w, h, { color: '#e8e6df', surf: surf(0.55, 0, 0.4), hgt: 0.53 });
    let bx = x + w * 0.08; const rnd = makeRng(code.length * 31 + code.charCodeAt(0));
    while (bx < x + w * 0.92) { const bw = (0.4 + rnd() * 1.6) * w * 0.012; this.fill('col', '#141414', bx, y + h * 0.12, bw, h * 0.52); bx += bw + (0.5 + rnd()) * w * 0.012; }
    this.text(code, x + w / 2, y + h * 0.82, h * 0.22, '#141414', { align: 'center', weight: '600' });
  }

  // ------------------------------------------------------------------ the finish's life
  /** lathe / grinder marks: fine lines in the relief and the colour */
  brushed(x: number, y: number, w: number, h: number, horizontal = true, n = 90) {
    for (let i = 0; i < n; i++) {
      const t = this.r(), a = this.r(0.03, 0.09), v = this.r(0.44, 0.56);
      if (horizontal) { const yy = y + t * h; this.line('hgt', grey(v, a * 3), x, yy, x + w, yy, h / n * 0.8, 'butt'); this.line('col', `rgba(255,255,255,${a})`, x, yy, x + w, yy, h / n * 0.6, 'butt'); }
      else { const xx = x + t * w; this.line('hgt', grey(v, a * 3), xx, y, xx, y + h, w / n * 0.8, 'butt'); this.line('col', `rgba(255,255,255,${a})`, xx, y, xx, y + h, w / n * 0.6, 'butt'); }
    }
  }
  /** scratches through the paint to the metal: fine, bright, mostly running one way per cluster */
  scratches(n: number, x: number, y: number, w: number, h: number, len: number, ang = -1, spread = Math.PI) {
    const base = ang < 0 ? this.r(0, Math.PI) : ang;
    for (let i = 0; i < n; i++) {
      const x0 = x + this.r() * w, y0 = y + this.r() * h, L = len * (0.3 + this.r() * this.r() * 1.7), a = base + (this.r() - 0.5) * (ang < 0 ? 0.9 : spread);
      const x1 = x0 + Math.cos(a) * L, y1 = y0 + Math.sin(a) * L, wd = this.r(0.0015, 0.0035);
      this.line('col', `rgba(168,172,176,${this.r(0.35, 0.8)})`, x0, y0, x1, y1, wd); this.line('mat', surf(0.32, 0.9, false), x0, y0, x1, y1, wd);
      this.line('hgt', grey(0.44), x0, y0, x1, y1, wd);
    }
  }
  /** rub marks: a duller, darker smear where something kept touching it */
  scuff(x: number, y: number, rx: number, ry: number, a = 0.3) {
    const c = this.L.col; c.save(); c.translate(x, y); c.scale(rx, ry); c.fillStyle = this.radial('col', 0, 0, 1, [[0, `rgba(40,36,30,${a})`], [1, 'rgba(40,36,30,0)']]); c.beginPath(); c.arc(0, 0, 1, 0, 7); c.fill(); c.restore();
    for (let i = 0; i < 6; i++) { const ax = x + this.r(-rx, rx) * 0.7, ay = y + this.r(-ry, ry) * 0.7, a2 = this.r(-0.3, 0.3); this.line('col', `rgba(160,162,165,${a * 0.6})`, ax - Math.cos(a2) * rx * 0.4, ay - Math.sin(a2) * rx * 0.4, ax + Math.cos(a2) * rx * 0.4, ay + Math.sin(a2) * rx * 0.4, 0.004); }
  }
  /** an impact dent: dished relief, a crazed ring of cracked paint */
  dent(x: number, y: number, r: number) {
    const c = this.L.hgt; c.save(); c.globalCompositeOperation = 'multiply'; c.fillStyle = this.radial('hgt', x, y, r, [[0, grey(0.55)], [0.7, grey(0.8)], [1, grey(1)]]); c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); c.restore();
    for (let i = 0; i < 8; i++) { const a = this.r(0, Math.PI * 2), r0 = r * this.r(0.6, 0.95); this.line('hgt', grey(0.62), x + Math.cos(a) * r0, y + Math.sin(a) * r0, x + Math.cos(a + this.r(-0.3, 0.3)) * r * 1.1, y + Math.sin(a) * r * 1.1, 0.004); }
    this.scratches(4, x - r * 0.4, y - r * 0.4, r * 0.8, r * 0.8, r * 0.6);
  }
  /** heat: a gradient in the fx layer's red channel, from a0 at (x0,y0) to a1 at (x1,y1) over the rect */
  heat(x: number, y: number, w: number, h: number, a0: number, a1: number, vertical = true) {
    const c = this.L.fx, g = vertical ? c.createLinearGradient(0, y, 0, y + h) : c.createLinearGradient(x, 0, x + w, 0);
    g.addColorStop(0, FX.heat(a0)); g.addColorStop(1, FX.heat(a1)); c.fillStyle = g; c.fillRect(x, y, w, h);
  }
  /** soot (a soft blot) */
  soot(x: number, y: number, rx: number, ry: number, a = 0.8) {
    const c = this.L.fx; c.save(); c.translate(x, y); c.scale(rx, ry); c.fillStyle = this.radial('fx', 0, 0, 1, [[0, FX.soot(a)], [0.6, FX.soot(a * 0.5)], [1, FX.soot(0)]]); c.beginPath(); c.arc(0, 0, 1, 0, 7); c.fill(); c.restore();
  }
  /** a leaking fitting: oil starts here and runs down the face */
  oil(x: number, y: number, r = 0.02, a = 0.9) { this.disc('fx', FX.oil(a), x, y, r); }
  /** a scorch where molten metal splashed: soot, heat, blistered paint, a solidified drip */
  scorch(x: number, y: number, r: number) {
    const c = this.L.fx; c.fillStyle = this.radial('fx', x, y, r, [[0, FX.heat(0.7)], [0.5, FX.heat(0.3)], [1, FX.heat(0)]]); c.beginPath(); c.arc(x, y, r, 0, 7); c.fill();
    this.soot(x, y, r * 1.4, r * 1.1, 0.6);
    for (let i = 0; i < 40; i++) { const a = this.r(0, 7), d = r * Math.sqrt(this.r()), b = this.r(0.004, 0.014); this.disc('hgt', this.radial('hgt', x + Math.cos(a) * d, y + Math.sin(a) * d, b, [[0, grey(0.7)], [1, grey(0.5, 0)]]), x + Math.cos(a) * d, y + Math.sin(a) * d, b); }
    this.spatter(6, x - r * 0.5, y - r * 0.2, r, r, 0.03);
  }
  /** slag spatter: droplets of solidified metal (irregular, a dull metallic skin), each in a burnt halo */
  spatter(n: number, x: number, y: number, w: number, h: number, size = 0.025, bottomBias = 1.5) {
    for (let i = 0; i < n; i++) {
      const px = x + this.r() * w, py = y + Math.pow(this.r(), 1 / bottomBias) * h, s = size * (0.15 + this.r() * this.r() * 0.9);
      const rx = s * this.r(0.6, 1.4), ry = s * this.r(0.6, 1.4), rot = this.r(0, Math.PI);
      this.disc('fx', FX.heat(0.18), px, py, s * 2.4);
      for (const [l, style] of [['col', '#3b352f'], ['mat', surf(0.45, 0.7, false)], ['hgt', this.radial('hgt', px, py, s, [[0, grey(0.8)], [1, grey(0.56)]])]] as [Layer, string | CanvasGradient][]) {
        const c = this.L[l]; c.fillStyle = style; c.beginPath(); c.ellipse(px, py, rx, ry, rot, 0, Math.PI * 2); c.fill();
      }
      if (this.r() < 0.3) { const a = this.r(0, 7); this.line('col', '#3b352f', px, py, px + Math.cos(a) * s * 2.5, py + Math.sin(a) * s * 2.5, s * 0.35); }
    }
  }
  /** a braided steel hose sleeve over the whole face (u along the hose, v round it) */
  braid(pitch = 0.035) {
    const c = this.L.hgt;
    for (let k = -1; k <= 1; k += 2) for (let x = -this.h * 2; x < this.w + this.h * 2; x += pitch) {
      c.strokeStyle = grey(0.72); c.lineWidth = pitch * 0.34; c.beginPath(); c.moveTo(x, 0); c.lineTo(x + k * this.h * 1.2, this.h); c.stroke();
      c.strokeStyle = grey(0.36); c.lineWidth = pitch * 0.12; c.beginPath(); c.moveTo(x + pitch * 0.5, 0); c.lineTo(x + pitch * 0.5 + k * this.h * 1.2, this.h); c.stroke();
    }
  }
}
