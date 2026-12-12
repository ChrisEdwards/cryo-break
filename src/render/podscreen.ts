// The cryo pods' own screens, on the station's panel hardware (panelfx.ts):
//   'pod'        your pod's unit display (inside by your shoulder, and on its tablet outside): COOLANT FAULT, the thaw
//                filling, your core temperature and heart climbing back, the lid held locked, MOTION DETECTED when you
//                fight the restraints, THAW COMPLETE, and SEAL BREACH once you're through the glass. The level script
//                drives it through the shared PodFeed (podFeed()).
//   'podVitals'  every sleeper's tablet: stasis nominal, a heart beating four times a minute, coolant at −196 °C, eleven
//                years in stasis, the scheduled wake deferred. One canvas for every pod in the room.
// Like HULL ΔT: one canvas per feed, redrawn at T.podScreen.fps only while a screen on it is in view; the panel shader
// animates every frame. Screens add depth, never a reveal (STORY.md Part 5): no AI's name on station hardware.
import * as THREE from 'three';
import { T } from '../tuning';
import type { Screen, ScreenWorld } from './screens';
import { PANEL_VERT, PANEL_PARS, PANEL_OUT, panelUniforms, coverGlass } from './panelfx';
import { stationClock } from './hullscreen';

const FONT = '"DIN Condensed", "DIN Alternate", "Arial Narrow", "Helvetica Neue", sans-serif';
const MONO = '"SF Mono", "Menlo", "Consolas", monospace';
const C = { bg0: '#06101a', bg1: '#02070b', line: 'rgba(120,170,200,0.22)', text: '#7d97aa', bright: '#dceaf3', cyan: '#62d8f2', green: '#4dff9e', amber: '#ffb347', red: '#ff4a4a' };

export type PodPhase = 'fault' | 'thaw' | 'complete' | 'breach';

/** what your pod's display shows: the level script sets it */
export class PodState {
  phase: PodPhase = 'fault';
  /** thaw progress 0..1 (the bar; the vitals follow it) */
  thaw = 0;
  restraintsReleased = false;
  /** world time of the last strain against the restraints (MOTION DETECTED flashes after it) */
  strainAt = -1e9;
  /** the event log, newest last: [station seconds, text] */
  log: [number, string][] = [];
  /** interference on the panel (the glass breaking, the impact) */
  glitch = 0;
}

/** an ECG trace sample: a beat every `period` seconds at time t (P wave, QRS spike, T wave), -1..1 */
export function ecg(t: number, period: number) {
  const p = ((t % period) + period) % period / period, g = (c: number, w: number, a: number) => a * Math.exp(-(((p - c) / w) ** 2));
  return g(0.12, 0.025, 0.12) - g(0.2, 0.008, 0.15) + g(0.215, 0.01, 1) - g(0.235, 0.01, 0.3) + g(0.42, 0.05, 0.25);
}
/** a value easing with the thaw: slow at first (the core warms last), then all at once */
export const thawCurve = (k: number) => k * k * (3 - 2 * k);

