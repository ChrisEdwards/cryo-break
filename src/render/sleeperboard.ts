// THE SLEEPER BOARD: HALCYON's vault telemetry, live (the count: src/game/sleepers.ts). The board over the atrium's
// exit, the occupancy maps on its side walls and the vault's status terminals all draw from one model, so the
// number you read anywhere is the number everywhere.
//
// It carries two of the game's biggest beats without a word of its own (STORY.md Part 7 and Part 8):
//   the strike   a wave of pods flashing white-hot and dying red, spreading across the far bays from where the hit
//                landed, while RESIDENTS rolls down from 2,184 to 1,472 one pod at a time, the cells and the digits in
//                lockstep, the last few stragglers trickling out after the rest.
//   the ending   the single amber cell, yours, with a heartbeat and a sonar ping, cools to the same blue as the two
//                beside it; AWAKE rolls from 1 to 0, IN CRYOSLEEP goes up by one, and the footer reads
//                ALL RESIDENTS IN CRYOSLEEP.
//
// How it's built:
//   - the text is a canvas per layout (board / wall / status), shared by every screen with that layout, its chrome
//     drawn once; redrawn only while a screen is in view, faster only while something moves;
//   - the 2,184 pods are not in the canvas: they're one texel each in a shared 84 × 26 data texture, drawn by the
//     panel's fragment shader as anti-aliased rounded cells, so they stay crisp from across the hall, each with its
//     own slow cryo heartbeat, and the flashes are smooth at any refresh rate;
//   - digits roll like an odometer (each place carries into the next, a smear when it spins fast);
//   - the panel follows the room's power: an impact's brownout kills it, and it boots back up, resyncing bay by bay;
//   - the same glass as the HULL ΔT screens (src/render/panelfx.ts): scanlines, grain, tearing when a big hit lands.
import * as THREE from 'three';
import { T } from '../tuning';
import { AI_NAME, STATION } from '../game/lore';
import { Pod, PODS, GRID_W, GRID_H, VAULT, PER_BAY, YOUR_POD, podCell, podName, formatCount, type Sleepers } from '../game/sleepers';
import { stationClock } from './hullscreen';
import { audio } from '../audio';
import type { Screen, ScreenWorld } from './screens';
import { PANEL_VERT, PANEL_PARS, PANEL_OUT, panelUniforms, coverGlass, PanelPower } from './panelfx';

const FONT = '"DIN Condensed", "DIN Alternate", "Arial Narrow", "Helvetica Neue", sans-serif';
const MONO = '"SF Mono", "Menlo", "Consolas", monospace';
const COL = {
  bgTop: '#071322', bgBot: '#02060c', rule: 'rgba(150,190,235,0.2)', frame: 'rgba(169,199,255,0.55)', text: '#7f9cbf', dim: '#4a6584',
  bright: '#dcecff', cold: '#6fd6f5', warm: '#ffb347', red: '#ff4a3a', redDim: '#c23a30',
};

// ------------------------------------------------------------------ pure parts (tests/sleeperboard.test.ts)

/** the vault map's geometry in cell units: bays of 14 × 13 with gaps between them, a label band above each row */
export const MAP = { gapX: 1.5, gapY: 2.1, label: 2.1 } as const;
export const MAP_W = VAULT.across * VAULT.cols + (VAULT.across - 1) * MAP.gapX;
/** the cells' own height (the shader's rect): two bay rows and the gap (holding the second row's labels) between */
export const MAP_H = 2 * VAULT.rows + MAP.gapY;

/** where a pod's cell centre sits on the map, in cell units from its top-left */
export function mapCell(i: number): [number, number] {
  const [c, r] = podCell(i), bx = Math.floor(c / VAULT.cols), by = Math.floor(r / VAULT.rows);
  return [c + bx * MAP.gapX + 0.5, r + by * MAP.gapY + 0.5];
}

/**
 * One place of an odometer showing `v`: the digit, and how far it has rolled toward the next (0..1). Each place carries
 * only while every place below it is rolling over from 9 to 0, as the wheels of a mechanical counter do.
 */
export function odoPlace(v: number, k: number): { d: number; roll: number } {
  const p = 10 ** k, base = Math.floor(v / p);
  const below = v - base * p; // what the lower places show, 0..p
  return { d: ((base % 10) + 10) % 10, roll: k === 0 ? below : THREE.MathUtils.clamp(below - (p - 1), 0, 1) };
}

/** the bays reporting no one, and the bays partly lost: for the footer and the labels */
export function bayCounts(s: Sleepers) {
  const alive = new Array<number>(VAULT.bays).fill(0);
  for (let i = 0; i < PODS; i++) if (s.state[i] !== Pod.Lost) alive[Math.floor(i / PER_BAY)]!++;
  return alive;
}

// ------------------------------------------------------------------ the pods: one texel each, shared by every screen

const smooth = (x: number) => { const t = THREE.MathUtils.clamp(x, 0, 1); return t * t * (3 - 2 * t); };

/**
 * The vault as a data texture: R the pod's state (asleep 0, awake 0.5, lost 1), G its flash, B its warmth (a living
 * pod's amber) or ember (a lost one's red), A a fixed phase so no two heartbeats line up.
 */
