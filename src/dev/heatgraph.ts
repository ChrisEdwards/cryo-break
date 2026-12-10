// Dev readout for the hidden station heat (heat.ts): what the HULL ΔT screens will plot, plus everything behind it.
// Toggle with __cryo.heat() in the console, or open the game with ?heat. Never shown to players.
//   - the last two minutes of the sensor reading, filled by band, with the band floors and the over-range zone;
//   - big events labelled where they happened (NOVA spikes, CRYO dips);
//   - the reading in kelvin, the trend, the band; plume vs soak (fast vs slow heat);
//   - blame: net heat per source over the last 30 s (what SPARK will scold you for).
import { T } from '../tuning';
import { BANDS, type StationHeat, type HeatBand } from '../game/heat';

const COL: Record<HeatBand, string> = { cold: '#5fb8f0', warm: '#ffc65a', hot: '#ff8a3a', critical: '#ff3b3b', over: '#ff4fd8' };
const W = 420, H = 222, PAD = 10, PLOT = { x: 34, y: 40, w: W - 34 - PAD, h: 100 }, SPAN = 120, TOP = T.heat.max;

export class HeatGraph {
  private el: HTMLCanvasElement;
  private x: CanvasRenderingContext2D;
  private raf = 0; private last = 0;
  constructor(private heat: () => StationHeat | null) {
    const c = document.createElement('canvas'), dpr = Math.min(2, devicePixelRatio);
    c.width = W * dpr; c.height = H * dpr;
    Object.assign(c.style, { position: 'fixed', left: '16px', top: '16px', width: W + 'px', height: H + 'px', zIndex: '50', pointerEvents: 'none', borderRadius: '6px' });
    c.id = 'heatgraph';
    this.el = c; this.x = c.getContext('2d')!; this.x.scale(dpr, dpr);
  }
  get on() { return !!this.el.parentNode; }
  toggle(on = !this.on) {
    if (on && !this.on) { document.body.appendChild(this.el); const tick = (t: number) => { this.raf = requestAnimationFrame(tick); if (t - this.last > 50) { this.last = t; this.draw(); } }; this.raf = requestAnimationFrame(tick); }
    if (!on && this.on) { cancelAnimationFrame(this.raf); this.el.remove(); }
    return this.on;
  }