abstract class Feed {
  readonly W = 512; readonly H = 362;
  readonly canvas = Object.assign(document.createElement('canvas'), { width: 512, height: 362 });
  readonly tex: THREE.CanvasTexture;
  protected x = this.canvas.getContext('2d')!;
  private frame = -1; private want = false; private last = -1e9;
  bright = 1;
  constructor() { this.tex = new THREE.CanvasTexture(this.canvas); this.tex.colorSpace = THREE.SRGBColorSpace; this.tex.anisotropy = 4; }
  request() { this.want = true; }
  tick(w: ScreenWorld, dt: number) {
    if (w.frame === this.frame) return;
    this.frame = w.frame;
    this.bright += ((w.mains > 0.5 ? 1 : 0.04) - this.bright) * (1 - Math.exp(-dt * (w.mains > 0.5 ? 3 : 14)));
    if (!this.want || w.now - this.last < 1 / T.podScreen.fps) return;
    this.want = false; this.last = w.now;
    this.draw(w);
    this.tex.needsUpdate = true;
  }
  get glitch() { return 0; }
  protected abstract draw(w: ScreenWorld): void;
  protected bg() {
    const x = this.x, g = x.createLinearGradient(0, 0, 0, this.H); g.addColorStop(0, C.bg0); g.addColorStop(1, C.bg1);
    x.fillStyle = g; x.fillRect(0, 0, this.W, this.H);
  }
  protected header(left: string, right: string, accent: string) {
    const x = this.x;
    x.fillStyle = 'rgba(98,216,242,0.08)'; x.fillRect(0, 0, this.W, 34);
    x.fillStyle = accent; x.fillRect(0, 34, this.W, 2);
    x.font = `bold 21px ${FONT}`; x.fillStyle = C.bright; x.textBaseline = 'middle'; x.textAlign = 'left'; x.fillText(left, 16, 18);
    x.font = `13px ${MONO}`; x.fillStyle = C.text; x.textAlign = 'right'; x.fillText(right, this.W - 16, 18); x.textAlign = 'left';
  }
  protected row(label: string, value: string, y: number, col = C.bright, xL = 16, xV = 150) {
    const x = this.x; x.textBaseline = 'middle';
    x.font = `12px ${MONO}`; x.fillStyle = C.text; x.fillText(label, xL, y);
    x.font = `bold 22px ${FONT}`; x.fillStyle = col; x.fillText(value, xV, y + 1);
  }
  /** an ECG strip: `bpm` beats a minute, scrolling with time */
  protected trace(t: number, bpm: number, y: number, h: number, col: string, x0 = 16, x1 = this.W - 16) {
    const x = this.x, period = 60 / Math.max(1, bpm), span = Math.max(4, period * 2.2);
    x.strokeStyle = C.line; x.lineWidth = 1; x.beginPath(); for (let k = 0; k <= 8; k++) { const gx = x0 + ((x1 - x0) * k) / 8; x.moveTo(gx, y - h / 2); x.lineTo(gx, y + h / 2); } x.stroke();
    x.strokeStyle = col; x.lineWidth = 2; x.shadowColor = col; x.shadowBlur = 6; x.beginPath();
    for (let px = x0; px <= x1; px += 2) { const tt = t - span + ((px - x0) / (x1 - x0)) * span, v = ecg(tt, period); const py = y - v * h * 0.42; px === x0 ? x.moveTo(px, py) : x.lineTo(px, py); }
    x.stroke(); x.shadowBlur = 0;
    x.fillStyle = col; x.beginPath(); x.arc(x1, y - ecg(t, period) * h * 0.42, 3.5, 0, 7); x.fill();
  }
  protected chip(text: string, col: string, xR: number, y: number, blink = true) {
    const x = this.x; x.font = `bold 15px ${FONT}`; const w = x.measureText(text).width + 20;
    x.fillStyle = col; x.globalAlpha = blink ? 1 : 0.35; x.fillRect(xR - w, y - 12, w, 24); x.globalAlpha = 1;
    x.fillStyle = '#071018'; x.textBaseline = 'middle'; x.fillText(text, xR - w + 10, y + 1);
  }
}