export class PodTexture {
  readonly data = new Uint8Array(GRID_W * GRID_H * 4);
  readonly tex: THREE.DataTexture;
  private texel = new Int32Array(PODS);
  private v = -1; private hot = false;
  constructor(readonly s: Sleepers) {
    for (let i = 0; i < PODS; i++) { const [c, r] = podCell(i); this.texel[i] = (r * GRID_W + c) * 4; const h = Math.sin(i * 91.7 + 3.1) * 43758.5453; this.data[this.texel[i]! + 3] = Math.floor((h - Math.floor(h)) * 255); }
    this.tex = new THREE.DataTexture(this.data, GRID_W, GRID_H, THREE.RGBAFormat, THREE.UnsignedByteType);
    this.tex.magFilter = this.tex.minFilter = THREE.NearestFilter; this.tex.generateMipmaps = false; this.tex.colorSpace = THREE.NoColorSpace;
    this.update();
  }
  /** once a frame: rewritten only when the vault changed or something on it is still flashing or crossfading */
  update(): boolean {
    const s = this.s, B = T.sleeperBoard, life = B.flash + B.ember;
    if (s.version === this.v && !this.hot) return false;
    this.v = s.version; let hot = false;
    for (let i = 0; i < PODS; i++) {
      const o = this.texel[i]!, st = s.state[i], age = s.t - s.changed[i]!;
      let g = 0, b = 0;
      if (st === Pod.Lost) {
        g = age < B.flash ? 1 - smooth(age / B.flash) : 0;
        b = age < life ? 1 - smooth(age / life) : 0;
        if (age < life) hot = true;
      } else {
        const t = smooth(age / B.cool);
        b = st === Pod.Awake ? (s.from[i] === Pod.Asleep && age < B.cool ? t : 1) : (s.from[i] === Pod.Awake && age < B.cool ? 1 - t : 0);
        if (age < B.cool) hot = true;
      }
      this.data[o] = st === Pod.Lost ? 255 : st === Pod.Awake ? 128 : 0;
      this.data[o + 1] = Math.round(g * 255); this.data[o + 2] = Math.round(b * 255);
    }
    this.hot = hot; this.tex.needsUpdate = true;
    return true;
  }
  get animating() { return this.hot; }
}

// ------------------------------------------------------------------ the feed: one canvas per layout and shape

export type Layout = 'board' | 'wall' | 'status';

interface Rect { x: number; y: number; w: number; h: number }

/** an odometer's state between draws (to know how fast it spins) */
class Odo { shown: number; prev: number; speed = 0; constructor(v: number) { this.shown = this.prev = v; } }

export class BoardFeed {
  readonly canvas: HTMLCanvasElement; readonly tex: THREE.CanvasTexture;
  private x: CanvasRenderingContext2D; private chrome: HTMLCanvasElement;
  /** the vault map's cells, in canvas px (the shader draws inside it) and its cell size */
  readonly grid: Rect; readonly cell: number;
  // what the panel shows: power, alarm, interference, resync (bays 0..12)
  readonly power = new PanelPower(T.sleeperBoard);
  sync: number = VAULT.bays; glitch = 0; alarm = 0;
  private lastEvent = 0;
  private odo: Record<'res' | 'awake' | 'asleep', Odo>;
  private bays: number[]; private v = -1;
  private frame = -1; private want = false; private drawn = false; private lastDraw = -1e9;
  private lossAt = -1; private wasDropping = false; private wasAwake: number; private tickAcc = 0; private lostSeen: number;
  /** where this feed's screens hang (the nearest in sight speaks for the board) */
  readonly spots: THREE.Vector3[] = [];

  constructor(readonly layout: Layout, readonly W: number, readonly H: number, readonly s: Sleepers, readonly pods: PodTexture) {
    this.canvas = Object.assign(document.createElement('canvas'), { width: W, height: H });
    this.x = this.canvas.getContext('2d')!;
    this.tex = new THREE.CanvasTexture(this.canvas); this.tex.colorSpace = THREE.SRGBColorSpace; this.tex.anisotropy = 8;
    const g = this.gridArea(), cs = Math.min(g.w / MAP_W, g.h / (MAP_H + MAP.label));
    this.cell = cs;
    const gw = cs * MAP_W, gh = cs * MAP_H;
    // centred in the area, the first row's label band above the cells
    this.grid = { x: g.x + (g.w - gw) / 2, y: g.y + (g.h - gh - MAP.label * cs) / 2 + MAP.label * cs, w: gw, h: gh };
    this.odo = { res: new Odo(s.residents), awake: new Odo(s.awake), asleep: new Odo(s.asleep) };
    this.bays = bayCounts(s); this.wasAwake = s.awake; this.lostSeen = PODS - s.residents;
    this.chrome = this.drawChrome();
  }

  /** the vault map's place on each layout, before it's fitted to square cells */
  private gridArea(): Rect {
    const { W, H } = this;
    if (this.layout === 'board') return { x: W * 0.355, y: H * 0.17, w: W * 0.62, h: H * 0.66 };
    if (this.layout === 'wall') return { x: W * 0.03, y: H * 0.165, w: W * 0.94, h: H * 0.72 };
    return W / H > 1.3 ? { x: W * 0.6, y: H * 0.2, w: W * 0.36, h: H * 0.5 } : { x: W * 0.06, y: H * 0.7, w: W * 0.88, h: H * 0.2 };
  }

  request() { this.want = true; }

  /** once a frame however many screens share it: power, alarm, interference, sound, and the throttled redraw */
  tick(w: ScreenWorld, dt: number, alarmOn: boolean) {
    if (w.frame === this.frame) return;
    this.frame = w.frame;
    const B = T.sleeperBoard, s = this.s;
    this.powerStep(w.mains, dt);
    // interference: a big hit tears the picture (the same events the HULL ΔT screens tear on)
    for (const m of w.heat.markers(1)) {
      const at = w.heat.t - m.age;
      if (at <= this.lastEvent) continue;
      this.lastEvent = at;
      if (Math.abs(m.amount) >= T.hullScreen.glitchAt) this.glitch = Math.max(this.glitch, Math.min(1, Math.abs(m.amount) * T.hullScreen.glitchGain));
    }
    this.glitch *= Math.exp(-dt * T.hullScreen.glitchDecay); if (this.glitch < 0.004) this.glitch = 0;
    const want = alarmOn ? 0.3 + 0.25 * (0.5 + 0.5 * Math.sin(w.now * 3.2)) : s.dropping ? 0.03 + 0.04 * (0.5 + 0.5 * Math.sin(w.now * 9)) : 0;
    this.alarm += (want - this.alarm) * (1 - Math.exp(-dt * 6));
    // the digits chase the count
    const k = 1 - Math.exp(-dt * B.follow);
    for (const [o, v] of [[this.odo.res, s.residents], [this.odo.awake, s.awake], [this.odo.asleep, s.asleep]] as const) {
      o.prev = o.shown; o.shown += (v - o.shown) * k; if (Math.abs(v - o.shown) < 0.002) o.shown = v;
      o.speed = dt > 0 ? Math.abs(o.shown - o.prev) / dt : 0;
    }
    if (this.layout === 'board') this.voice(dt, w.eye);
    if (s.version !== this.v) { this.v = s.version; this.bays = bayCounts(s); }
    const moving = this.power.state === 'boot' || this.power.state === 'dying' || this.pods.animating || s.dropping
      || this.odo.res.shown !== s.residents || this.odo.awake.shown !== s.awake || this.odo.asleep.shown !== s.asleep;
    const fps = moving ? B.animFps : B.fps;
    if ((this.want || !this.drawn) && (w.now - this.lastDraw >= 1 / fps || !this.drawn)) { this.draw(w, alarmOn); this.lastDraw = w.now; this.drawn = true; }
    this.want = false;
  }

