import { audio } from '../audio';
import { BAND_LOOK, formatK, sourceLabel } from '../game/heat-telemetry';
import { REINFORCEMENT_THRESHOLD, type HeatBand, type StationHeat } from '../game/heat';
import { T } from '../tuning';

const full = T.heat.bands.over;
const percent = (level: number) => (Math.min(level / full, 1) * 100).toFixed(2) + '%';
function write(el: HTMLElement, text: string) { if (el.textContent !== text) el.textContent = text; }

/** The rail tracks HALCYON's instantaneous input. The separate kelvin display is the lagged hull sensor. */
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

  constructor() {
    this.root.style.setProperty('--response-at', percent(REINFORCEMENT_THRESHOLD));
  }

  show(heat: StationHeat, scanIn: boolean) {
    this.root.hidden = false;
    this.root.classList.toggle('scan', scanIn);
    this.lastLevel = heat.level;
    this.update(heat, 0);
  }

  reset() {
    this.root.hidden = true;
    this.root.classList.remove('scan');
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
    const level = heat.level;
    if (heat.band !== this.lastBand) {
      if (this.lastBand !== null) this.bandPulse = 1;
      const look = BAND_LOOK[heat.band];
      this.root.style.setProperty('--thermal-color', look.accent);
      this.root.classList.toggle('response', heat.reinforcementBandReached);
      write(this.status, look.status);
      this.lastBand = heat.band;
    }
    if (level - this.lastLevel >= T.heat.markerMin) {
      audio.play('heat_meter_tick', { volume: Math.min(0.67, 0.45 + (level - this.lastLevel) * 0.5) });
    }
    this.lastLevel = level;
    const fill = percent(level);
    if (fill !== this.levelText) {
      this.levelText = fill;
      this.root.style.setProperty('--hull-fill', fill);
      this.rail.setAttribute('aria-valuenow', String(Math.round(Math.min(level / full, 1) * 100)));
    }
    const kelvin = formatK(heat.reading());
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