/** your pod's display */
export class PodFeed extends Feed {
  readonly s = new PodState();
  constructor(readonly label: string) { super(); }
  get glitch() { return this.s.glitch; }
  protected draw(w: ScreenWorld) {
    const x = this.x, s = this.s, now = w.now, k = thawCurve(Math.min(1, s.thaw)), blink = Math.floor(now * 3.2) % 2 === 0;
    const clock = w.heat.t;
    this.bg();
    const accent = s.phase === 'breach' ? C.red : s.phase === 'complete' ? C.green : s.phase === 'fault' ? C.red : C.amber;
    this.header(`CRYO-STASIS UNIT · ${this.label}`, `CRYO-BAY 2 · ${stationClock(clock)}`, accent);
    // the headline and the thaw bar
    x.textBaseline = 'middle';
    if (s.phase === 'breach') {
      x.font = `bold 44px ${FONT}`; x.fillStyle = blink ? C.red : '#7a2020'; x.fillText('SEAL BREACH', 16, 72);
      x.font = `bold 20px ${FONT}`; x.fillStyle = C.bright; x.fillText('CANOPY INTEGRITY LOST · UNIT VACANT', 16, 106);
    } else if (s.phase === 'complete') {
      x.font = `bold 44px ${FONT}`; x.fillStyle = C.green; x.fillText('THAW COMPLETE', 16, 72);
      x.font = `bold 18px ${FONT}`; x.fillStyle = C.text;
      x.fillText(s.restraintsReleased ? 'OCCUPANT VITALS STABLE · RESTRAINTS RELEASED' : 'OCCUPANT VITALS STABLE · RESTRAINTS ENGAGED', 16, 106);
    } else {
      x.font = `bold 30px ${FONT}`; x.fillStyle = blink ? C.red : '#8a2a2a'; x.fillText('COOLANT FAULT', 16, 64);
      this.chip('LOOP B', C.red, this.W - 16, 64, blink);
      x.font = `bold 20px ${FONT}`; x.fillStyle = C.amber; x.fillText(s.phase === 'fault' ? 'EMERGENCY THAW · STARTING' : 'THAW IN PROGRESS', 16, 96);
    }
    // the bar
    const bx = 16, by = 120, bw = this.W - 32, bh = 16, fill = s.phase === 'breach' ? 0 : s.phase === 'complete' ? 1 : Math.min(0.99, s.thaw);
    x.strokeStyle = 'rgba(160,200,220,0.4)'; x.lineWidth = 1.5; x.strokeRect(bx, by, bw, bh);
    if (fill > 0) {
      x.fillStyle = s.phase === 'complete' ? C.green : C.amber; x.fillRect(bx + 2, by + 2, (bw - 4) * fill, bh - 4);
      x.save(); x.beginPath(); x.rect(bx + 2, by + 2, (bw - 4) * fill, bh - 4); x.clip(); x.fillStyle = 'rgba(0,0,0,0.18)';
      for (let i = -2; i < 40; i++) { const o = i * 22 + ((now * 30) % 22); x.beginPath(); x.moveTo(bx + o, by + bh); x.lineTo(bx + o + 10, by + bh); x.lineTo(bx + o + 20, by); x.lineTo(bx + o + 10, by); x.fill(); }
      x.restore();
      x.font = `bold 13px ${MONO}`; x.fillStyle = C.bright; x.textAlign = 'right'; x.fillText(`${Math.floor(fill * 100)}%`, bx + bw - 6, by - 9); x.textAlign = 'left';
    }
    // vitals: the core warms and the heart comes back with the thaw
    const vac = s.phase === 'breach';
    const core = 4.1 + k * 32.4, hr = 6 + k * 70 + (s.phase !== 'fault' && now - s.strainAt < 2.5 ? 22 : 0), loop = -196 + k * 150;
    this.row('CORE TEMP', vac ? '—' : `${core.toFixed(1)} °C`, 162, vac ? C.text : core < 30 ? C.cyan : C.bright);
    this.row('HEART RATE', vac ? '—' : `${Math.round(hr)} BPM`, 192, vac ? C.text : hr > 85 ? C.amber : C.bright);
    this.row('COOLANT B', `${loop > -100 ? '' : ''}${Math.round(loop)} °C ▲`, 162, C.red, 280, 380);
    this.row('LID RELEASE', 'LOCKED', 192, C.amber, 280, 380);
    // padlock
    x.strokeStyle = C.amber; x.lineWidth = 2.5; x.beginPath(); x.arc(478, 186, 6, Math.PI, 0); x.stroke(); x.fillStyle = C.amber; x.fillRect(470, 186, 16, 12);
    if (!vac) this.trace(now, hr, 236, 44, s.phase === 'complete' ? C.green : C.cyan);
    else { x.strokeStyle = C.red; x.lineWidth = 2; x.beginPath(); x.moveTo(16, 236); x.lineTo(this.W - 16, 236); x.stroke(); }
    // the event log
    x.font = `12px ${MONO}`;
    s.log.slice(-4).forEach(([t, line], i, a) => { x.fillStyle = i === a.length - 1 ? C.bright : C.text; x.fillText(`${stationClock(t)}  ${line}`, 16, 280 + i * 18); });
    // fighting the restraints
    if (!vac && s.phase !== 'complete' && now - s.strainAt < 1.8) {
      const on = Math.floor((now - s.strainAt) * 6) % 2 === 0;
      x.fillStyle = on ? C.amber : 'rgba(255,179,71,0.35)'; x.fillRect(0, this.H - 44, this.W, 44);
      x.font = `bold 24px ${FONT}`; x.fillStyle = '#140c02'; x.textAlign = 'center'; x.fillText('MOTION DETECTED · REMAIN STILL', this.W / 2, this.H - 21); x.textAlign = 'left';
    }
  }
}

