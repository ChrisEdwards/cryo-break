import { T } from '../tuning';
// Settings: one schema drives the UI, persistence (localStorage) and live application.
// Add a setting = add one entry to SCHEMA; the screen, save/load and "reset defaults" come for free.

export type Tab = 'controls' | 'video' | 'audio' | 'gameplay';
interface Base { id: string; tab: Tab; label: string; hint?: string }
interface Range extends Base { kind: 'range'; min: number; max: number; step: number; def: number; fmt: (v: number, all: Values) => string }
interface Toggle extends Base { kind: 'toggle'; def: boolean }
interface Choice extends Base { kind: 'choice'; options: [string, string][]; def: string }
export type Setting = Range | Toggle | Choice;
export type Values = Record<string, number | boolean | string>;

const pct = (v: number) => `${Math.round(v * 100)}%`;
export const SENS_BASE = 0.0009; // radians per count at 1.0x

export const SCHEMA: Setting[] = [
  { id: 'sens', tab: 'controls', label: 'MOUSE SENSITIVITY', kind: 'range', min: 0.1, max: 3, step: 0.01, def: 1,
    fmt: (v, a) => `${v.toFixed(2)}×  ·  ${(360 / ((v * SENS_BASE * 180) / Math.PI) / Number(a.dpi) * 2.54).toFixed(0)} CM/360°`,
    hint: 'Lower = more precise. Most shooter players sit between 25 and 45 cm per full turn.' },
  { id: 'dpi', tab: 'controls', label: 'MOUSE DPI (FOR THE CM/360 READOUT)', kind: 'choice', options: [['400', '400'], ['800', '800'], ['1600', '1600'], ['3200', '3200']], def: '800' },
  { id: 'raw', tab: 'controls', label: 'RAW MOUSE INPUT', kind: 'toggle', def: true, hint: 'Bypasses operating-system pointer acceleration so the same hand movement always turns the same amount.' },
  { id: 'stick', tab: 'controls', label: 'CONTROLLER LOOK SPEED', kind: 'range', min: 0.25, max: 2, step: 0.05, def: 1, fmt: pct, hint: 'Hold L2 for finer aim.' },
  { id: 'dead', tab: 'controls', label: 'STICK DEAD ZONE', kind: 'range', min: 0.05, max: 0.35, step: 0.01, def: T.pad.dead, fmt: pct, hint: 'Raise until both sticks stay still at rest.' },
  { id: 'rumble', tab: 'controls', label: 'CONTROLLER VIBRATION', kind: 'range', min: 0, max: 1.5, step: 0.05, def: 1, fmt: pct, hint: 'Where the browser and the controller support it. 0% is off.' },
  { id: 'invertY', tab: 'controls', label: 'INVERT LOOK Y', kind: 'toggle', def: false },
  { id: 'doorAssist', tab: 'controls', label: 'DOORWAY ASSIST', kind: 'toggle', def: true, hint: 'Gently funnels you through doors you run at slightly off-centre.' },

  { id: 'fov', tab: 'video', label: 'FIELD OF VIEW', kind: 'range', min: 70, max: 120, step: 1, def: 100, fmt: (v) => `${v}° HORIZONTAL` },
  { id: 'gamma', tab: 'video', label: 'BRIGHTNESS', kind: 'range', min: 0.6, max: 1.8, step: 0.02, def: 1, fmt: (v) => v.toFixed(2),
    hint: 'Raise until the left symbol below is barely visible and the right one is clear.' },
  { id: 'scale', tab: 'video', label: 'RENDER RESOLUTION', kind: 'range', min: 0.5, max: 1, step: 0.05, def: 1, fmt: pct, hint: 'Lower it if the game stutters.' },
  { id: 'ao', tab: 'video', label: 'AMBIENT OCCLUSION', kind: 'toggle', def: true, hint: 'Contact shadows in corners and under objects. Costly on laptops.' },
  { id: 'bloom', tab: 'video', label: 'LIGHT BLOOM', kind: 'range', min: 0, max: 1.5, step: 0.05, def: 1, fmt: pct },
  { id: 'grain', tab: 'video', label: 'FILM GRAIN', kind: 'toggle', def: true },
  { id: 'aberration', tab: 'video', label: 'DAMAGE LENS DISTORTION', kind: 'toggle', def: true },
  { id: 'fps', tab: 'video', label: 'SHOW FPS', kind: 'toggle', def: false },
  { id: 'hud', tab: 'video', label: 'HUD SIZE', kind: 'range', min: 0.7, max: 1.4, step: 0.05, def: 1, fmt: pct },

  { id: 'master', tab: 'audio', label: 'MASTER VOLUME', kind: 'range', min: 0, max: 1, step: 0.01, def: 1, fmt: pct },
  { id: 'music', tab: 'audio', label: 'MUSIC', kind: 'range', min: 0, max: 1, step: 0.01, def: 0.8, fmt: pct },
  { id: 'sfx', tab: 'audio', label: 'EFFECTS', kind: 'range', min: 0, max: 1, step: 0.01, def: 1, fmt: pct },

  { id: 'output', tab: 'audio', label: 'LISTENING ON', kind: 'choice', options: [['headphones', 'HEADPHONES'], ['speakers', 'SPEAKERS']], def: 'headphones',
    hint: 'Headphones place every sound around you: behind, above and below too.' },

  { id: 'shake', tab: 'gameplay', label: 'CAMERA SHAKE', kind: 'range', min: 0, max: 1.5, step: 0.05, def: 1, fmt: pct },
  { id: 'bob', tab: 'gameplay', label: 'HEAD BOB', kind: 'range', min: 0, max: 1.5, step: 0.05, def: 1, fmt: pct },
  { id: 'voice', tab: 'audio', label: 'SPOKEN DIALOGUE', kind: 'toggle', def: true, hint: "Characters speak their lines aloud using your system's voices." },
  { id: 'pace', tab: 'gameplay', label: 'DIALOGUE PACE', kind: 'choice', options: [['1.5', 'RELAXED'], ['1', 'NORMAL'], ['0.75', 'FAST']], def: '1', hint: 'How long unvoiced subtitles stay on screen. Hold TAB any time to reread the comms log.' },
  { id: 'subs', tab: 'gameplay', label: 'SUBTITLE SIZE', kind: 'choice', options: [['s', 'SMALL'], ['m', 'MEDIUM'], ['l', 'LARGE'], ['xl', 'HUGE']], def: 'm' },
  { id: 'xhair', tab: 'gameplay', label: 'CROSSHAIR', kind: 'choice', options: [['cross', 'CROSS'], ['dot', 'DOT'], ['both', 'CROSS + DOT']], def: 'cross' },
  { id: 'xcolor', tab: 'gameplay', label: 'CROSSHAIR COLOUR', kind: 'choice', options: [['#e6f5ff', 'WHITE'], ['#5fe3f0', 'CYAN'], ['#7dff6a', 'GREEN'], ['#ffe14a', 'YELLOW'], ['#ff5ad2', 'MAGENTA']], def: '#e6f5ff' },
];

