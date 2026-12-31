// Words, warnings, dials and dirt. Each distinct print gets a cell in one atlas the first time a level asks for it and
// is painted when the level's materials are made, so labels cost one draw per zone however many there are.
import * as THREE from 'three';
import { DECAL, decalMaterial } from '../../render/materials/ring-extras';
import type { LevelBuilder } from '../../game/level';
import type { G } from './shape';

export type Decal =
  /** Sprayed through a cut stencil. `size` is the letter height in metres. */
  | { kind: 'stencil'; text: string; size: number; color?: number; worn?: number }
  /** Riveted, engraved plate: a heading and up to four lines. */
  | { kind: 'plate'; title: string; lines?: string[]; w: number; h: number; color?: number }
  /** Yellow or red warning label. */
  | { kind: 'warning'; title: string; text?: string; w: number; h: number; red?: boolean }
  /** Pipe banner: contents and which way it flows. */
  | { kind: 'flow'; text: string; w: number; h: number; color?: number; back?: boolean }
  /** Hazard tape, one metre per repeat. */
  | { kind: 'hazard'; w: number; h: number; color?: number }
  /** Inspection tag tied on with string. */
  | { kind: 'tag'; title: string; w?: number; red?: boolean }
  /** A gauge's printed face. `at` is where its needle sits, 0..1; leave it out to hang a needle that moves. */
  | { kind: 'dial'; dark?: boolean; unit: string; max: number; at?: number; w: number }
  /** What eleven years left: `drip` runs down from its top edge, `leak` is mineral, `rust` bleeds, `scuff` is boots and
   * trolleys, `bloom` is damp, `handprint` is polish round a latch, `frost` is rime in a corner,
   * `crack` is one tile broken from an edge, `shade` the dark under a thing that stands on a floor (`Part.shade`). */
  | { kind: 'drip' | 'leak' | 'rust' | 'scuff' | 'bloom' | 'frost' | 'crack' | 'shade'; w: number; h: number; seed?: number; strength?: number; color?: number };

const W = 2048, H = 5632, GRIME = new Set(['drip', 'leak', 'rust', 'scuff', 'bloom', 'frost', 'crack', 'shade']);
interface Cell { d: Decal; x: number; y: number; w: number; h: number }
class Atlas {
  cells = new Map<string, Cell>(); full = 0;
  /** Shelves of like height: a narrow drip doesn't cost a row to itself. */
  private shelves: { y: number; h: number; x: number }[] = []; private top = 0;
  take(key: string, d: Decal, w: number, h: number): Cell {
    const had = this.cells.get(key); if (had) return had;
    w = Math.min(W, Math.ceil(w)); h = Math.ceil(h);
    const fits = this.shelves.filter((s) => s.h >= h && s.x + w <= W).sort((p, q) => p.h - q.h)[0];
    let shelf = fits && (fits.h <= h * 1.3 || this.top + h > H) ? fits : undefined;
    if (!shelf && this.top + h <= H) { this.shelves.push((shelf = { y: this.top, h: Math.min(Math.ceil(h * 1.08), H - this.top), x: 0 })); this.top += shelf.h; }
    // Out of room: share the last cell that fits, and say so once rather than break the level.
    if (!shelf) { if (!this.full++) console.warn('kit labels: the decal atlas is full'); return [...this.cells.values()].find((c) => c.d.kind === d.kind) ?? [...this.cells.values()][0]!; }
    const cell = { d, x: shelf.x, y: shelf.y, w, h };
    shelf.x += w; this.cells.set(key, cell);
    return cell;
  }
  /** How much of the atlas is spoken for, 0..1. */
  get used() { return this.top / H; }
}
const atlases = new WeakMap<LevelBuilder, Atlas>();
export const atlasUse = (b: LevelBuilder) => atlases.get(b)?.used ?? 0;
/** Prints that found no room, and so wear another's face. */
export const labelsLost = (b: LevelBuilder) => atlases.get(b)?.full ?? 0;