/** every sleeper's tablet: one canvas for the room */
export class VitalsFeed extends Feed {
  protected draw(w: ScreenWorld) {
    const x = this.x, now = w.now;
    this.bg();
    this.header('CRYO-STASIS UNIT', `CRYO-BAY 2 · ${stationClock(w.heat.t)}`, C.green);
    this.chip('STASIS · NOMINAL', C.green, this.W - 16, 62, true);
    x.font = `bold 26px ${FONT}`; x.fillStyle = C.bright; x.textBaseline = 'middle'; x.fillText('OCCUPANT IN STASIS', 16, 62);
    this.row('CORE TEMP', '+3.2 °C', 106, C.cyan);
    this.row('HEART RATE', '4 BPM', 136);
    this.row('COOLANT', '−196 °C', 106, C.bright, 280, 380);
    this.row('IN STASIS', '0447 CYC', 136, C.bright, 280, 380);
    this.trace(now, 4, 196, 50, C.green);
    x.font = `12px ${MONO}`; x.fillStyle = C.text;
    x.fillText('SCHEDULED WAKE   CYCLE 0012', 16, 256);
    x.fillStyle = C.amber; x.fillText('DEFERRED', 260, 256);
    x.fillStyle = C.text; x.fillText('LID RELEASE      CRYO CONTROL ONLY', 16, 278);
    x.fillText('NORTHGATE CRYOSYSTEMS  CS-7', 16, 330);
  }
}

/** the shared feed for a pod's display (created on first use: the script and the screens find the same one) */
export function podFeed(feeds: Map<string, unknown>, label: string): PodFeed {
  const key = `pod|${label}`; let f = feeds.get(key) as PodFeed | undefined;
  if (!f) { f = new PodFeed(label.replace(/^POD /, 'POD ')); feeds.set(key, f); }
  return f;
}
function vitalsFeed(feeds: Map<string, unknown>): VitalsFeed {
  let f = feeds.get('podVitals') as VitalsFeed | undefined;
  if (!f) { f = new VitalsFeed(); feeds.set('podVitals', f); }
  return f;
}

const FRAG = /* glsl */ `
  ${PANEL_PARS}
  void main() {
    gl_FragColor = vec4(panelFinish(panelSample(panelTear(vUv)), vUv), 1.0);
    ${PANEL_OUT}
  }`;

/** a pod screen of w × h metres facing +z: `kind` 'pod' reads the feed named `label` ("POD 2-07"), 'podVitals' the room's */
export function podScreen(feeds: Map<string, unknown>, kind: 'pod' | 'podVitals', label: string, w: number, h: number): Screen {
  const f: Feed = kind === 'pod' ? podFeed(feeds, label) : vitalsFeed(feeds);
  const uniforms = panelUniforms(f.tex, f.W, f.H);
  const mat = new THREE.ShaderMaterial({ uniforms, vertexShader: PANEL_VERT, fragmentShader: FRAG, fog: true, toneMapped: false });
  const root = new THREE.Group();
  root.add(new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat));
  root.add(coverGlass(w, h, 0.12));
  const centre = new THREE.Vector3(), normal = new THREE.Vector3(), toEye = new THREE.Vector3(), sph = new THREE.Sphere(centre, Math.hypot(w, h) / 2);
  return {
    root, tint: [],
    update(dt, _alarm, world) {
      if (!world) return;
      // the screen may ride a moving object (your pod's capsule): find it every frame
      root.updateWorldMatrix(true, false); root.getWorldPosition(centre); normal.set(0, 0, 1).transformDirection(root.matrixWorld);
      f.tick(world, dt);
      toEye.copy(world.eye).sub(centre);
      if (toEye.length() < T.podScreen.cull && toEye.dot(normal) > 0 && world.frustum.intersectsSphere(sph)) f.request();
      uniforms.uTime.value = world.now; uniforms.uGlitch.value = f.glitch; uniforms.uBright.value = 1.05 * f.bright;
      uniforms.uAlarm.value = f instanceof PodFeed && (f.s.phase === 'fault' || f.s.phase === 'thaw' || f.s.phase === 'breach') ? 0.025 + 0.02 * Math.sin(world.now * 4) : 0; uniforms.uAlarmCol.value.set(0xff3030);
    },
  };
}
