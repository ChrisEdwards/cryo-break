import { audio } from '../audio';
import { BAND_LOOK, formatK, sourceLabel } from '../game/heat-telemetry';
import type { HeatBand, StationHeat } from '../game/heat';
import { minJerk } from '../game/guided';
import { T } from '../tuning';

const full = T.heat.bands.over;
const percent = (level: number) => (Math.min(level / full, 1) * 100).toFixed(2) + '%';
function write(el: HTMLElement, text: string) { if (el.textContent !== text) el.textContent = text; }

interface Box { left: number; top: number; width: number }
const mix = (a: Box, b: Box, k: number): Box => ({ left: a.left + (b.left - a.left) * k, top: a.top + (b.top - a.top) * k, width: a.width + (b.width - a.width) * k });

/** Where the meter's arrival is up to. Pure, so it can be tested without a page. `t` counts from the first frame. */
export function meterArrival(t: number, hold: number, landed: number, still: boolean) {
  const K = T.meterArrival;
  const flare = (age: number) => (age < 0 ? 0 : age < 0.07 ? age / 0.07 : Math.exp((0.07 - age) / 0.32));
  const big = t < hold;
  const pulse = still ? 0 : big ? Math.max(...K.pulses.map((at) => flare(t - at))) : landed < 0 ? 0 : Math.max(flare(landed), 0.8 * flare(landed - 0.75));
  const rest = big || landed < 0 ? K.glow : K.glow * Math.max(0, 1 - landed / K.settle);
  return {
    /** the reading running up, 0..1 */
    boot: still ? 1 : 1 - (1 - Math.min(1, t / K.boot)) ** 3,
    /** 0 at its big size .. 1 in its place */
    home: big ? 0 : still ? 1 : minJerk((t - hold) / K.glide),
    glow: Math.max(rest, pulse),
    opacity: still ? Math.min(1, t / 0.4, big ? Math.max(0, (hold - t) / 0.3) : (t - hold) / 0.4) : Math.min(1, 0.3 + t / 0.2),
    done: landed >= K.settle,
  };
}

/** How hot the station looks from outside, and nothing else: HALCYON's squads are announced by her voice and their doors,
 *  never here. The rail tracks instantaneous heat; the separate kelvin display is the lagged hull sensor. */
export class StationHeatHud {
  private root = document.getElementById('station-heat')!;
  private value = this.root.querySelector<HTMLElement>('.hull-k')!;
  private status = this.root.querySelector<HTMLElement>('.hull-status')!;
  private rail = this.root.querySelector<HTMLElement>('.hull-rail')!;
  private trend = this.root.querySelector<HTMLElement>('.hull-trend')!;
  private source = this.root.querySelector<HTMLElement>('.hull-source')!;
  private lastBand: HeatBand | null = null;
  private lastLevel = 0;
  private lastSamples = -1;
  private levelText = '';
  private bandPulse = 0;
  private cryoPulse = 0;
  private sourceTag = '';
  private card = this.root.querySelector<HTMLElement>('.hull-card')!;
  /** the first time you see it: big in the middle of the view, then home. `landed`: seconds in its place, or -1 */
  private arrival: { t: number; hold: number; landed: number; still: boolean; rest: Box | null; held: boolean; from: Box | null; glide: number } | null = null;

  /** `arrive`: SPARK has just installed it, so it can't be missed. Otherwise it is simply there. `held`: a guided moment
   *  has the view on it, so it can take its time. */
  show(heat: StationHeat, arrive: boolean, held = false) {
    this.root.hidden = false;
    this.lastLevel = heat.level;
    this.leave();
    if (arrive) {
      const K = T.meterArrival;
      this.arrival = { t: 0, hold: held ? K.hold : K.holdFree, landed: -1, still: matchMedia('(prefers-reduced-motion: reduce)').matches, rest: null, held: false, from: null, glide: 1 };
      this.root.classList.add('arrive');
      audio.play('heat_meter_boot');
    }
    this.update(heat, 0);
  }

  private leave() {
    this.arrival = null;
    this.root.classList.remove('arrive');
    for (const name of ['transform', 'opacity']) this.card.style.removeProperty(name);
    this.root.style.removeProperty('--glow');
  }

