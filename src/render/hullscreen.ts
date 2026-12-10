// The live HULL ΔT screen: the station's own instrument for the heat it is making (station heat, src/game/heat.ts).
// In Level 1 it is the only place the hidden heat is seen; it plots it like a real hull thermocouple panel would.
//
// What it shows: the deck it reads ("HULL ΔT · DECK 6"), a status chip (NOMINAL → ELEVATED → HIGH → CRITICAL →
// OVER RANGE), the reading in kelvin with its trend, two minutes of history scrolling right to left, labelled events
// (DET for a detonation, CRYO for a Cryo-Break, IMPACT for a strike), the band scale and the signature limit, the
// station's standing directive, and, once the hull is warm, what is making the heat (SMALL-ARMS FIRE, DETONATION…):
// the station teaching Level 2's lesson in its own words. Screens add depth, never a reveal (STORY.md Part 5).
//
// How it stays cheap and still feels alive:
//   - one canvas per deck and shape, shared by every screen on that deck (the Foundry's five Deck 6 screens draw once);
//   - redrawn at T.hullScreen.fps, only while a screen using it is in view (distance, facing, frustum);
//   - the static chrome is drawn once and stamped; only the data is drawn each refresh;
//   - between history samples the plot shifts by the sample phase and ends in a live head at the current reading, so
//     it scrolls smoothly at any refresh rate; the time grid is anchored to station time and scrolls with the data;
//   - per-sample sensor noise is keyed to the sample's absolute index, so it stays put as it scrolls;
//   - the scale auto-ranges in steps (0.25 K … 4 K) like a real instrument: up at once, down only after a while, the
//     axis easing between ranges, so a cold hull still shows a live trace and a fireball still fits;
//   - the panel's character is a shader, free on the CPU and animated every frame: scanlines, a rolling refresh band,
//     grain, edge falloff, an alarm wash when critical, and interference tearing when a big event lands (a strike,
//     the fireball). Fog and colour management as three's own materials do. A faint glass sheet catches reflections.
import * as THREE from 'three';
import { T } from '../tuning';
import type { StationHeat, HeatBand, HeatSource } from '../game/heat';
import type { Screen, ScreenWorld } from './screens';

const FONT = '"DIN Condensed", "DIN Alternate", "Arial Narrow", "Helvetica Neue", sans-serif';
const MONO = '"SF Mono", "Menlo", "Consolas", monospace';

// ------------------------------------------------------------------ pure parts (tests/hullscreen.test.ts)

/** each band's colour, status word and the directive on the screen (no AI's name on station hardware) */
export const BAND_LOOK: Record<HeatBand, { accent: string; status: string; directive: string }> = {
  cold: { accent: '#5fd0f0', status: 'NOMINAL', directive: 'HOLD THERMAL OUTPUT AT ZERO' },
  warm: { accent: '#ffc65a', status: 'ELEVATED', directive: 'THERMAL OUTPUT DETECTED · REDUCE' },
  hot: { accent: '#ff8a3a', status: 'HIGH', directive: 'CEASE ALL THERMAL ACTIVITY' },
  critical: { accent: '#ff3b3b', status: 'CRITICAL', directive: 'SIGNATURE CRITICAL · CEASE NOW' },
  over: { accent: '#ff4a4a', status: 'OVER RANGE', directive: 'SENSOR OVER RANGE' },
};

/** what the station calls a heat source: the long name for the SOURCE line, the short tag for a plot marker */
export function sourceLabel(s: HeatSource): { long: string; tag: string } {
  switch (s) {
    case 'pulse': case 'scatter': return { long: 'SMALL-ARMS FIRE', tag: 'ARMS' };
    case 'lance': return { long: 'RAIL DISCHARGE', tag: 'RAIL' };
    case 'nova': case 'blast': case 'cookOff': return { long: 'DETONATION', tag: 'DET' };
    case 'vent': return { long: 'WEAPON VENT', tag: 'VENT' };
    case 'wreck': return { long: 'COMBUSTION', tag: 'BURN' };
    case 'strike': return { long: 'HULL IMPACT', tag: 'IMPACT' };
    case 'furnace': return { long: 'ARC FURNACE', tag: 'FURN' };
    case 'power': return { long: 'POWER PLANT', tag: 'PWR' };
    case 'fireball': return { long: 'PROPELLANT FIRE', tag: 'FIRE' };
    case 'cryo': return { long: 'CRYOGENIC', tag: 'CRYO' };
    case 'freeze': return { long: 'CRYOGENIC', tag: 'FRZ' };
    case 'coolant': return { long: 'COOLANT RELEASE', tag: 'COOL' };
    default: return { long: String(s).toUpperCase(), tag: String(s).slice(0, 5).toUpperCase() };
  }
}

