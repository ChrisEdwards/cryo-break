// The visor's action prompt: big lit key caps with what they do, under the crosshair. One look tells you which key,
// whether to tap or hold, and how far a hold has got. Used for hand controls, ladders and scripted prompts.
import * as THREE from 'three';

export interface PromptKey {
  /** What to press: a key name ('E', 'SPACE') or 'CLICK' for the mouse. */
  key: string;
  text: string;
  /** Small line over the text: HOLD, TAP, or a short note. */
  verb?: string;
}

export type PromptState = 'idle' | 'working' | 'refused' | 'done';

const RING = 2 * Math.PI * 45;
// Left mouse button lit, the rest of the body dark: reads as "click" at a glance.
const MOUSE = `<svg class="ap-mouse" viewBox="0 0 28 40"><rect x="2" y="2" width="24" height="36" rx="12" fill="#161b1f" stroke="currentColor" stroke-width="2.2"/>
<path d="M14 2.5a11.5 11.5 0 0 0-11.5 11.5v3h11.5z" fill="currentColor"/><line x1="14" y1="3" x2="14" y2="17" stroke="#161b1f" stroke-width="1.6"/></svg>`;

function keyCap(key: string, ring: boolean) {
  const cap = key === 'CLICK' ? MOUSE + '<b class="pad-only">R2</b>' : `<b>${key}</b>`;
  const wide = key.length > 1 && key !== 'CLICK' ? ' wide' : '';
  const svg = ring ? `<svg class="ap-ring" viewBox="0 0 100 100"><circle class="bg" cx="50" cy="50" r="45"/><circle class="fill" cx="50" cy="50" r="45" stroke-dasharray="${RING}" stroke-dashoffset="${RING}"/></svg>` : '';
  return `<span class="ap-key${wide}${ring ? ' ringed' : ''}">${svg}${cap}</span>`;
}

export class ActionPrompt {
  private sig = '';
  private fill: SVGCircleElement | null = null;
  private bar: HTMLElement | null = null;
  private shown = false;
  constructor(private root: HTMLElement) { root.classList.add('ap'); }

  /** Show these keys (null hides). The first key gets the hold ring; `progress` (0..1) fills it and the bar. */
  set(keys: readonly PromptKey[] | null, progress = 0, state: PromptState = 'idle') {
    if (!keys?.length) {
      if (this.shown) { this.root.classList.remove('on'); this.shown = false; }
      return;
    }
    const held = keys[0]!.verb === 'HOLD';
    const sig = keys.map((k) => k.key + '|' + (k.verb ?? '') + '|' + k.text).join('/');
    if (sig !== this.sig) {
      this.sig = sig;
      this.root.innerHTML = keys.map((k, i) => `<div class="ap-seg${i === 0 ? ' lead' : ''}">${keyCap(k.key, i === 0 && held)}`
        + `<span class="ap-text">${k.verb ? `<small>${k.verb}</small>` : ''}<strong>${k.text}</strong></span></div>`).join('')
        + (held ? '<div class="ap-bar"><i></i></div>' : '');
      this.fill = this.root.querySelector('.ap-ring .fill');
      this.bar = this.root.querySelector('.ap-bar i');
    }
    const p = THREE.MathUtils.clamp(state === 'done' ? 1 : progress, 0, 1);
    this.fill?.setAttribute('stroke-dashoffset', String(RING * (1 - p)));
    if (this.bar) this.bar.style.transform = `scaleX(${p})`;
    if (this.root.dataset.state !== state) this.root.dataset.state = state;
    if (!this.shown) { this.root.classList.add('on'); this.shown = true; }
  }

  reset() { this.set(null); this.sig = ''; this.root.innerHTML = ''; this.fill = this.bar = null; }
}

/** Corner brackets locked onto the focused control in the world: they snap in from wide when it is acquired. */
export class FocusBrackets {
  private v = new THREE.Vector3();
  private on = false;
  constructor(private el: HTMLElement) {}

  update(camera: THREE.Camera, at: THREE.Vector3 | null, state: PromptState) {
    if (at) {
      this.v.copy(at).project(camera);
      if (this.v.z > 1) at = null;
    }
    if (!at) {
      if (this.on) { this.el.classList.remove('on'); this.on = false; }
      return;
    }
    // A fixed world size around the grip, kept readable from across a room and not swamping the view up close.
    const dist = Math.max(0.3, camera.position.distanceTo(at));
    const fov = (camera as THREE.PerspectiveCamera).fov ?? 75;
    const px = THREE.MathUtils.clamp(0.42 / (2 * dist * Math.tan(THREE.MathUtils.degToRad(fov) / 2)) * innerHeight, 54, 150);
    const x = (this.v.x * 0.5 + 0.5) * innerWidth, y = (-this.v.y * 0.5 + 0.5) * innerHeight;
    this.el.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`;
    this.el.style.setProperty('--size', px.toFixed(1) + 'px');
    if (this.el.dataset.state !== state) this.el.dataset.state = state;
    if (!this.on) { this.el.classList.add('on'); this.on = true; }
  }
}