  private draw() {
    const h = this.heat(), x = this.x;
    x.clearRect(0, 0, W, H);
    x.fillStyle = 'rgba(4,8,12,.82)'; x.fillRect(0, 0, W, H);
    x.strokeStyle = 'rgba(170,215,240,.18)'; x.strokeRect(0.5, 0.5, W - 1, H - 1);
    if (!h) return;
    const P = PLOT, yOf = (v: number) => P.y + P.h - (Math.min(TOP, Math.max(0, v)) / TOP) * P.h;
    const floors: [HeatBand, number][] = [['warm', T.heat.bands.warm], ['hot', T.heat.bands.hot], ['critical', T.heat.bands.critical], ['over', T.heat.bands.over]];
    // header
    const k = h.reading(), tr = h.trendK(), band = h.band;
    x.font = '700 11px system-ui, sans-serif'; x.fillStyle = 'rgba(230,238,245,.55)'; x.fillText('STATION HEAT · DEV', PAD, 16);
    x.fillStyle = COL[band]; x.fillText(band.toUpperCase(), PAD + 128, 16);
    x.font = '700 15px ui-monospace, Menlo, monospace'; x.fillStyle = '#e6eef5';
    x.fillText(`HULL ΔT ${k >= 0 ? '+' : ''}${k.toFixed(2)} K`, PAD, 33);
    x.font = '12px ui-monospace, Menlo, monospace'; x.fillStyle = tr > 0.02 ? '#ff9a5a' : tr < -0.02 ? '#7fd0ff' : 'rgba(230,238,245,.5)';
    x.fillText(`${tr > 0.02 ? '▲' : tr < -0.02 ? '▼' : '■'} ${tr >= 0 ? '+' : ''}${tr.toFixed(2)} K/min`, PAD + 160, 33);
    x.fillStyle = 'rgba(230,238,245,.45)'; x.fillText(`peak ${h.stats.peak.toFixed(2)}`, W - PAD - 74, 33);
    // band backdrop and floors
    let below = 0;
    for (const [b, f] of [...floors, ['over', TOP] as [HeatBand, number]]) {
      const name = BANDS[BANDS.indexOf(b) - 1] ?? 'cold';
      x.fillStyle = COL[name] + '10'; x.fillRect(P.x, yOf(f), P.w, yOf(below) - yOf(f)); below = f;
      if (f < TOP) { x.strokeStyle = COL[b] + '55'; x.setLineDash([3, 4]); x.beginPath(); x.moveTo(P.x, yOf(f) + 0.5); x.lineTo(P.x + P.w, yOf(f) + 0.5); x.stroke(); x.setLineDash([]); }
    }
    // over-range hatch
    x.save(); x.beginPath(); x.rect(P.x, P.y, P.w, yOf(T.heat.bands.over) - P.y); x.clip(); x.strokeStyle = 'rgba(255,79,216,.12)';
    for (let i = -P.h; i < P.w; i += 8) { x.beginPath(); x.moveTo(P.x + i, P.y + P.h); x.lineTo(P.x + i + P.h, P.y); x.stroke(); }
    x.restore();
    x.font = '9px system-ui, sans-serif'; x.fillStyle = 'rgba(230,238,245,.4)';
    for (const v of [0, 0.5, 1, 1.5]) x.fillText(v.toFixed(1), 8, yOf(v) + 3);
    // the reading: area filled by band colour, then the line
    const hist = h.history(SPAN), n = hist.length, dx = P.w / (SPAN / T.heat.sampleEvery);
    if (n > 1) {
      const x0 = P.x + P.w - (n - 1) * dx;
      const g = x.createLinearGradient(0, yOf(TOP), 0, yOf(0));
      g.addColorStop(0, COL.over + 'aa'); g.addColorStop(1 - T.heat.bands.over / TOP, COL.critical + '99');
      g.addColorStop(1 - T.heat.bands.hot / TOP, COL.hot + '77'); g.addColorStop(1 - T.heat.bands.warm / TOP, COL.warm + '55'); g.addColorStop(1, COL.cold + '33');
      x.beginPath(); x.moveTo(x0, yOf(0));
      for (let i = 0; i < n; i++) x.lineTo(x0 + i * dx, yOf(hist[i]));
      x.lineTo(x0 + (n - 1) * dx, yOf(0)); x.closePath(); x.fillStyle = g; x.fill();
      x.beginPath(); for (let i = 0; i < n; i++) (i ? x.lineTo : x.moveTo).call(x, x0 + i * dx, yOf(hist[i]));
      x.strokeStyle = '#f2fbff'; x.lineWidth = 1.4; x.stroke(); x.lineWidth = 1;
    }
    // labelled events
    x.font = '700 8px system-ui, sans-serif';
    let lastX = -99;
    for (const m of h.markers(SPAN)) {
      const mx = P.x + P.w - (m.age / T.heat.sampleEvery) * dx;
      if (mx < P.x || mx - lastX < 22) continue;
      lastX = mx;
      const i = Math.max(0, Math.min(n - 1, Math.round(n - 1 - m.age / T.heat.sampleEvery))), my = yOf(hist[i] ?? 0);
      const hot = m.amount > 0;
      x.fillStyle = hot ? '#ffb070' : '#8fe0ff'; x.fillText((hot ? '▲' : '▼') + m.source.toUpperCase(), mx - 10, hot ? my - 5 : my + 12);
    }
    // plume vs soak
    const by = P.y + P.h + 14, bw = P.w, tot = TOP;
    x.fillStyle = 'rgba(255,255,255,.06)'; x.fillRect(P.x, by, bw, 6);
    x.fillStyle = '#c86a3a'; x.fillRect(P.x, by, (h.soak / tot) * bw, 6);
    x.fillStyle = '#ffd38a'; x.fillRect(P.x + (h.soak / tot) * bw, by, (h.plume / tot) * bw, 6);
    x.font = '9px system-ui, sans-serif'; x.fillStyle = 'rgba(230,238,245,.5)';
    x.fillText('hull', 8, by + 6);
    x.fillStyle = '#c86a3a'; x.fillText(`soak ${h.soak.toFixed(2)}`, P.x, by + 19);
    x.fillStyle = '#ffd38a'; x.fillText(`plume ${h.plume.toFixed(2)}`, P.x + 62, by + 19);
    // blame, last 30 s
    const bl = h.blame(30).filter((b) => Math.abs(b.heat) > 0.001).slice(0, 5);
    let bx = P.x; const yy = by + 34;
    x.fillStyle = 'rgba(230,238,245,.5)';
    x.fillText('30 s:', 8, yy);
    for (const b of bl) {
      const s = `${b.source} ${b.heat > 0 ? '+' : ''}${b.heat.toFixed(2)}`;
      x.fillStyle = b.heat > 0 ? '#ffb070' : '#8fe0ff'; x.fillText(s, bx, yy); bx += x.measureText(s).width + 12;
    }
    if (!bl.length) { x.fillStyle = 'rgba(230,238,245,.35)'; x.fillText('quiet', bx, yy); }
  }
}