const size = (d: Decal): [number, number] => {
  switch (d.kind) {
    case 'stencil': return [d.text.length * d.size * 0.47 + d.size * 0.3, d.size * 1.25];
    case 'tag': return [d.w ?? 0.085, (d.w ?? 0.085) * 1.9];
    case 'dial': return [d.w, d.w];
    default: return [d.w, d.h];
  }
};
/** Pixels per metre: small things are read close up. */
const density = (d: Decal, w: number, h: number) => {
  if (GRIME.has(d.kind)) return Math.min(208 / Math.max(w, h), 400); // soft-edged: they can be stretched
  if (d.kind === 'hazard') return 256;
  if (d.kind === 'stencil') return Math.min(900, 88 / d.size, 1400 / w);
  return Math.min(1200, (d.kind === 'dial' ? 200 : 264) / Math.max(w, h * 0.8));
};

/** A quad for this print, centred, facing +z, up +y. Give it to `b.geo(DECAL, …)` through Part.decal. */
export function decalQuad(b: LevelBuilder, d: Decal): G {
  let atlas = atlases.get(b);
  if (!atlas) {
    const mine = new Atlas(); atlases.set(b, (atlas = mine));
    b.derive(DECAL, 'steel', () => decalMaterial(paintAtlas(mine)));
  }
  const [w, h] = size(d), tint = 'color' in d && d.kind !== 'plate' && d.kind !== 'hazard' && d.kind !== 'flow' ? d.color : undefined;
  const cellOf: Decal = d.kind === 'shade' ? { kind: 'shade', w: 1, h: 1, seed: 0, strength: 1, color: 0 } : GRIME.has(d.kind) ? { ...d, seed: ((d as { seed?: number }).seed ?? 0) % 3, w: 1, h: 2 ** Math.min(2, Math.max(-2, Math.round(Math.log2(h / w)))), strength: 1, color: 0 } as Decal
    : d.kind === 'stencil' ? { ...d, color: 0, worn: 0, size: d.size > 0.1 ? 0.2 : d.size } // big letters all get the same pixels, whatever their size
      : d.kind === 'hazard' ? { ...d, w: 1, h: Math.round(d.h * 20) / 20 } : d;
  const [cw, ch] = size(cellOf), k = density(cellOf, cw, ch), cell = atlas.take(JSON.stringify(cellOf), cellOf, cw * k, ch * k);
  const g = new THREE.PlaneGeometry(w, h).toNonIndexed(), uv = g.getAttribute('uv') as THREE.BufferAttribute;
  const pad = 1.5, reach = d.kind === 'hazard' ? Math.min(1, d.w) : 1;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, (cell.x + pad + uv.getX(i) * (cell.w - 2 * pad) * reach) / W, 1 - (cell.y + pad + (1 - uv.getY(i)) * (cell.h - 2 * pad)) / H);
  const c = new THREE.Color(tint ?? (d.kind === 'stencil' ? 0xd9ddd8 : 0xffffff)), alpha = 'strength' in d ? d.strength ?? 0.8 : 'worn' in d ? 1 - (d.worn ?? 0.1) : 1;
  const colors = new Uint8Array(uv.count * 4);
  for (let i = 0; i < uv.count; i++) colors.set([c.r * 255, c.g * 255, c.b * 255, Math.min(1, alpha) * 255], i * 4);
  g.setAttribute('color', new THREE.BufferAttribute(colors, 4, true));
  return g;
}

const css = (c: number) => `#${c.toString(16).padStart(6, '0')}`;
const FONT = '"DIN Condensed", "Arial Narrow", "Roboto Condensed", Arial, sans-serif';
function paintAtlas(atlas: Atlas) {
  const canvas = document.createElement('canvas'); canvas.width = W; canvas.height = H;
  const c = canvas.getContext('2d')!;
  for (const cell of atlas.cells.values()) {
    c.save(); c.beginPath(); c.rect(cell.x, cell.y, cell.w, cell.h); c.clip(); c.translate(cell.x, cell.y);
    draw(c, cell.d, cell.w, cell.h);
    c.restore();
  }
  const t = new THREE.CanvasTexture(canvas);
  t.anisotropy = 8; t.premultiplyAlpha = true; t.colorSpace = THREE.NoColorSpace;
  return t;
}
const rng = (seed: number) => () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const seedOf = (s: string) => [...s].reduce((a, ch) => Math.imul(a ^ ch.charCodeAt(0), 16777619), 2166136261);