  /** the panel on the room's mains (panelfx.ts): dies in a flicker when it drops, boots and resyncs bay by bay */
  private powerStep(mains: number, dt: number) {
    const P = this.power, ev = P.step(mains, dt);
    if (ev === 'boot') { this.sync = 0; if (this.layout === 'board') this.play('board_boot', T.sleeperBoard.boot); }
    // the boot card holds for the first 30%, then the twelve bays resync one after another
    if (P.state === 'boot') this.sync = P.boot < 0.3 ? 0 : Math.min(VAULT.bays, ((P.boot - 0.3) / 0.62) * VAULT.bays);
    else if (P.state === 'on') this.sync = VAULT.bays;
  }

  // ---------------------------------------------------------------- sound
  private play(name: 'board_alert' | 'board_tick' | 'board_settle' | 'board_boot', volume: number, pitch = 1, eye?: THREE.Vector3) {
    if (!this.spots.length) return;
    const from = eye ?? this.spots[0]!;
    let best = this.spots[0]!; for (const p of this.spots) if (p.distanceToSquared(from) < best.distanceToSquared(from)) best = p;
    audio.play(name, { pos: best, volume, pitch });
  }
  private eye = new THREE.Vector3();
  /** the text's alpha this draw (dimmed while the bays resync) */
  private dim = 1;
  private voice(dt: number, eye: THREE.Vector3) {
    const B = T.sleeperBoard, s = this.s; this.eye.copy(eye);
    const live = this.power.live;
    if (s.lastLoss && s.lastLoss.at !== this.lossAt) { this.lossAt = s.lastLoss.at; if (live) this.play('board_alert', B.alert, 1, eye); }
    // soft telemetry ticks, as many as the pods dropping (to a cap), falling in pitch as the count goes
    const lost = PODS - s.residents, fresh = lost - this.lostSeen; this.lostSeen = lost;
    if (s.dropping && live) {
      const rate = Math.min(B.tickRate, 2 + (fresh / Math.max(dt, 1e-3)) * 0.09);
      this.tickAcc += dt * rate;
      if (this.tickAcc >= 1) { this.tickAcc -= Math.floor(this.tickAcc); this.play('board_tick', B.tick * (0.65 + 0.35 * Math.random()), 1.12 - 0.34 * s.progress + (Math.random() - 0.5) * 0.06, eye); }
    } else this.tickAcc = 0;
    if (this.wasDropping && !s.dropping && live) this.play('board_settle', B.settle, 1, eye);
    if (s.awake !== this.wasAwake && live) this.play('board_settle', B.settle * 0.8, s.awake < this.wasAwake ? 0.84 : 1.12, eye);
    this.wasDropping = s.dropping; this.wasAwake = s.awake;
  }

  // ---------------------------------------------------------------- drawing