/** sensor noise for one history sample, -1..1, fixed for that sample's absolute index (it doesn't shimmer as it scrolls) */
export function sensorNoise(i: number) { const s = Math.sin(i * 12.9898 + 78.233) * 43758.5453; return (s - Math.floor(s)) * 2 - 1; }

/** a reading as the screen prints it: "+0.02 K" */
export const formatK = (k: number) => `${k < 0 ? '−' : '+'}${Math.abs(k).toFixed(2)} K`;

/** station time on the screens, carried on from the cold open's caption (03:12 STATION TIME) */
export function stationClock(t: number) {
  const s = Math.floor(3 * 3600 + 12 * 60 + t), p = (n: number) => String(n).padStart(2, '0');
  return `${p(Math.floor(s / 3600) % 24)}:${p(Math.floor(s / 60) % 60)}:${p(s % 60)}`;
}

/** the grid spacing an instrument would use for a full scale: round numbers, four or five lines */
export function gridStep(range: number) { return range <= 0.25 ? 0.05 : range <= 0.5 ? 0.1 : range <= 1 ? 0.25 : range <= 2 ? 0.5 : 1; }

/** the instrument's full scale: steps up at once to fit the trace, down one step at a time once there's room to spare */
export class AutoRange {
  k: number; shown: number; private low = 0;
  constructor(readonly steps: readonly number[] = T.hullScreen.ranges) { this.k = this.shown = steps[0]; }
  update(dt: number, peak: number) {
    const S = this.steps, need = peak * T.hullScreen.rangeHeadroom;
    const fit = S.find((s) => s >= need) ?? S[S.length - 1];
    if (fit > this.k) { this.k = fit; this.low = 0; }
    else if (fit < this.k) { if ((this.low += dt) >= T.hullScreen.rangeDownAfter) { this.k = S[S.indexOf(this.k) - 1]; this.low = 0; } }
    else this.low = 0;
    // the axis eases between ranges in log space (one step always takes the same time)
    this.shown = Math.exp(Math.log(this.shown) + (Math.log(this.k) - Math.log(this.shown)) * (1 - Math.exp(-dt * 6)));
    if (Math.abs(this.shown - this.k) < this.k * 1e-3) this.shown = this.k;
  }
}

// ------------------------------------------------------------------ the shared feed: one canvas per deck and shape

const COL = { bgTop: '#07101a', bgBot: '#02060a', grid: 'rgba(120,160,190,0.16)', gridHi: 'rgba(140,180,210,0.3)', text: '#7f99ad', bright: '#d8e8f2' };
const kelvin = (level: number) => T.heat.ambientK + level * T.heat.kelvinFull;

export class HullFeed {
  readonly W: number; readonly H: number;
  readonly canvas: HTMLCanvasElement;
  readonly tex: THREE.CanvasTexture;
  private x: CanvasRenderingContext2D;
  private chrome: HTMLCanvasElement;
  private L: { pad: number; plot: { x: number; y: number; w: number; h: number }; s: number };
  readonly range = new AutoRange();
  /** current accent colour (crossfades between bands) */
  readonly accent = new THREE.Color(BAND_LOOK.cold.accent);
  glitch = 0; alarm = 0;
  private frame = -1; private want = false; private drawn = false; private lastDraw = -1e9; private lastEvent = 0; private rangeT = 0;