const KEY = 'cb.settings.v1';

export function defaults(): Values { return Object.fromEntries(SCHEMA.map((s) => [s.id, s.def])); }

export function load(): Values {
  const v = defaults();
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) ?? '{}') as Values;
    for (const s of SCHEMA) if (typeof saved[s.id] === typeof s.def) v[s.id] = saved[s.id];
    // (the old 'cb.sens' slider is deliberately not migrated: its base was ~3x too fast)
  } catch { /* corrupt storage: defaults */ }
  return v;
}
export function save(v: Values) { try { localStorage.setItem(KEY, JSON.stringify(v)); } catch { /* private mode */ } }

const TABS: [Tab, string][] = [['controls', 'CONTROLS'], ['video', 'VIDEO'], ['audio', 'AUDIO'], ['gameplay', 'GAMEPLAY']];

/** Renders the settings screen into `root`; calls apply(values) on every change. */
export class SettingsScreen {
  values = load();
  private tab: Tab = 'controls';
  constructor(private root: HTMLElement, private apply: (v: Values) => void, private onBack: () => void) {
    this.render();
    apply(this.values);
  }
  private set(id: string, val: number | boolean | string) {
    this.values[id] = val; save(this.values); this.apply(this.values);
    this.calib();
    // readouts that depend on other values (cm/360 depends on DPI)
    this.root.querySelectorAll<HTMLElement>('[data-out]').forEach((o) => {
      const s = SCHEMA.find((x) => x.id === o.dataset.out) as Range; o.textContent = s.fmt(this.values[s.id] as number, this.values);
    });
  }
  /** The next tab, or the one before, round the ends. */
  turn(by: number) {
    const at = TABS.findIndex(([id]) => id === this.tab);
    this.tab = TABS[(at + by + TABS.length) % TABS.length]![0]; this.render();
  }
  render() {
    const r = this.root;
    r.innerHTML = '';
    const panel = el('div', 'set-panel');
    panel.append(el('div', 'set-title', 'SETTINGS'));
    const tabs = el('div', 'set-tabs');
    tabs.append(el('kbd', 'pad-only', 'L1'));
    for (const [id, name] of TABS) {
      const b = el('button', 'set-tab' + (id === this.tab ? ' on' : ''), name) as HTMLButtonElement;
      b.onclick = () => { this.tab = id; this.render(); };
      tabs.append(b);
    }
    tabs.append(el('kbd', 'pad-only', 'R1'));
    panel.append(tabs);
    const list = el('div', 'set-list');
    for (const s of SCHEMA.filter((x) => x.tab === this.tab)) list.append(this.row(s));
    if (this.tab === 'video') list.append(calibration());
    panel.append(list);
    const foot = el('div', 'set-foot');
    const reset = el('button', 'btn', 'RESET TAB') as HTMLButtonElement; reset.dataset.nav = 'reset';
    reset.onclick = () => { for (const s of SCHEMA) if (s.tab === this.tab) this.values[s.id] = s.def; save(this.values); this.apply(this.values); this.render(); };
    const back = el('button', 'btn primary', 'BACK') as HTMLButtonElement; back.dataset.nav = 'back';
    back.onclick = () => this.onBack();
    foot.append(reset, back);
    panel.append(foot);
    r.append(panel);
    this.calib();
  }
  /** show the swatches through the same gamma curve the renderer applies */
  private calib() {
    const g = this.values.gamma as number;
    this.root.querySelectorAll<HTMLElement>('.cal i').forEach((i) => { const lv = Math.round(255 * Math.pow(Number(i.dataset.lv) / 255, 1 / g)); i.style.background = `rgb(${lv},${lv},${lv})`; });
  }
  private row(s: Setting) {
    const row = el('div', 'set-row'); row.dataset.nav = s.id;
    const lab = el('div', 'set-label', s.label);
    if (s.hint) lab.append(el('div', 'set-hint', s.hint));
    row.append(lab);
    const ctl = el('div', 'set-ctl');
    if (s.kind === 'range') {
      const inp = document.createElement('input'); inp.type = 'range';
      inp.min = String(s.min); inp.max = String(s.max); inp.step = String(s.step); inp.value = String(this.values[s.id]);
      const out = el('span', 'set-val', s.fmt(this.values[s.id] as number, this.values)); out.dataset.out = s.id;
      inp.oninput = () => this.set(s.id, Number(inp.value));
      ctl.append(inp, out);
    } else if (s.kind === 'toggle') {
      const b = el('button', 'set-toggle' + (this.values[s.id] ? ' on' : ''), this.values[s.id] ? 'ON' : 'OFF') as HTMLButtonElement;
      b.onclick = () => { const v = !this.values[s.id]; this.set(s.id, v); b.classList.toggle('on', v); b.textContent = v ? 'ON' : 'OFF'; };
      ctl.append(b);
    } else {
      const seg = el('div', 'set-seg');
      for (const [val, name] of s.options) {
        const b = el('button', val === this.values[s.id] ? 'on' : '', name) as HTMLButtonElement;
        if (s.id === 'xcolor') b.style.color = val;
        b.onclick = () => { this.set(s.id, val); seg.querySelectorAll('button').forEach((x) => x.classList.toggle('on', x === b)); };
        seg.append(b);
      }
      ctl.append(seg);
    }
    row.append(ctl);
    return row;
  }
}

function el(tag: string, cls: string, text?: string) { const e = document.createElement(tag); e.className = cls; if (text) e.textContent = text; return e; }

/** classic brightness calibration: near-black symbols on black, filtered through the same gamma as the game */
function calibration() {
  const c = el('div', 'set-calib');
  for (const lv of [6, 14, 28]) { const b = el('div', 'cal'); const i = el('i', ''); i.dataset.lv = String(lv); b.append(i); c.append(b); }
  return c;
}