  /** what never changes: background, frame, rules, bay outlines on the map, fixed labels */
  private drawChrome() {
    const { W, H } = this, c = Object.assign(document.createElement('canvas'), { width: W, height: H }), x = c.getContext('2d')!;
    const g = x.createLinearGradient(0, 0, 0, H); g.addColorStop(0, COL.bgTop); g.addColorStop(1, COL.bgBot);
    x.fillStyle = g; x.fillRect(0, 0, W, H);
    x.fillStyle = 'rgba(140,180,220,0.022)'; for (let yy = 0; yy < H; yy += 3) x.fillRect(0, yy, W, 1);
    const u = H / 566, inset = Math.round(12 * u);
    x.strokeStyle = COL.frame; x.lineWidth = Math.max(1.5, 3 * u); x.strokeRect(inset, inset, W - inset * 2, H - inset * 2);
    // corner brackets: a heavier tick at each corner, like a display bezel's registration marks
    x.lineWidth = Math.max(2, 5 * u); const L = Math.round(26 * u), i2 = inset + Math.round(6 * u);
    for (const [cx, cy, sx, sy] of [[i2, i2, 1, 1], [W - i2, i2, -1, 1], [i2, H - i2, 1, -1], [W - i2, H - i2, -1, -1]] as const) {
      x.beginPath(); x.moveTo(cx, cy + sy * L); x.lineTo(cx, cy); x.lineTo(cx + sx * L, cy); x.stroke();
    }
    // the map: every bay outlined, faint
    const G = this.grid, cs = this.cell;
    x.strokeStyle = 'rgba(120,170,220,0.16)'; x.lineWidth = 1;
    for (let b = 0; b < VAULT.bays; b++) {
      const bx = b % VAULT.across, by = Math.floor(b / VAULT.across);
      const x0 = G.x + bx * (VAULT.cols + MAP.gapX) * cs, y0 = G.y + by * (VAULT.rows + MAP.gapY) * cs;
      x.strokeRect(Math.round(x0 - cs * 0.35) + 0.5, Math.round(y0 - cs * 0.35) + 0.5, Math.round(VAULT.cols * cs + cs * 0.7), Math.round(VAULT.rows * cs + cs * 0.7));
    }
    x.textBaseline = 'alphabetic';
    if (this.layout === 'board') {
      const pad = Math.round(36 * u);
      x.font = `bold ${Math.round(46 * u)}px ${FONT}`; x.fillStyle = COL.bright; x.fillText(AI_NAME, pad, Math.round(72 * u));
      const tw = x.measureText(AI_NAME + '  ').width;
      x.fillStyle = COL.text; x.fillText('//  CRYOSTASIS MANAGEMENT', pad + tw, Math.round(72 * u));
      x.fillStyle = COL.rule; x.fillRect(pad, Math.round(92 * u), W - pad * 2, 1);
      x.fillRect(Math.round(W * 0.335), Math.round(108 * u), 1, Math.round(392 * u));
      x.font = `${Math.round(19 * u)}px ${MONO}`; x.fillStyle = COL.text;
      x.fillText('RESIDENTS', pad, Math.round(136 * u));
      x.fillText('AWAKE', pad, Math.round(400 * u));
      x.fillText('IN CRYOSLEEP', pad + Math.round(200 * u), Math.round(400 * u));
      x.fillStyle = COL.rule; x.fillRect(pad, Math.round(364 * u), Math.round(W * 0.335) - pad - Math.round(24 * u), 1);
      this.legend(x, G.x - cs * 0.35, G.y + G.h + cs * 2.3, Math.round(15 * u));
    } else if (this.layout === 'wall') {
      const pad = Math.round(W * 0.03);
      x.font = `bold ${Math.round(H * 0.085)}px ${FONT}`; x.fillStyle = COL.bright; x.fillText('CRYO VAULT', pad, Math.round(H * 0.115));
      const tw = x.measureText('CRYO VAULT  ').width;
      x.fillStyle = COL.text; x.fillText('·  OCCUPANCY', pad + tw, Math.round(H * 0.115));
      x.fillStyle = COL.rule; x.fillRect(pad, Math.round(H * 0.145), W - pad * 2, 1);
      this.legend(x, G.x - cs * 0.35, H - Math.round(H * 0.045), Math.round(H * 0.032));
    } else {
      const pad = Math.round(W * 0.045), s = W / 640;
      x.font = `bold ${Math.round(30 * s)}px ${FONT}`; x.fillStyle = COL.bright; x.fillText(`${AI_NAME} · SLEEP CYCLE`, pad, Math.round(44 * s));
      x.fillStyle = COL.rule; x.fillRect(pad, Math.round(58 * s), W - pad * 2, 1);
      const lh = Math.round(25 * s), y0 = Math.round(88 * s);
      x.font = `${Math.round(17 * s)}px ${MONO}`; x.fillStyle = COL.text;
      const rows: [string, string?][] = [['CYCLE', '0447'], ['SCHEDULED', '0012'], ['OVERRUN', '435 CYCLES'], [''], ['RESIDENTS'], ['AWAKE'], ['IN CRYOSLEEP'], [''], ['WAKE REQUESTS · "WHEN SAFE"'], ['  QUEUED', '1,204'], ['  GRANTED', '0']];
      rows.forEach(([k, v], i) => { if (!k) return; x.fillStyle = COL.text; x.fillText(k, pad, y0 + i * lh); if (v) { x.fillStyle = '#a9c7ee'; x.fillText(v, this.valueX(), y0 + i * lh); } });
      x.font = `${Math.round(11 * s)}px ${MONO}`; x.fillStyle = COL.dim; x.fillText(`VAULT  ·  ${VAULT.bays} BAYS  ·  ${formatCount(PODS)} PODS`, G.x - cs * 0.35, G.y - cs * 2.4);
    }
    return c;
  }

  /** where the status terminal's values start */
  private valueX() { return Math.round(this.W * (this.W / this.H > 1.3 ? 0.33 : 0.5)); }

  private legend(x: CanvasRenderingContext2D, x0: number, y: number, size: number) {
    x.font = `${size}px ${MONO}`; let lx = x0;
    const sq = Math.round(size * 0.72);
    for (const [label, fill, stroke] of [['IN CRYOSLEEP', COL.cold, ''], ['AWAKE', COL.warm, ''], ['NO SIGNAL', '', COL.redDim]] as const) {
      if (fill) { x.fillStyle = fill; x.fillRect(lx, y - sq, sq, sq); } else { x.strokeStyle = stroke; x.lineWidth = 1.5; x.strokeRect(lx + 0.75, y - sq + 0.75, sq - 1.5, sq - 1.5); }
      lx += sq + size * 0.5; x.fillStyle = COL.text; x.fillText(label, lx, y); lx += x.measureText(label).width + size * 1.6;
    }
  }

  /**
   * A count as odometer wheels: right-aligned at (xr, y) (baseline). Each digit has its own fixed slot; a place that's
   * rolling slides between its two digits, clipped to its window; one spinning fast smears.
   */
  private count(o: Odo, xr: number, y: number, size: number, color: string, glow = 0, align: 'left' | 'right' = 'right', font = `bold ${size}px ${FONT}`) {
    const x = this.x, v = Math.max(0, o.shown);
    x.font = font;
    const dw = x.measureText('0').width * 1.04, cw = x.measureText(',').width * 1.1;
    const n = Math.max(1, String(Math.ceil(v - 1e-6)).length);
    let total = 0; for (let k = n - 1; k >= 0; k--) total += dw + (k > 0 && k % 3 === 0 ? cw : 0);
    let cx = align === 'right' ? xr - total : xr;
    const lh = size * 0.92, top = y - size * 0.8, hgt = size * 0.86;
    x.fillStyle = color; x.shadowColor = color; x.shadowBlur = glow;
    for (let k = n - 1; k >= 0; k--) {
      const { d, roll } = odoPlace(v, k);
      const spin = o.speed / 10 ** k; // digits a second this place turns
      x.save(); x.beginPath(); x.rect(cx - 2, top, dw + 4, hgt); x.clip();
      const draw = (digit: number, dy: number, a: number) => { x.globalAlpha = a * this.dim; const t = String(digit % 10), w = x.measureText(t).width; x.fillText(t, cx + (dw - w) / 2, y + dy); };
      if (spin > 9) { // a blur of passing digits
        for (let j = -2; j <= 2; j++) draw(d + j + 10, (j - roll) * lh, 0.32);
      } else {
        draw(d, -roll * lh, 1);
        if (roll > 0.001) draw(d + 1, (1 - roll) * lh, 1); // the next digit rises from below as it counts up (and sinks as it counts down)
      }
      x.restore();
      cx += dw;
      if (k > 0 && k % 3 === 0) { x.globalAlpha = this.dim; x.fillText(',', cx + (cw - x.measureText(',').width) / 2, y); cx += cw; }
    }
    x.globalAlpha = this.dim; x.shadowBlur = 0;
    return total;
  }