  constructor(readonly deck: string, readonly wide: boolean) {
    this.W = wide ? 640 : 512; this.H = wide ? 400 : 480;
    const s = this.H / 400, pad = Math.round(this.W * 0.045);
    this.L = { pad, s, plot: { x: pad + Math.round(46 * s), y: Math.round(this.H * (wide ? 0.355 : 0.33)), w: this.W - pad * 2 - Math.round(46 * s) - Math.round(14 * s), h: Math.round(this.H * (wide ? 0.39 : 0.43)) } };
    this.canvas = Object.assign(document.createElement('canvas'), { width: this.W, height: this.H });
    this.x = this.canvas.getContext('2d')!;
    this.tex = new THREE.CanvasTexture(this.canvas); this.tex.colorSpace = THREE.SRGBColorSpace; this.tex.anisotropy = 4;
    this.chrome = this.drawChrome();
  }

  /** a screen on this feed is in view this frame: redraw on the next tick */
  request() { this.want = true; }

  /** once a frame (however many screens share it): theme, alarm, interference, and the throttled redraw */
  tick(w: ScreenWorld, dt: number) {
    if (w.frame === this.frame) return;
    this.frame = w.frame;
    const h = w.heat, HS = T.hullScreen;
    this.accent.lerp(new THREE.Color(BAND_LOOK[h.band].accent), 1 - Math.exp(-dt * HS.fade));
    // interference: a big event tears the picture (the strike, the fireball), a Nova shell just flickers it
    for (const m of h.markers(1)) {
      const at = h.t - m.age;
      if (at <= this.lastEvent) continue;
      this.lastEvent = at;
      if (Math.abs(m.amount) >= HS.glitchAt) this.glitch = Math.max(this.glitch, Math.min(1, Math.abs(m.amount) * HS.glitchGain));
    }
    this.glitch *= Math.exp(-dt * HS.glitchDecay); if (this.glitch < 0.004) this.glitch = 0;
    const pulse = (f: number) => 0.5 + 0.5 * Math.sin(w.now * f);
    const want = h.band === 'over' ? 0.55 + 0.45 * pulse(9) : h.band === 'critical' ? 0.22 + 0.18 * pulse(3.2) : 0;
    this.alarm += (want - this.alarm) * (1 - Math.exp(-dt * 8));
    this.rangeT += dt;
    if ((this.want || !this.drawn) && (w.now - this.lastDraw >= 1 / HS.fps || !this.drawn)) { this.draw(h, w.now); this.lastDraw = w.now; this.drawn = true; }
    this.want = false;
  }

  /** the parts that never change: background, frame, title rule, plot box */
  private drawChrome() {
    const { W, H } = this, { pad, plot: P, s } = this.L;
    const c = Object.assign(document.createElement('canvas'), { width: W, height: H }), x = c.getContext('2d')!;
    const g = x.createLinearGradient(0, 0, 0, H); g.addColorStop(0, COL.bgTop); g.addColorStop(1, COL.bgBot);
    x.fillStyle = g; x.fillRect(0, 0, W, H);
    // a faint pixel lattice, like a panel seen up close
    x.fillStyle = 'rgba(140,180,210,0.025)'; for (let yy = 0; yy < H; yy += 3) x.fillRect(0, yy, W, 1);
    x.strokeStyle = 'rgba(140,180,210,0.22)'; x.lineWidth = 2; x.strokeRect(pad * 0.45, pad * 0.45, W - pad * 0.9, H - pad * 0.9);
    // header rule
    x.fillStyle = 'rgba(140,180,210,0.18)'; x.fillRect(pad, Math.round(56 * s), W - pad * 2, 1);
    x.textBaseline = 'alphabetic'; x.font = `bold ${Math.round(29 * s)}px ${FONT}`; x.fillStyle = COL.bright;
    x.fillText('HULL ΔT', pad, Math.round(44 * s));
    const tw = x.measureText('HULL ΔT ').width;
    x.fillStyle = COL.text; x.fillText(`· ${this.deck}`, pad + tw, Math.round(44 * s));
    // plot box
    x.fillStyle = 'rgba(0,0,0,0.28)'; x.fillRect(P.x, P.y, P.w, P.h);
    x.strokeStyle = 'rgba(140,180,210,0.28)'; x.lineWidth = 1; x.strokeRect(P.x + 0.5, P.y + 0.5, P.w - 1, P.h - 1);
    x.font = `${Math.round(11 * s)}px ${MONO}`; x.fillStyle = COL.text; x.fillText('K', pad, P.y - Math.round(6 * s));
    return c;
  }