  /** Where the card is drawn this frame. Its place moves with the letterbox, so it is measured, and a move is another glide. */
  private arrive(dt: number) {
    const a = this.arrival!, K = T.meterArrival, held = document.getElementById('hud')!.classList.contains('cine');
    a.t += dt;
    const now = this.root.getBoundingClientRect(), measured: Box = { left: now.left, top: now.top, width: now.width };
    // as the bars slide out they take its place in them along: it waits where it is for its real one
    const rest = held && a.held && a.rest && measured.width < a.rest.width ? a.rest : measured;
    a.held = held;
    const usual = Math.max(rest.width, 340 * Math.min(1, innerWidth / 1280)), width = Math.min(usual * K.size, innerWidth * K.widest), height = width * now.height / now.width;
    const big: Box = { left: (innerWidth - width) / 2, top: Math.max(innerHeight * K.at - height / 2, 8), width };
    const view = meterArrival(a.t, a.hold, a.landed, a.still);
    let box = mix(a.from ?? big, rest, a.from ? minJerk(a.glide) : view.home);
    if (a.rest && a.t > a.hold && Math.hypot(a.rest.left - rest.left, a.rest.top - rest.top) > 24 && !a.still) {
      // the bars have gone, and its place with them
      box = a.from = mix(a.from ?? big, a.rest, a.from ? minJerk(a.glide) : view.home);
      a.glide = 0;
      a.landed = -1;
    }
    a.rest = rest;
    if (a.from) a.glide = Math.min(1, a.glide + dt / K.glide);
    if (a.t > a.hold && (a.from ? a.glide === 1 : view.home === 1)) {
      if (a.landed < 0) { a.landed = 0; audio.play('heat_meter_tick', { volume: 0.8 }); } else a.landed += dt;
      // still in the letterbox: it waits, lit, for its real place
      if (held) a.landed = Math.min(a.landed, K.settle * 0.45);
    }
    const scale = measured.width / 340;
    this.card.style.transform = `translate(${((box.left - measured.left) / scale).toFixed(2)}px, ${((box.top - measured.top) / scale).toFixed(2)}px) scale(${(box.width / measured.width).toFixed(4)})`;
    this.card.style.opacity = view.opacity.toFixed(3);
    this.root.style.setProperty('--glow', view.glow.toFixed(3));
    if (view.done) this.leave();
    return view.boot;
  }

  reset() {
    this.root.hidden = true;
    this.leave();
    this.lastBand = null;
    this.lastSamples = -1;
    this.bandPulse = this.cryoPulse = 0;
    this.root.style.removeProperty('--band-pulse');
    this.root.style.removeProperty('--cryo-pulse');
  }

  /** Briefly retain the old fill as a frost trail so the heat you just shed is visible. */
  cryo(level: number, shed: number) {
    if (this.root.hidden) return;
    this.root.style.setProperty('--cryo-from', percent(level + shed));
    this.cryoPulse = 1;
  }

  update(heat: StationHeat, dt: number) {
    if (this.root.hidden) return;
    const boot = this.arrival ? this.arrive(dt) : 1;
    const level = heat.level;
    if (heat.band !== this.lastBand) {
      if (this.lastBand !== null) this.bandPulse = 1;
      const look = BAND_LOOK[heat.band];
      this.root.style.setProperty('--thermal-color', look.accent);
      write(this.status, look.status);
      this.lastBand = heat.band;
    }
    if (level - this.lastLevel >= T.heat.markerMin) {
      audio.play('heat_meter_tick', { volume: Math.min(0.67, 0.45 + (level - this.lastLevel) * 0.5) });
    }
    this.lastLevel = level;
    const fill = percent(level * boot);
    if (fill !== this.levelText) {
      this.levelText = fill;
      this.root.style.setProperty('--hull-fill', fill);
      this.rail.setAttribute('aria-valuenow', String(Math.round(Math.min(level / full, 1) * 100)));
    }
    const kelvin = formatK(heat.reading() * boot);
    write(this.value, kelvin);
    if (heat.samples !== this.lastSamples) {
      this.lastSamples = heat.samples;
      const rate = heat.trendK();
      const arrow = rate > 0 ? '↑' : '↓';
      write(this.trend, Math.abs(rate) >= 0.05 ? `${arrow} ${Math.abs(rate).toFixed(1)} K/MIN` : 'STEADY');
      const sources = heat.blame();
      const source = sources.find((s) => s.heat > 0.001) ?? sources.at(-1);
      this.sourceTag = source ? sourceLabel(source.source).tag : '';
    }
    write(this.source, this.cryoPulse > 0 ? 'CRYO' : this.sourceTag);
    if (this.bandPulse > 0 || this.cryoPulse > 0) {
      this.bandPulse = Math.max(0, this.bandPulse - dt / 0.55);
      this.cryoPulse = Math.max(0, this.cryoPulse - dt / 0.85);
      this.root.style.setProperty('--band-pulse', this.bandPulse.toFixed(3));
      this.root.style.setProperty('--cryo-pulse', this.cryoPulse.toFixed(3));
    }
  }
}