  private draw(w: ScreenWorld, alarmOn: boolean) {
    const { x, W, H, s } = this;
    x.drawImage(this.chrome, 0, 0);
    if (this.power.dark) { x.fillStyle = '#000'; x.fillRect(0, 0, W, H); this.tex.needsUpdate = true; return; }
    if (this.power.state === 'boot' && this.power.boot < 0.3) { this.bootCard(); this.tex.needsUpdate = true; return; }
    x.textBaseline = 'alphabetic';
    const clock = stationClock(w.heat.t), syncing = this.sync < VAULT.bays, blink = Math.floor(w.now * 2.4) % 2 === 0;
    const loss = s.lastLoss, dead = this.bays.filter((n) => n === 0).length;
    // the counts, dim while the bays resync
    this.dim = syncing ? 0.4 : 1;
    x.globalAlpha = this.dim;
    if (this.layout === 'board') {
      const u = H / 566, pad = Math.round(36 * u), colR = Math.round(W * 0.335) - Math.round(26 * u);
      x.font = `${Math.round(19 * u)}px ${MONO}`; x.fillStyle = COL.text;
      const right = `CYCLE 0447  ·  ${STATION}  ·  ${clock}`; x.fillText(right, W - pad - x.measureText(right).width, Math.round(70 * u));
      x.font = `${Math.round(13 * u)}px ${MONO}`; x.fillStyle = COL.dim;
      const tag = 'VAULT TELEMETRY · LIVE'; x.fillText(tag, W - pad - x.measureText(tag).width, Math.round(40 * u));
      const dropping = s.dropping;
      this.count(this.odo.res, colR, Math.round(292 * u), Math.round(178 * u), dropping ? '#ffd2cc' : COL.bright, 22 * u);
      // the delta: what changed, and when (station time)
      x.font = `bold ${Math.round(30 * u)}px ${FONT}`;
      if (loss) {
        const dn = `▼ ${formatCount(PODS - s.residents)}`;
        x.fillStyle = COL.red; x.shadowColor = COL.red; x.shadowBlur = 10 * u; x.fillText(dn, pad, Math.round(338 * u)); x.shadowBlur = 0;
        const dw = x.measureText(dn).width;
        x.font = `${Math.round(17 * u)}px ${MONO}`; x.fillStyle = COL.redDim;
        x.fillText(`VITALS LOST  ·  ${stationClock(loss.clock)}`, pad + dw + Math.round(16 * u), Math.round(336 * u));
      } else { x.font = `${Math.round(17 * u)}px ${MONO}`; x.fillStyle = COL.dim; x.fillText('■ ALL PODS REPORTING', pad, Math.round(336 * u)); }
      const aw = s.awake > 0 || this.odo.awake.shown > 0.01;
      this.count(this.odo.awake, pad, Math.round(500 * u), Math.round(112 * u), aw ? COL.warm : COL.cold, aw ? 18 * u : 8 * u, 'left');
      this.count(this.odo.asleep, colR, Math.round(468 * u), Math.round(60 * u), COL.cold, 8 * u);
      this.bayLabels(Math.round(13 * u));
      // the footer: the vault's state in one line
      const fy = Math.round(522 * u), fh = Math.round(30 * u);
      const st = this.state(alarmOn, dead, syncing);
      // an alarm flashes a solid bar; a standing fault sits in a dim red one; all well is a faint cold strip
      const lit = st.tone === 'red' && st.flash && blink;
      const fill = lit ? 'rgba(255,74,58,0.88)' : st.tone === 'red' ? 'rgba(255,74,58,0.16)' : st.tone === 'amber' ? 'rgba(255,179,71,0.12)' : 'rgba(111,214,245,0.08)';
      x.fillStyle = fill; x.fillRect(pad - 6 * u, fy, W - pad * 2 + 12 * u, fh);
      if (st.tone === 'red' && !lit) { x.fillStyle = 'rgba(255,74,58,0.7)'; x.fillRect(pad - 6 * u, fy, 3 * u, fh); }
      x.font = `bold ${Math.round(20 * u)}px ${FONT}`; x.fillStyle = lit ? '#160404' : st.tone === 'red' ? '#ff8a7a' : COL.bright;
      x.fillText(st.text, pad + 6 * u, fy + fh - Math.round(8 * u));
      const wake = s.state[YOUR_POD] === Pod.Awake ? `▲ UNSCHEDULED WAKE  ·  POD ${podName(YOUR_POD)}` : '';
      if (wake) { x.fillStyle = lit ? '#160404' : COL.warm; x.fillText(wake, W - pad - 4 * u - x.measureText(wake).width, fy + fh - Math.round(8 * u)); }
    } else if (this.layout === 'wall') {
      const pad = Math.round(W * 0.03), fs = Math.round(H * 0.075);
      // right of the title: the two live counts
      const aw = s.awake > 0 || this.odo.awake.shown > 0.01;
      const xr = W - pad;
      const wA = this.count(this.odo.awake, xr, Math.round(H * 0.115), fs, aw ? COL.warm : COL.cold, 6);
      x.font = `${Math.round(H * 0.03)}px ${MONO}`; x.fillStyle = COL.text;
      const la = 'AWAKE'; x.fillText(la, xr - wA - x.measureText(la).width - 10, Math.round(H * 0.105));
      const xr2 = xr - wA - x.measureText(la).width - Math.round(W * 0.04);
      const wS = this.count(this.odo.asleep, xr2, Math.round(H * 0.115), fs, COL.cold, 6);
      x.font = `${Math.round(H * 0.03)}px ${MONO}`; x.fillStyle = COL.text;
      const ls = 'IN CRYOSLEEP'; x.fillText(ls, xr2 - wS - x.measureText(ls).width - 10, Math.round(H * 0.105));
      this.bayLabels(Math.round(H * 0.03));
      const st = this.state(alarmOn, dead, syncing);
      x.font = `bold ${Math.round(H * 0.036)}px ${FONT}`; x.fillStyle = st.tone === 'red' ? (blink || !st.flash ? COL.red : COL.redDim) : COL.text;
      x.fillText(st.text, W - pad - x.measureText(st.text).width, H - Math.round(H * 0.045));
    } else {
      const s2 = W / 640, lh = Math.round(25 * s2), y0 = Math.round(88 * s2), vx = this.valueX();
      const fs = Math.round(17 * s2), mono = `bold ${fs}px ${MONO}`;
      this.count(this.odo.res, vx, y0 + 4 * lh, fs * 1.15, COL.bright, 0, 'left', mono);
      if (loss) { x.font = `${Math.round(15 * s2)}px ${MONO}`; x.fillStyle = COL.red; x.fillText(`▼ ${formatCount(PODS - s.residents)}`, vx + Math.round(76 * s2), y0 + 4 * lh); }
      const aw = s.awake > 0 || this.odo.awake.shown > 0.01;
      this.count(this.odo.awake, vx, y0 + 5 * lh, fs * 1.15, aw ? COL.warm : COL.cold, 0, 'left', mono);
      this.count(this.odo.asleep, vx, y0 + 6 * lh, fs * 1.15, COL.cold, 0, 'left', mono);
      x.font = `bold ${Math.round(19 * s2)}px ${FONT}`;
      const pad = Math.round(W * 0.045), by = H - Math.round(22 * s2);
      const st = this.state(alarmOn, dead, syncing);
      if (s.state[YOUR_POD] === Pod.Awake && !st.flash) { x.fillStyle = blink ? COL.red : COL.redDim; x.fillText(`▲ POD ${podName(YOUR_POD)} UNSCHEDULED WAKE`, pad, by); }
      else { x.fillStyle = st.tone === 'red' ? (blink ? COL.red : COL.redDim) : COL.cold; x.fillText(st.text, pad, by); }
      x.font = `${Math.round(12 * s2)}px ${MONO}`; x.fillStyle = COL.dim; x.fillText(clock, W - pad - x.measureText(clock).width, Math.round(44 * s2));
    }
    x.globalAlpha = 1;
    if (syncing) this.syncBar();
    this.tex.needsUpdate = true;
  }