  private draw(h: StationHeat, now: number) {
    const { x, W } = this, { pad, plot: P, s } = this.L, HS = T.hullScreen, se = T.heat.sampleEvery;
    const acc = '#' + this.accent.getHexString(), look = BAND_LOOK[h.band];
    x.drawImage(this.chrome, 0, 0);
    x.textBaseline = 'alphabetic';

    // ---- the data first (the range has to fit it before anything is drawn against it)
    // before the level began the hull sat cold for years: the plot is full from the first frame, the history padded
    // with the ambient reading (and its noise) on the left
    const n = Math.round(HS.span / se), got = h.history(HS.span), len = n + 1, base = h.samples - 1, phase = h.samplePhase;
    const hist = new Float32Array(len); hist.set(got, len - got.length);
    const kAt = (i: number) => kelvin(hist[i]) + sensorNoise(base - (len - 1 - i)) * HS.noiseK;
    const now0 = kelvin(h.sensed) + sensorNoise(base + 1) * HS.noiseK * Math.min(1, phase * 2);
    let peak = now0; for (let i = 0; i < len; i++) peak = Math.max(peak, kAt(i));
    this.range.update(this.rangeT, peak); this.rangeT = 0;
    const top = this.range.shown, dx = P.w / n, right = P.x + P.w;
    const yOf = (k: number) => P.y + P.h - Math.max(0, Math.min(1, k / top)) * P.h;

    // ---- header: status chip, station clock
    const chipH = Math.round(24 * s), blink = h.band === 'over' && Math.floor(now * 3) % 2 === 0;
    x.font = `bold ${Math.round(17 * s)}px ${FONT}`;
    const cw = x.measureText(look.status).width + Math.round(20 * s), cx = W - pad - cw, cy = Math.round(24 * s);
    x.fillStyle = blink ? 'rgba(0,0,0,0)' : acc; x.fillRect(cx, cy, cw, chipH);
    x.strokeStyle = acc; x.lineWidth = 1.5; x.strokeRect(cx + 0.5, cy + 0.5, cw - 1, chipH - 1);
    x.fillStyle = blink ? acc : '#031018'; x.fillText(look.status, cx + Math.round(10 * s), cy + chipH - Math.round(6 * s));

    // ---- the reading and its trend
    const k = now0, tr = h.trendK();
    x.font = `bold ${Math.round(52 * s)}px ${FONT}`; x.fillStyle = acc;
    x.shadowColor = acc; x.shadowBlur = 14 * s;
    x.fillText(formatK(k), pad, P.y - Math.round(32 * s));
    x.shadowBlur = 0;
    const rw = x.measureText(formatK(k)).width;
    x.font = `${Math.round(17 * s)}px ${MONO}`;
    const steady = Math.abs(tr) < 0.02;
    x.fillStyle = steady ? COL.text : tr > 0 ? acc : '#7fd8ff';
    x.fillText(steady ? '■ STEADY' : `${tr > 0 ? '▲' : '▼'} ${tr > 0 ? '+' : '−'}${Math.abs(tr).toFixed(2)} K/min`, pad + rw + Math.round(16 * s), P.y - Math.round(36 * s));

    // ---- grid: value lines at quarters of the range, time lines every 30 s of station time (they scroll with the data)
    x.font = `${Math.round(11 * s)}px ${MONO}`; x.lineWidth = 1;
    const step = gridStep(this.range.k);
    for (let v = step; v <= top + 1e-6; v += step) {
      const y = Math.round(yOf(v)) + 0.5, edge = Math.abs(v - top) < 1e-6;
      x.strokeStyle = edge ? COL.gridHi : COL.grid; x.beginPath(); x.moveTo(P.x, y); x.lineTo(right, y); x.stroke();
      x.fillStyle = COL.text; x.fillText(v.toFixed(step < 1 ? 2 : 1), pad, y + Math.round(4 * s));
    }
    const tNow = h.t;
    for (let t = Math.floor((tNow - HS.span) / 30) * 30 + 30; t <= tNow; t += 30) {
      const gx = Math.round(right - ((tNow - t) / se) * dx) + 0.5; // the same clock as the samples: lines ride with the data
      if (gx < P.x + 2) continue;
      const labelled = gx > P.x + Math.round(30 * s) && gx < right - Math.round(34 * s);
      x.strokeStyle = COL.grid; x.beginPath(); x.moveTo(gx, P.y); x.lineTo(gx, P.y + P.h); x.stroke();
      if (labelled) { x.fillStyle = COL.text; x.fillText(stationClock(t), gx - Math.round(24 * s), P.y + P.h + Math.round(14 * s)); }
    }

    // ---- the band scale down the right edge, and the signature limit (a full meter) when it's on the scale
    const floors: [HeatBand, number][] = [['cold', 0], ['warm', T.heat.bands.warm], ['hot', T.heat.bands.hot], ['critical', T.heat.bands.critical], ['over', T.heat.bands.over]];
    const sx = right + Math.round(4 * s), sw = Math.round(6 * s);
    for (let i = 0; i < floors.length; i++) {
      const y0 = yOf(kelvin(floors[i][1])), y1 = i + 1 < floors.length ? yOf(kelvin(floors[i + 1][1])) : P.y;
      if (y0 <= P.y) break;
      x.fillStyle = BAND_LOOK[floors[i][0]].accent + (floors[i][0] === h.band ? 'ff' : '55'); x.fillRect(sx, y1, sw, y0 - y1);
    }
    const lim = kelvin(T.heat.bands.over);
    if (lim < top) {
      const ly = Math.round(yOf(lim)) + 0.5;
      x.strokeStyle = BAND_LOOK.over.accent + 'cc'; x.setLineDash([6 * s, 5 * s]); x.beginPath(); x.moveTo(P.x, ly); x.lineTo(right, ly); x.stroke(); x.setLineDash([]);
      x.fillStyle = BAND_LOOK.over.accent; x.fillText('SIGNATURE LIMIT', P.x + Math.round(6 * s), ly - Math.round(4 * s));
    }

    // ---- the trace: filled by the band colour, a bright line, a live head at the current reading
    x.save(); x.beginPath(); x.rect(P.x, P.y - 2, P.w, P.h + 2); x.clip();
    const px = (i: number) => right - (len - 1 - i + phase) * dx;
    if (len > 1) {
      x.beginPath(); x.moveTo(px(0), P.y + P.h);
      for (let i = 0; i < len; i++) x.lineTo(px(i), yOf(kAt(i)));
      x.lineTo(right, yOf(now0)); x.lineTo(right, P.y + P.h); x.closePath();
      const fg = x.createLinearGradient(0, P.y, 0, P.y + P.h); fg.addColorStop(0, acc + '66'); fg.addColorStop(1, acc + '06');
      x.fillStyle = fg; x.fill();
      x.beginPath();
      for (let i = 0; i < len; i++) (i ? x.lineTo : x.moveTo).call(x, px(i), yOf(kAt(i)));
      x.lineTo(right, yOf(now0));
      x.strokeStyle = acc; x.lineWidth = 2.2 * s; x.shadowColor = acc; x.shadowBlur = 8 * s; x.lineJoin = 'round'; x.stroke(); x.shadowBlur = 0;
    }
    const hy = yOf(now0);
    const halo = x.createRadialGradient(right, hy, 0, right, hy, 14 * s); halo.addColorStop(0, acc + 'cc'); halo.addColorStop(1, acc + '00');
    x.fillStyle = halo; x.beginPath(); x.arc(right, hy, 14 * s, 0, Math.PI * 2); x.fill();
    x.fillStyle = '#ffffff'; x.beginPath(); x.arc(right - 1, hy, 3.2 * s, 0, Math.PI * 2); x.fill();
    x.restore();
    if (now0 > top) { x.fillStyle = acc; x.font = `bold ${Math.round(13 * s)}px ${FONT}`; x.fillText('▲ OVR', right - Math.round(44 * s), P.y + Math.round(15 * s)); }

    // ---- what happened: big events tagged where they are on the trace
    x.font = `bold ${Math.round(11 * s)}px ${FONT}`;
    // every event keeps its tick; labels go newest first and an older one too close gives way (on a staggered row)
    const rows = [Infinity, Infinity];
    for (const m of h.markers(HS.span).reverse()) {
      const mx = right - (m.age / se) * dx;
      if (mx < P.x + 2) continue;
      const hot = m.amount > 0, col = hot ? acc : '#7fd8ff', tag = (hot ? '▲' : '▼') + sourceLabel(m.source).tag;
      x.strokeStyle = col + '88'; x.beginPath(); x.moveTo(Math.round(mx) + 0.5, P.y + 2); x.lineTo(Math.round(mx) + 0.5, P.y + P.h); x.stroke();
      const tw = x.measureText(tag).width, flip = mx + 3 + tw > right - 2, lx = flip ? mx - 3 - tw : mx + 3;
      const row = rows.findIndex((r) => r - (lx + tw) > 4);
      if (row < 0 || lx < P.x + 2) continue;
      rows[row] = lx;
      x.fillStyle = col; x.fillText(tag, lx, P.y + Math.round((13 + row * 13) * s));
    }

    // ---- footer: the directive, what is making the heat, the clock
    const fy = P.y + P.h + Math.round(42 * s);
    x.font = `${Math.round(12 * s)}px ${MONO}`; x.fillStyle = COL.text; x.fillText('DIRECTIVE', pad, fy);
    x.font = `bold ${Math.round(18 * s)}px ${FONT}`; x.fillStyle = h.band === 'cold' ? '#ffb347' : acc;
    x.fillText(look.directive, pad + Math.round(84 * s), fy + 1);
    // what is making the heat, added up the station's way (a Nova shell's launch and its blast are one DETONATION)
    let src: string | undefined;
    if (h.band !== 'cold') {
      const by = new Map<string, number>();
      for (const b of h.blame(30)) { const l = sourceLabel(b.source).long; by.set(l, (by.get(l) ?? 0) + b.heat); }
      let best = 0.02; for (const [l, v] of by) if (v > best) { best = v; src = l; }
    }
    const sy = fy + Math.round(24 * s);
    x.font = `${Math.round(12 * s)}px ${MONO}`; x.fillStyle = COL.text; x.fillText('SOURCE', pad, sy);
    x.fillStyle = src ? COL.bright : COL.text; x.font = `bold ${Math.round(16 * s)}px ${FONT}`;
    x.fillText(src ?? '—', pad + Math.round(84 * s), sy + 1);
    x.font = `${Math.round(12 * s)}px ${MONO}`; x.fillStyle = COL.text;
    const clock = `AEGIS-9 · ${stationClock(h.t)}`; x.fillText(clock, W - pad - x.measureText(clock).width, sy);
    this.tex.needsUpdate = true;
  }
}