function write(c: CanvasRenderingContext2D, text: string, x: number, y: number, h: number, max: number, align: CanvasTextAlign = 'center', weight = 700) {
  c.save(); c.font = `${weight} ${h}px ${FONT}`; c.textBaseline = 'middle'; c.textAlign = align;
  const w = c.measureText(text).width; c.translate(x, y + h * 0.05); c.scale(Math.min(1, max / Math.max(1, w)), 1); c.fillText(text, 0, 0); c.restore();
}
/** Take flecks out of a print: thin scratches and rubbed spots. */
function rub(c: CanvasRenderingContext2D, w: number, h: number, rnd: () => number, n: number, big = 0.05) {
  c.save(); c.globalCompositeOperation = 'destination-out';
  for (let i = 0; i < n; i++) {
    c.globalAlpha = 0.25 + rnd() * 0.65; c.beginPath();
    if (rnd() < 0.35) { const x = rnd() * w, y = rnd() * h, a = rnd() * 6.3, l = h * (0.1 + rnd() * 0.5); c.lineWidth = Math.max(0.6, h * 0.008); c.moveTo(x, y); c.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); c.stroke(); }
    else { c.ellipse(rnd() * w, rnd() * h, h * big * rnd() ** 2 + 0.4, h * big * rnd() ** 2 + 0.4, rnd() * 3, 0, 7); c.fill(); }
  }
  c.restore();
}
function draw(c: CanvasRenderingContext2D, d: Decal, w: number, h: number) {
  const rnd = rng(seedOf(JSON.stringify(d)));
  switch (d.kind) {
    case 'stencil': {
      c.fillStyle = '#fff'; write(c, d.text, w / 2, h / 2, h * 0.84, w * 0.95);
      // The bridges a cut stencil leaves across its bowls.
      c.save(); c.globalCompositeOperation = 'destination-out';
      for (let x = h * 0.33; x < w - h * 0.2; x += h * 0.376) c.fillRect(x, h * 0.44, Math.max(1.4, h * 0.024), h * 0.16);
      c.restore(); rub(c, w, h, rnd, 26 + w / 7);
      break;
    }
    case 'plate': {
      const base = d.color ?? 0x9ba0a0, m = h * 0.05;
      c.fillStyle = css(base); c.fillRect(0, 0, w, h);
      for (let i = 0; i < h; i += 1) { c.fillStyle = `rgba(${rnd() < 0.5 ? '0,0,0' : '255,255,255'},${rnd() * 0.07})`; c.fillRect(0, i, w, 1); }
      const dark = (base >> 8 & 255) < 110; c.strokeStyle = c.fillStyle = dark ? '#d4d8d5' : '#15191a'; c.lineWidth = Math.max(1, h * 0.012); c.strokeRect(m, m, w - 2 * m, h - 2 * m);
      const lines = d.lines ?? [], head = lines.length ? h * 0.26 : h * 0.5;
      write(c, d.title, w / 2, lines.length ? h * 0.22 : h / 2, head, w * 0.8);
      if (lines.length) { c.fillRect(m * 2.4, h * 0.38, w - m * 4.8, Math.max(1, h * 0.01)); const row = (h * 0.52) / lines.length; lines.forEach((l, i) => write(c, l, m * 3, h * 0.42 + row * (i + 0.5), Math.min(row * 0.82, h * 0.17), w - m * 6, 'left', 500)); }
      for (const x of [m * 1.9, w - m * 1.9]) for (const y of [m * 1.9, h - m * 1.9]) { const g = c.createRadialGradient(x - 1, y - 1, 0, x, y, h * 0.035); g.addColorStop(0, '#e8ecec'); g.addColorStop(1, '#3a4042'); c.fillStyle = g; c.beginPath(); c.arc(x, y, h * 0.033, 0, 7); c.fill(); }
      grain(c, w, h, rnd, 0.1);
      break;
    }
    case 'warning': {
      const red = d.red; c.fillStyle = red ? '#a32c22' : '#d3a22e'; round(c, 0, 0, w, h, h * 0.08); c.fill();
      c.strokeStyle = c.fillStyle = red ? '#ece7dc' : '#17181a'; c.lineWidth = h * 0.03; round(c, h * 0.04, h * 0.04, w - h * 0.08, h * 0.92, h * 0.06); c.stroke();
      const s = h * 0.36, x = h * 0.42, y = h * 0.5; c.beginPath(); c.moveTo(x, y - s * 0.72); c.lineTo(x + s * 0.76, y + s * 0.6); c.lineTo(x - s * 0.76, y + s * 0.6); c.closePath(); c.lineJoin = 'round'; c.lineWidth = h * 0.05; c.stroke();
      c.fillRect(x - h * 0.022, y - s * 0.28, h * 0.044, s * 0.46); c.beginPath(); c.arc(x, y + s * 0.38, h * 0.03, 0, 7); c.fill();
      const left = h * 0.86, room = w - left - h * 0.1;
      write(c, d.title, left, d.text ? h * 0.34 : h / 2, h * 0.32, room, 'left'); if (d.text) write(c, d.text, left, h * 0.68, h * 0.19, room, 'left', 500);
      grain(c, w, h, rnd, 0.16); rub(c, w, h, rnd, 40, 0.03);
      break;
    }
    case 'flow': {
      c.fillStyle = css(d.color ?? 0x1f6a64); c.fillRect(0, 0, w, h); c.fillStyle = '#e9ece8';
      write(c, d.text, w / 2, h / 2, h * 0.62, w - h * 1.9);
      const arrow = (x: number, s: number) => { c.beginPath(); c.moveTo(x + s * h * 0.32, h / 2); c.lineTo(x - s * h * 0.18, h * 0.2); c.lineTo(x - s * h * 0.18, h * 0.8); c.closePath(); c.fill(); };
      arrow(h * 0.5, d.back ? -1 : 1); arrow(w - h * 0.5, d.back ? -1 : 1);
      grain(c, w, h, rnd, 0.14); rub(c, w, h, rnd, 30, 0.05);
      break;
    }
    case 'hazard': {
      c.fillStyle = css(d.color ?? 0xc99a2b); c.fillRect(0, 0, w, h); c.fillStyle = '#15171a';
      const step = w / 6; for (let i = -Math.ceil(h / step) - 1; i < 7; i++) { c.beginPath(); c.moveTo(i * step, h); c.lineTo(i * step + step / 2, h); c.lineTo(i * step + step / 2 + h, 0); c.lineTo(i * step + h, 0); c.closePath(); c.fill(); }
      grain(c, w, h, rnd, 0.2); rub(c, w, h, rnd, 90, 0.14);
      break;
    }
    case 'tag': {
      c.beginPath(); c.moveTo(w * 0.22, h * 0.12); c.lineTo(w * 0.78, h * 0.12); c.lineTo(w * 0.98, h * 0.24); c.lineTo(w * 0.98, h * 0.98); c.lineTo(w * 0.02, h * 0.98); c.lineTo(w * 0.02, h * 0.24); c.closePath();
      c.fillStyle = d.red ? '#b23a2c' : '#cfc8b2'; c.fill(); c.fillStyle = '#1c1b18'; write(c, d.title, w / 2, h * 0.36, h * 0.12, w * 0.84);
      for (let i = 0; i < 4; i++) { c.fillRect(w * 0.12, h * (0.52 + i * 0.105), w * 0.76, 1); if (i < 3) { c.strokeStyle = '#2a3350'; c.lineWidth = 1.2; c.beginPath(); let x = w * 0.16; c.moveTo(x, h * (0.5 + i * 0.105)); while (x < w * (0.4 + rnd() * 0.45)) { x += w * 0.05; c.lineTo(x, h * (0.485 + i * 0.105 + rnd() * 0.03)); } c.stroke(); } }
      c.save(); c.globalCompositeOperation = 'destination-out'; c.beginPath(); c.arc(w / 2, h * 0.19, w * 0.06, 0, 7); c.fill(); c.restore();
      c.strokeStyle = '#8d8a80'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(w * 0.48, h * 0.17); c.lineTo(w * 0.4, 0); c.moveTo(w * 0.52, h * 0.17); c.lineTo(w * 0.62, 0); c.stroke(); grain(c, w, h, rnd, 0.12);
      break;
    }
    case 'dial': {
      const r = w / 2; c.fillStyle = d.dark ? '#192125' : '#d8dad2'; c.beginPath(); c.arc(r, r, r * 0.98, 0, 7); c.fill(); c.translate(r, r);
      const a = (t: number) => (-225 + 270 * t) * Math.PI / 180;
      c.lineWidth = r * 0.1; c.strokeStyle = d.dark ? '#ee5324' : '#a32c22'; c.beginPath(); c.arc(0, 0, r * 0.8, a(0.82), a(1)); c.stroke(); c.strokeStyle = d.dark ? '#64bba6' : '#2d6b4a'; c.beginPath(); c.arc(0, 0, r * 0.8, a(d.dark ? 0.08 : 0.32), a(d.dark ? 0.76 : 0.7)); c.stroke();
      c.strokeStyle = c.fillStyle = d.dark ? '#faeac4' : '#15171a';
      for (let i = 0; i <= 20; i++) { const t = a(i / 20), l = i % 4 ? 0.8 : 0.7; c.lineWidth = r * (i % 4 ? 0.015 : 0.035); c.beginPath(); c.moveTo(Math.cos(t) * r * l, Math.sin(t) * r * l); c.lineTo(Math.cos(t) * r * 0.88, Math.sin(t) * r * 0.88); c.stroke(); if (i % 4 === 0) write(c, String(Math.round(d.max * i / 20)), Math.cos(t) * r * 0.54, Math.sin(t) * r * 0.54, r * 0.2, r * 0.4); }
      write(c, d.unit, 0, r * 0.5, r * 0.18, r); if (d.at === undefined) break; const n = a(d.at); c.strokeStyle = d.dark ? '#ffad38' : '#a32018'; c.lineWidth = r * 0.045; c.beginPath(); c.moveTo(-Math.cos(n) * r * 0.2, -Math.sin(n) * r * 0.2); c.lineTo(Math.cos(n) * r * 0.76, Math.sin(n) * r * 0.76); c.stroke(); c.beginPath(); c.arc(0, 0, r * 0.09, 0, 7); c.fill();
      break;
    }
    default: grime(c, d.kind, w, h, rng((d.seed ?? 0) * 977 + seedOf(d.kind) + Math.round(h * 13)));
  }
}
function round(c: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) { c.beginPath(); c.roundRect(x, y, w, h, r); }
function grain(c: CanvasRenderingContext2D, w: number, h: number, rnd: () => number, k: number) {
  c.save(); c.globalCompositeOperation = 'source-atop';
  for (let i = 0; i < w * h / 50; i++) { c.fillStyle = `rgba(${rnd() < 0.6 ? '18,16,12' : '240,240,235'},${rnd() * k})`; const s = 0.5 + rnd() ** 4 * h * 0.12; c.fillRect(rnd() * w, rnd() * h, s, s * (0.4 + rnd())); }
  const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, 'rgba(20,18,14,0)'); g.addColorStop(1, `rgba(20,18,14,${k * 1.6})`); c.fillStyle = g; c.fillRect(0, 0, w, h); c.restore();
}
/** Dirt is painted by adding many soft marks: no hard shape anywhere, and nothing reaches the cell's border. */
function grime(c: CanvasRenderingContext2D, kind: string, w: number, h: number, rnd: () => number) {
  if (kind === 'shade') { for (let i = 0; i < 26; i++) { const t = 0.01 + 0.0095 * i; c.fillStyle = 'rgba(4,4,5,0.12)'; round(c, t * w, t * h, w * (1 - 2 * t), h * (1 - 2 * t), Math.max(1, w * (0.2 - 0.6 * t))); c.fill(); } return; }
  const tone = { drip: ['34,31,24', '58,50,36'], leak: ['176,186,180', '140,150,140'], rust: ['96,48,22', '130,74,34'], scuff: ['14,15,16', '60,60,58'], bloom: ['30,30,24', '58,54,40'], frost: ['216,232,238', '236,246,250'], crack: ['16,14,12', '40,34,28'] }[kind]!;
  const ink = (a: number) => `rgba(${tone[rnd() < 0.6 ? 0 : 1]},${a})`;
  const blob = (x: number, y: number, r: number, a: number, sx = 1, sy = 1) => {
    c.save(); c.translate(x, y); c.scale(sx, sy); const g = c.createRadialGradient(0, 0, 0, 0, 0, r), t = tone[rnd() < 0.6 ? 0 : 1];
    g.addColorStop(0, `rgba(${t},${a})`); g.addColorStop(0.55, `rgba(${t},${a * 0.45})`); g.addColorStop(1, `rgba(${t},0)`); c.fillStyle = g; c.fillRect(-r, -r, 2 * r, 2 * r); c.restore();
  };
  if (kind === 'crack') {
    // One blow: legs that wander out from it, forking as they thin.
    const leg = (x: number, y: number, a: number, wide: number, left: number) => { while (left > 0 && wide > 0.35) { const l = Math.min(left, w * (0.03 + rnd() * 0.05)), nx = x + Math.cos(a) * l, ny = y + Math.sin(a) * l; c.strokeStyle = ink(0.95); c.lineWidth = wide; c.lineCap = 'round'; c.beginPath(); c.moveTo(x, y); c.lineTo(nx, ny); c.stroke(); x = nx; y = ny; left -= l; a += (rnd() - 0.5) * 0.7; wide *= 0.96; if (rnd() < 0.1) leg(x, y, a + (rnd() < 0.5 ? -1 : 1) * (0.5 + rnd() * 0.6), wide * 0.7, left * 0.6); } };
    const x = w * (0.35 + rnd() * 0.3), y = h * (0.35 + rnd() * 0.3), a = rnd() * 6.3; for (let i = 0; i < 3; i++) leg(x, y, a + [0, 2.7, 4.4][i]! + (rnd() - 0.5) * 0.5, Math.max(1.4, w * 0.013), w * 0.6); blob(x, y, w * 0.035, 0.5);
  } else if (kind === 'drip' || kind === 'rust' || kind === 'leak') {
    for (let i = 0; i < 34; i++) {
      const x = w * (0.08 + 0.84 * (0.5 + (rnd() - 0.5) * (0.35 + rnd() * 0.65))), len = h * (0.15 + rnd() ** 1.6 * 0.78), wide = w * (0.004 + rnd() ** 3 * 0.045);
      const g = c.createLinearGradient(0, 0, 0, len), a = 0.12 + rnd() * 0.4; const t = tone[rnd() < 0.6 ? 0 : 1];
      g.addColorStop(0, `rgba(${t},${a})`); g.addColorStop(0.5, `rgba(${t},${a * 0.6})`); g.addColorStop(1, `rgba(${t},0)`); c.fillStyle = g;
      c.beginPath(); c.moveTo(x - wide, 0); c.quadraticCurveTo(x - wide * 0.7, len * 0.6, x - wide * 0.2 + (rnd() - 0.5) * wide, len); c.quadraticCurveTo(x + wide * 0.8, len * 0.6, x + wide, 0); c.fill();
      if (kind !== 'drip' && rnd() < 0.5) blob(x, len * 0.95, wide * 1.6 + 1, a, 1, 2);
    }
    for (let i = 0; i < 12; i++) blob(w * (0.15 + rnd() * 0.7), h * rnd() * 0.12, w * (0.05 + rnd() * 0.12), 0.35, 1, 0.5);
  } else if (kind === 'scuff') {
    for (let i = 0; i < 46; i++) { const x = w * (0.12 + rnd() * 0.76), y = h * (0.15 + rnd() * 0.7), l = Math.min(w * 0.35, w - x, x) * rnd(), a = (rnd() - 0.5) * 0.5; c.strokeStyle = ink(0.12 + rnd() * 0.4); c.lineWidth = 0.6 + rnd() ** 4 * h * 0.07; c.lineCap = 'round'; c.beginPath(); c.moveTo(x - l, y - Math.sin(a) * l); c.quadraticCurveTo(x, y + (rnd() - 0.5) * h * 0.08, x + l * 0.9, y + Math.sin(a) * l); c.stroke(); }
    for (let i = 0; i < 12; i++) blob(w * (0.2 + rnd() * 0.6), h * (0.3 + rnd() * 0.4), h * 0.16, 0.18, 1.6, 0.7);
  } else {
    const n = kind === 'frost' ? 420 : 120;
    for (let i = 0; i < n; i++) { const a = rnd() * 6.3, r = rnd() ** (kind === 'frost' ? 0.8 : 0.55) * 0.42, s = (0.02 + rnd() ** 2 * (kind === 'frost' ? 0.09 : 0.16)); blob(w * (0.5 + Math.cos(a) * r * (1 - s)), h * (0.5 + Math.sin(a) * r * (1 - s)), Math.min(w, h) * s, (kind === 'frost' ? 0.34 : 0.14) * (1.1 - r * 1.6), 1, 1); }
    if (kind === 'frost') for (let i = 0; i < 150; i++) { const a = rnd() * 6.3, r0 = 0.18 + rnd() * 0.16, x = w * (0.5 + Math.cos(a) * r0), y = h * (0.5 + Math.sin(a) * r0), l = Math.min(w, h) * (0.03 + rnd() * 0.1), b = a + (rnd() - 0.5) * 0.8; c.strokeStyle = ink(0.35); c.lineWidth = 0.8; c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.cos(b) * l, y + Math.sin(b) * l); c.stroke(); }
  }
}