  /** the footer's word on the vault: what a duty officer would need from across the room */
  private state(alarmOn: boolean, dead: number, syncing: boolean): { text: string; tone: 'red' | 'amber' | 'cold'; flash: boolean } {
    const s = this.s;
    if (syncing) return { text: `RESYNC  ·  BAY ${String(Math.min(VAULT.bays, Math.floor(this.sync) + 1)).padStart(2, '0')} / ${VAULT.bays}`, tone: 'amber', flash: false };
    if (s.dropping) {
      const hit = this.bays.map((n, i) => (n < PER_BAY ? String(i + 1).padStart(2, '0') : '')).filter(Boolean).join(' ');
      return { text: `▲ SIGNAL LOSS  ·  BAYS ${hit}`, tone: 'red', flash: true };
    }
    if (alarmOn) return { text: '▲ VAULT LOCKDOWN', tone: 'red', flash: true };
    // the game's last frame: quiet, and true (residents are the living; the dark bays still say the rest)
    if (s.awake === 0) return { text: 'STATE: ALL RESIDENTS IN CRYOSLEEP', tone: 'cold', flash: false };
    if (s.lastLoss) return { text: `STATE: DEGRADED  ·  ${dead} BAY${dead === 1 ? '' : 'S'} NO SIGNAL  ·  ${formatCount(PODS - s.residents)} VITALS LOST`, tone: 'red', flash: false };
    return { text: 'STATE: NOMINAL  ·  ALL BAYS REPORTING', tone: 'cold', flash: false };
  }

  /** each bay's name and how many in it still report, over its block (red, or NO SIGNAL, once it's lost people) */
  private bayLabels(size: number) {
    const x = this.x, G = this.grid, cs = this.cell;
    x.font = `${size}px ${MONO}`;
    for (let b = 0; b < VAULT.bays; b++) {
      const bx = b % VAULT.across, by = Math.floor(b / VAULT.across);
      const x0 = G.x + bx * (VAULT.cols + MAP.gapX) * cs - cs * 0.3, x1 = x0 + VAULT.cols * cs + cs * 0.6;
      const y = G.y + by * (VAULT.rows + MAP.gapY) * cs - cs * 0.75;
      const synced = b < Math.floor(this.sync) || this.sync >= VAULT.bays;
      x.fillStyle = synced ? COL.text : COL.dim; x.fillText(`BAY ${String(b + 1).padStart(2, '0')}`, x0, y);
      if (!synced) continue;
      const n = this.bays[b]!, t = n === 0 ? 'NO SIGNAL' : n < PER_BAY ? String(n) : String(PER_BAY);
      x.fillStyle = n === 0 ? COL.red : n < PER_BAY ? '#ff8a6a' : COL.bright;
      x.fillText(t, x1 - x.measureText(t).width, y);
    }
  }