// ------------------------------------------------------------------ the panel shader

const VERT = /* glsl */ `
  #include <common>
  #include <fog_pars_vertex>
  varying vec2 vUv;
  void main() {
    vUv = uv;
    vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
    gl_Position = projectionMatrix * mvPosition;
    #include <fog_vertex>
  }`;
const FRAG = /* glsl */ `
  #include <common>
  #include <fog_pars_fragment>
  uniform sampler2D map;
  uniform float uTime, uGlitch, uAlarm, uSeed, uBright;
  uniform vec3 uAlarmCol;
  uniform vec2 uRes;
  varying vec2 vUv;
  float h21(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  void main() {
    vec2 uv = vUv;
    // interference: bands of rows tear sideways, a few at a time, re-rolled 24 times a second
    float row = floor(uv.y * uRes.y / 2.0);
    float tearBand = step(1.0 - uGlitch * 0.55, h21(vec2(floor(uv.y * 14.0), floor(uTime * 24.0) + uSeed)));
    uv.x += (h21(vec2(row, floor(uTime * 30.0))) - 0.5) * 0.07 * uGlitch * tearBand;
    uv.y += (h21(vec2(floor(uTime * 18.0), uSeed)) - 0.5) * 0.02 * uGlitch * uGlitch;
    // sub-pixel colour fringing, stronger while it tears
    float ca = 0.0007 + 0.006 * uGlitch;
    vec3 c = vec3(texture2D(map, uv + vec2(ca, 0.0)).r, texture2D(map, uv).g, texture2D(map, uv - vec2(ca, 0.0)).b);
    // scanlines and a slow rolling refresh band
    c *= 0.86 + 0.14 * sin(uv.y * uRes.y * 3.14159);
    float roll = fract(uv.y + uTime * 0.11 + uSeed);
    c *= 1.0 + 0.07 * exp(-pow((roll - 0.5) * 9.0, 2.0));
    // grain
    c += (h21(uv * uRes + fract(uTime) * 91.7) - 0.5) * 0.028;
    // alarm: the panel's dark areas wash with the band colour, pulsing
    float lum = dot(c, vec3(0.299, 0.587, 0.114));
    c += uAlarmCol * uAlarm * (0.10 + 0.25 * (1.0 - lum));
    // edge falloff of a backlit panel, and a dropout flicker while it tears
    vec2 d = abs(vUv - 0.5) * 2.0;
    c *= 1.0 - pow(max(d.x, d.y), 7.0) * 0.45;
    c *= 1.0 - uGlitch * 0.55 * step(0.9, h21(vec2(floor(uTime * 20.0), uSeed + 3.0)));
    gl_FragColor = vec4(max(c, 0.0) * uBright, 1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
    #include <fog_fragment>
  }`;

/** a live HULL ΔT panel of w × h metres facing +z, drawing from the shared feed for its deck */
export function hullScreen(feeds: Map<string, unknown>, deck: string, w: number, h: number): Screen {
  const wide = w / h > 1.3, key = `hullDT|${deck}|${wide ? 'w' : 's'}`;
  let feed = feeds.get(key) as HullFeed | undefined;
  if (!feed) { feed = new HullFeed(deck, wide); feeds.set(key, feed); }
  const f = feed;
  const uniforms = {
    ...THREE.UniformsUtils.clone(THREE.UniformsLib.fog),
    map: { value: f.tex }, uTime: { value: 0 }, uGlitch: { value: 0 }, uAlarm: { value: 0 }, uSeed: { value: Math.random() * 100 },
    uBright: { value: 1.05 }, uAlarmCol: { value: new THREE.Color() }, uRes: { value: new THREE.Vector2(f.W, f.H) },
  };
  const mat = new THREE.ShaderMaterial({ uniforms, vertexShader: VERT, fragmentShader: FRAG, fog: true, toneMapped: false });
  const root = new THREE.Group();
  const panel = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat);
  root.add(panel);
  // cover glass: picks up the room's reflections at a glance, without washing the picture out
  const glass = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ color: 0x000000, roughness: 0.06, metalness: 0, transparent: true, opacity: 0.16, depthWrite: false }));
  glass.position.z = 0.002; root.add(glass);
  root.userData.hullDT = f;
  const centre = new THREE.Vector3(), normal = new THREE.Vector3(), toEye = new THREE.Vector3(), sphere = new THREE.Sphere(centre, Math.hypot(w, h) / 2);
  let placed = false;
  return {
    root, tint: [],
    update(dt, _alarm, world) {
      if (!world) return;
      if (!placed) { root.updateWorldMatrix(true, false); root.getWorldPosition(centre); normal.set(0, 0, 1).transformDirection(root.matrixWorld); placed = true; }
      f.tick(world, dt);
      toEye.copy(world.eye).sub(centre);
      const dist = toEye.length();
      if (dist < T.hullScreen.cull && toEye.dot(normal) > 0 && world.frustum.intersectsSphere(sphere)) f.request();
      uniforms.uTime.value = world.now; uniforms.uGlitch.value = f.glitch; uniforms.uAlarm.value = f.alarm; uniforms.uAlarmCol.value.copy(f.accent);
    },
  };
}