  /** the first moments of a boot: the maker's card and a self-test line */
  private bootCard() {
    const { x, W, H } = this, u = H / 566, f = this.power.boot / 0.3;
    x.fillStyle = '#02050a'; x.fillRect(0, 0, W, H);
    x.textAlign = 'center'; x.textBaseline = 'middle';
    x.font = `bold ${Math.round(Math.min(W * 0.05, 64 * u))}px ${FONT}`; x.fillStyle = COL.bright;
    x.fillText(`${STATION}  ·  VAULT TELEMETRY`, W / 2, H * 0.44);
    x.font = `${Math.round(Math.max(10, 16 * u))}px ${MONO}`; x.fillStyle = COL.text;
    x.fillText(f < 0.5 ? 'POWER RESTORED  ·  SELF-TEST' : `SELF-TEST OK  ·  ${formatCount(PODS)} CHANNELS`, W / 2, H * 0.56);
    const bw = W * 0.3; x.fillStyle = COL.rule; x.fillRect(W / 2 - bw / 2, H * 0.63, bw, 2); x.fillStyle = COL.cold; x.fillRect(W / 2 - bw / 2, H * 0.63, bw * Math.min(1, f), 2);
    x.textAlign = 'left'; x.textBaseline = 'alphabetic';
  }

  /** while the bays resync: a progress rule under the map */
  private syncBar() {
    const { x } = this, G = this.grid;
    x.fillStyle = COL.rule; x.fillRect(G.x, G.y + G.h + this.cell * 0.9, G.w, 2);
    x.fillStyle = COL.warm; x.fillRect(G.x, G.y + G.h + this.cell * 0.9, G.w * this.sync / VAULT.bays, 2);
  }
}

// ------------------------------------------------------------------ the panel shader: the canvas, and the pods over it

const FRAG = /* glsl */ `
  ${PANEL_PARS}
  uniform sampler2D uPods;
  uniform vec4 uGrid;        // the cells' rect in uv (x0, y0, x1, y1; y up)
  uniform vec2 uMap;         // the map's size in cell units (gaps included)
  uniform vec2 uGap;         // gap between bays, cell units (x, y)
  uniform vec2 uYou;         // your pod's cell centre, cell units from the map's top-left
  uniform float uYouWarm, uSync, uPower;
  uniform vec3 uCold, uWarm, uLost;
  float sdBox(vec2 p, vec2 b, float r) { vec2 q = abs(p) - b + r; return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r; }
  vec3 pods(vec2 uv) {
    vec2 g = (uv - uGrid.xy) / (uGrid.zw - uGrid.xy);
    float ux = g.x * uMap.x, uy = (1.0 - g.y) * uMap.y;
    float aa = max(fwidth(ux), 1e-3);
    vec3 c = vec3(0.0);
    // your pod's sonar: a ring off the warm cell every heartbeat or so, out across the bays
    vec2 dy = vec2(ux, uy) - uYou;
    float ph = fract(uTime * 0.42), rad = ph * 9.0;
    float ring = exp(-pow((length(dy) - rad) * 2.4, 2.0)) * pow(1.0 - ph, 2.0);
    if (g.x > -0.02 && g.x < 1.02 && g.y > -0.05 && g.y < 1.05) c += uWarm * ring * 0.9 * uYouWarm;
    if (g.x < 0.0 || g.x > 1.0 || g.y < 0.0 || g.y > 1.0) return c;
    float bw = 14.0 + uGap.x, bh = 13.0 + uGap.y;
    float bx = floor(ux / bw), by = floor(uy / bh), wx = ux - bx * bw, wy = uy - by * bh;
    if (wx >= 14.0 || wy >= 13.0) return c;
    float col = bx * 14.0 + floor(wx), row = by * 13.0 + floor(wy);
    vec4 d = texture2D(uPods, (vec2(col, row) + 0.5) / vec2(84.0, 26.0));
    // a bay still resyncing after a boot: an empty socket, the sweep filling it
    float bay = by * 6.0 + bx, live = step(bay + 1.0, uSync + 1e-3) + step(bay, uSync) * (1.0 - step(bay + 1.0, uSync + 1e-3)) * step(floor(wx) / 14.0, fract(uSync));
    vec2 f = vec2(fract(wx), fract(wy)) - 0.5;
    float sd = sdBox(f, vec2(0.36), 0.1);
    float body = 1.0 - smoothstep(-aa, aa, sd);
    float glow = exp(-max(sd, 0.0) * 10.0) * (1.0 - body);
    if (live < 0.5) {
      float sweep = step(bay, uSync) * exp(-pow((wx - fract(uSync) * 14.0) * 1.5, 2.0));
      return c + vec3(0.03, 0.05, 0.07) * body + uWarm * sweep * 0.5 * body;
    }
    float lost = step(0.75, d.r), awake = step(0.25, d.r) * (1.0 - lost);
    float flash = d.g, warm = d.b * (1.0 - lost), ember = d.b * lost, phase = d.a * 6.2832;
    // asleep: a cryo heartbeat, a few beats a minute, every pod on its own
    float slow = pow(0.5 + 0.5 * sin(uTime * 0.62 + phase), 10.0);
    vec3 asleep = uCold * (0.3 + 0.08 * d.a + 0.5 * slow);
    // awake: a living heartbeat, lub-dub
    float bt = fract(uTime * 1.15);
    float lub = exp(-pow(bt * 9.0, 2.0)) + 0.55 * exp(-pow((bt - 0.2) * 11.0, 2.0));
    vec3 alive = mix(asleep, uWarm * (2.0 + 1.8 * lub), warm);
    // the warm one blooms past its socket: the only living heat on the board
    float halo = exp(-max(sd, 0.0) * 3.2) * (1.0 - body);
    vec3 cellLive = alive * body + mix(alive * glow * 0.4, uWarm * halo * (0.9 + 0.9 * lub), warm);
    // lost: a dark socket with a dim red rim; while fresh, white-hot, then red, then an ember dying out
    float rim = (1.0 - smoothstep(0.0, aa * 1.6, abs(sd + 0.05))) ;
    vec3 heat = mix(uLost * 1.8 * ember, vec3(5.0, 4.2, 3.6), flash * flash);
    vec3 cellLost = uLost * 0.018 * body + uLost * 0.15 * rim + heat * (body + glow * (0.8 + 1.2 * flash));
    return c + mix(cellLive, cellLost, lost);
  }
  void main() {
    vec2 uv = panelTear(vUv);
    vec3 c = panelSample(uv) + pods(uv);
    gl_FragColor = vec4(panelFinish(c, uv) * uPower, 1.0);
    ${PANEL_OUT}
  }`;

const YOU_TEXEL = (podCell(YOUR_POD)[1] * GRID_W + podCell(YOUR_POD)[0]) * 4;

/** the shared parts of a level's vault screens (the pod texture, one feed per layout and shape) */
function feedFor(feeds: Map<string, unknown>, s: Sleepers, layout: Layout, w: number, h: number) {
  let pods = feeds.get('sleepers|pods') as PodTexture | undefined;
  if (!pods || pods.s !== s) { pods = new PodTexture(s); feeds.set('sleepers|pods', pods); }
  const Wc = layout === 'board' ? 1600 : layout === 'wall' ? 1200 : w / h > 1.3 ? 640 : 512;
  const Hc = Math.round(Wc * h / w), key = `sleepers|${layout}|${Wc}x${Hc}`;
  let f = feeds.get(key) as BoardFeed | undefined;
  if (!f) { f = new BoardFeed(layout, Wc, Hc, s, pods); feeds.set(key, f); }
  return f;
}

/**
 * A live vault screen of w × h metres facing +z: 'board' (the atrium's big board), 'wall' (an occupancy map), 'status'
 * (the vault's status terminal). They all read `sleepers`.
 */
export function sleeperScreen(feeds: Map<string, unknown>, s: Sleepers, layout: Layout, w: number, h: number, brightness?: number): Screen {
  const f = feedFor(feeds, s, layout, w, h), G = f.grid;
  const uniforms = {
    ...panelUniforms(f.tex, f.W, f.H),
    uPods: { value: f.pods.tex },
    uGrid: { value: new THREE.Vector4(G.x / f.W, 1 - (G.y + G.h) / f.H, (G.x + G.w) / f.W, 1 - G.y / f.H) },
    uMap: { value: new THREE.Vector2(MAP_W, MAP_H) },
    uGap: { value: new THREE.Vector2(MAP.gapX, MAP.gapY) },
    uYou: { value: new THREE.Vector2(...mapCell(YOUR_POD)) },
    uYouWarm: { value: 1 }, uSync: { value: VAULT.bays as number }, uPower: { value: 1 },
    uCold: { value: new THREE.Color(COL.cold).multiplyScalar(1.15) }, uWarm: { value: new THREE.Color(COL.warm) }, uLost: { value: new THREE.Color(COL.red) },
  };
  uniforms.uBright.value = brightness ?? (layout === 'board' ? 1.15 : 1.05);
  const mat = new THREE.ShaderMaterial({ uniforms, vertexShader: PANEL_VERT, fragmentShader: FRAG, fog: true, toneMapped: false });
  const root = new THREE.Group();
  root.add(new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat));
  root.add(coverGlass(w, h, layout === 'status' ? 0.16 : 0.1));
  root.userData.sleepers = f;
  const centre = new THREE.Vector3(), normal = new THREE.Vector3(), toEye = new THREE.Vector3(), sphere = new THREE.Sphere(centre, Math.hypot(w, h) / 2);
  let placed = false;
  return {
    root, tint: [],
    update(dt, alarm, world) {
      if (!world) return;
      if (!placed) { root.updateWorldMatrix(true, false); root.getWorldPosition(centre); normal.set(0, 0, 1).transformDirection(root.matrixWorld); f.spots.push(centre.clone()); placed = true; }
      f.pods.update();
      f.tick(world, dt, alarm);
      toEye.copy(world.eye).sub(centre);
      if (toEye.length() < T.sleeperBoard.cull && toEye.dot(normal) > 0 && world.frustum.intersectsSphere(sphere)) f.request();
      const u = uniforms;
      u.uTime.value = world.now; u.uGlitch.value = f.glitch; u.uAlarm.value = f.alarm; u.uAlarmCol.value.set(COL.red);
      u.uPower.value = f.power.level; u.uSync.value = f.sync;
      // your pod's ping follows its warmth (it fades as you go back to sleep)
      u.uYouWarm.value = s.state[YOUR_POD] === Pod.Lost ? 0 : f.pods.data[YOU_TEXEL + 2]! / 255;
    },
  };
}

/** A passage display: read the important number from across the lane. Both faces share one live feed. */
export function residentCountScreen(feeds: Map<string, unknown>, sleepers: Sleepers, w: number, h: number): Screen {
  const key = 'sleepers|resident-count';
  let feed = feeds.get(key) as { version: number; texture: THREE.CanvasTexture; ctx: CanvasRenderingContext2D } | undefined;
  if (!feed) {
    const canvas = Object.assign(document.createElement('canvas'), { width: 640, height: 406 });
    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    feed = { version: -1, texture, ctx: canvas.getContext('2d')! };
    feeds.set(key, feed);
  }
  const shared = feed;
  const mat = new THREE.MeshBasicMaterial({ map: shared.texture, toneMapped: false });
  const root = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat);
  return {
    root, tint: [],
    update(_dt, _alarm, world) {
      mat.color.setScalar(world?.mains ?? 1);
      if (sleepers.version === shared.version) return;
      shared.version = sleepers.version;
      const { ctx } = shared;
      ctx.fillStyle = '#101d24';
      ctx.fillRect(0, 0, 640, 406);
      ctx.fillStyle = COL.cold;
      ctx.font = `bold 39px ${MONO}`;
      ctx.fillText('RESIDENTS', 52, 88);
      ctx.fillStyle = COL.bright;
      ctx.font = `bold 153px ${MONO}`;
      ctx.fillText(formatCount(sleepers.residents), 45, 244);
      ctx.fillStyle = '#34515e';
      ctx.fillRect(52, 278, 536, 3);
      ctx.font = `bold 32px ${MONO}`;
      ctx.fillStyle = COL.warm;
      ctx.fillText(`AWAKE ${formatCount(sleepers.awake)}`, 52, 346);
      ctx.fillStyle = COL.red;
      ctx.textAlign = 'right';
      ctx.fillText(`LOST ${formatCount(PODS - sleepers.residents)}`, 588, 346);
      ctx.textAlign = 'left';
      shared.texture.needsUpdate = true;
    },
  };
}
