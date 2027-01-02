import type { Game, Speaker } from '../game/game';
import type { Enemy, BossBar } from '../game/enemies';
import type { Card } from '../game/level';
import { KEYS } from '../game/keys';
import type { Player } from '../game/player';
import * as THREE from 'three';
import { T } from '../tuning';
import { audio } from '../audio';
import { barFraction, type GuideFrame } from '../game/guided';
import { StationHeatHud } from './station-heat';
import { ChargeRing } from './charge-ring';
import { ActionPrompt, FocusBrackets, type PromptState } from './action-prompt';

/** subtitle names. The player is YOU: in the cold open they ask "Who's 'Engineer'?", so the label mustn't answer first */
const WHO_LABEL: Record<Speaker, string> = { spark: 'SPARK', halcyon: 'HALCYON', player: 'YOU', briggs: 'CHIEF BRIGGS', officer: 'OFFICER' };

const $ = (id: string) => document.getElementById(id)!;

/** visor condensation: a soft lobe of fog rising from below the chin bar, mottled with micro-droplets that catch the
 *  light (beading is what tells the eye it's water on glass, not a vignette), densest where the breath first hits */
function breathTexture(): string {
  const W = 800, H = 450, c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d')!;
  let seed = 77; const r = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const cx = W / 2, cy = H + 40;
  x.save(); x.translate(cx, cy); x.scale(1.55, 1);
  const g = x.createRadialGradient(0, 0, 10, 0, 0, 250);
  g.addColorStop(0, 'rgba(225,235,240,.75)'); g.addColorStop(0.45, 'rgba(215,228,236,.42)'); g.addColorStop(0.8, 'rgba(205,220,230,.12)'); g.addColorStop(1, 'rgba(205,220,230,0)');
  x.fillStyle = g; x.beginPath(); x.arc(0, 0, 250, 0, Math.PI * 2); x.fill(); x.restore();
  // ragged edge: a few offset lobes so the outline isn't a perfect ellipse
  for (let i = 0; i < 7; i++) {
    const a = Math.PI + 0.35 + r() * (Math.PI - 0.7), d = 150 + r() * 120, px = cx + Math.cos(a) * d * 1.55, py = cy + Math.sin(a) * d, rr = 60 + r() * 70;
    const lg = x.createRadialGradient(px, py, 0, px, py, rr); lg.addColorStop(0, 'rgba(215,228,236,.18)'); lg.addColorStop(1, 'rgba(215,228,236,0)');
    x.fillStyle = lg; x.beginPath(); x.arc(px, py, rr, 0, Math.PI * 2); x.fill();
  }
  // droplets: many fine beads near the centre, fewer and larger toward the edge, each with a bright rim and a dark core
  for (let i = 0; i < 2600; i++) {
    const a = Math.PI + r() * Math.PI, d = Math.pow(r(), 0.7) * 300, px = cx + Math.cos(a) * d * 1.55, py = cy + Math.sin(a) * d;
    if (py > H || py < 0) continue;
    const rad = 0.5 + r() * (0.6 + d / 220), fade = Math.max(0, 1 - d / 300);
    x.fillStyle = `rgba(240,248,252,${(0.25 + r() * 0.35) * fade})`; x.beginPath(); x.arc(px, py, rad, 0, Math.PI * 2); x.fill();
    if (rad > 1.1) { x.fillStyle = `rgba(150,170,185,${0.18 * fade})`; x.beginPath(); x.arc(px + rad * 0.25, py + rad * 0.25, rad * 0.5, 0, Math.PI * 2); x.fill(); }
  }
  return c.toDataURL();
}

export class Hud {
  readonly stationHeat = new StationHeatHud();
  private chargeRing = new ChargeRing();
  private action = new ActionPrompt($('traversal'));
  private scripted = new ActionPrompt($('prompt'));
  private brackets = new FocusBrackets($('interact-mark'));
  /** The hand control just completed: the prompt holds a beat in green so the latch registers. */
  private done: { gear: NonNullable<Game['handGear']['focused']>; t: number } | null = null;
  private working: Game['handGear']['focused'] = null;
  private el = {
    hp: $('hp-fill'), hpLag: $('hp-lag'), hpNum: $('hp-num'), sh: $('sh-fill'), shNum: $('sh-num'),
    ammo: $('ammo'), weapon: $('weapon'), chain: $('chain'), chainBar: $('chain-bar'), cards: $('cards'),
    toast: $('toast'), sub: $('subtitle'), subWho: $('sub-who'), subText: $('sub-text'), prompt: $('prompt'),
    hit: $('hitmarker'), sticker: $('sticker'), frost: $('frost'), vignette: $('hurt'), zone: $('zone'),
    boss: $('boss'), bossName: $('boss-name'), bossSub: $('boss-sub'), bossFill: $('boss-fill'), bossLag: $('boss-lag'), bossArmour: $('boss-armour'),
    bossPhase: $('boss-phase'), bossStatus: $('boss-status'), bossParts: $('boss-parts'), bossNotches: $('boss-notches'), fade: $('fade'), cut: $('cut'), dash: $('dash'), heat: $('heat'),
    dmg: $('dmgdir'), overclock: $('overclock'), cross: $('crosshair'), focus: $('focus'), focusPower: $('focus-power'), hudRoot: $('hud'),
    hostiles: $('hostiles'), hostN: $('host-n'), markers: $('markers'), breath: $('breath'),
    play: $('play'), barTop: document.querySelector('#cine .top') as HTMLElement, barBot: document.querySelector('#cine .bot') as HTMLElement, skip: $('skip'),
  };
  private visor = new Image(); // (held, so that the browser keeps it)
  /** the visor's frost is here: a level waits for it, since a blow in the first second may show it */
  ready: Promise<void>;
  constructor() {
    // frost creeping in from the visor's edges (scripts/pod-frost.ts)
    const visor = this.visor; visor.src = `${import.meta.env.BASE_URL}textures/ice/visor.avif`;
    this.el.frost.style.background = `url(${visor.src}) center / 100% 100% no-repeat`;
    this.ready = visor.decode().catch(() => {}); // (without it you play on, with no ice on the visor)
    this.el.breath.style.background = `url(${breathTexture()}) center / 100% 100% no-repeat`;
  }
  /** condensation on the inside of the visor from your own breath while you talk (0..1) */
  private breathV = 0; private breathT = 0;
  /** fog over the whole visor, set by the level each frame (0..1): cold glass meeting warm wet air */
  visorFog(k: number) { this.mist = k; }
  private mist = 0;
  /** the fog follows the actual loudness of your voice: it blooms on each word and evaporates between them, slowly in
   *  the cold (zone.cold), fast in the warm. Without a recording (the browser's voice) a speech-like rhythm stands in. */
  private breath(g: Game, dt: number) {
    const talking = g.dialogue.current?.who === 'player' && !g.player.dead;
    let level = 0;
    if (talking) {
      const m = audio.voiceLevel();
      this.breathT += dt;
      level = m >= 0 ? m : Math.max(0, Math.sin(this.breathT * 8.5) * 0.6 + Math.sin(this.breathT * 2.1) * 0.4) * 0.8;
    } else this.breathT = 0;
    const cold = Math.max(0, Math.min(1, g.zone?.cold ?? T.visor.breathColdDefault));
    this.breathV = Math.min(1, this.breathV + level * T.visor.breathBuild * dt);
    this.breathV *= Math.exp(-dt / (T.visor.breathClearWarm + cold * (T.visor.breathClearCold - T.visor.breathClearWarm)));
    const o = Math.max(this.breathV * (0.3 + 0.5 * cold), this.mist);
    const el = this.el.breath;
    el.style.opacity = o > 0.003 ? o.toFixed(3) : '0';
    el.style.transform = `scale(${(0.82 + this.breathV * 0.3 + this.mist * 1.3).toFixed(3)})`;
  }
  /**
   * A guided moment on screen: letterbox bars framing the view to 2.39:1 (they slide, never fade: film bars), the
   * gameplay HUD fading out beneath them, subtitles moving down into the lower bar, and the hold-to-skip prompt sitting
   * in that bar too, its key filling as Space is held. Only touches the DOM when something changed.
   */
  private cineSig = '';
  private cine(f: GuideFrame) {
    const h = Math.round(barFraction(innerWidth, innerHeight) * innerHeight), k = f.bars, sk = f.skip;
    const sig = `${h}|${k.toFixed(4)}|${f.hud.toFixed(3)}|${sk.show.toFixed(3)}|${sk.fill.toFixed(3)}|${sk.held}|${sk.done}|${f.dip.toFixed(3)}|${!!f.shot}`;
    if (sig === this.cineSig) return;
    this.cineSig = sig;
    const r = this.el.hudRoot;
    r.style.setProperty('--lbh', `${h}px`);
    r.style.setProperty('--heat-box-height', `${h * k}px`);
    r.style.setProperty('--heat-box-scale', String(h * k / 96));
    r.classList.toggle('cine', k > 0.5);
    this.el.cut.style.opacity = f.dip.toFixed(3);
    this.el.breath.style.visibility = f.shot ? 'hidden' : ''; // the visor stays with the player
    const off = ((1 - k) * 101).toFixed(2);
    this.el.barTop.style.transform = `translate3d(0,-${off}%,0)`; this.el.barBot.style.transform = `translate3d(0,${off}%,0)`;
    // exactly 1 must clear the inline style: a parent below full opacity stops the plates' backdrop blur
    const pl = this.el.play.style;
    pl.opacity = f.hud >= 0.999 ? '' : f.hud.toFixed(3); pl.visibility = f.hud <= 0.001 ? 'hidden' : '';
    const el = this.el.skip;
    el.style.opacity = sk.show.toFixed(3); el.style.setProperty('--f', sk.fill.toFixed(3));
    el.classList.toggle('held', sk.held);
    if (sk.done !== el.classList.contains('done')) el.classList.toggle('done', sk.done);
  }
  private hpLagV = 100; private toastT = 0; private hitT = 0; private stickerT = 0; private zoneT = 0; private frostV = 0; private frostTarget = 0;
  private bossOn = false; private bossE: Enemy | null = null; private bossShown = 0; private bossLagV = 1; private bossHold = 0;
  private bossLast = 1; private bossShake = 0; private bossHitT = 0; private bossIntro = 0; private bossOutT = 0; private bossSig = '';
  private dmgArcs: { el: HTMLElement; t: number }[] = [];

  private hostCount = -1; private tracked: Enemy[] = []; private markerEls: HTMLElement[] = [];
  /** n < 0 hides the counter (no fight running). `track` = stragglers to point at. */
  hostiles(n: number, track: Enemy[]) {
    this.tracked = track;
    if (n === this.hostCount) return;
    if (n >= 0 && this.hostCount >= 0 && n < this.hostCount) { const h = this.el.hostiles; h.classList.remove('tick'); void h.offsetWidth; h.classList.add('tick'); }
    this.hostCount = n;
    this.el.hostiles.classList.toggle('on', n > 0);
    this.el.hostN.textContent = String(Math.max(0, n));
  }
  private _p = new THREE.Vector3();
  /**
   * Two kinds of marker: the last stragglers of a wave get a diamond wherever they are (find them), and every robot
   * engaging you gets an arrow at the screen edge while it's off-screen or behind you (know where the threat is,
   * crawlers included). Arrows grow as the robot closes and pulse hot when it holds an attack token or is in reach.
   */
  private updateMarkers(g: Game) {
    if (g.script.hostilitiesHeld?.()) {
      for (const el of this.markerEls) el.style.display = 'none';
      return;
    }
    const eye = g.player.eye();
    const threats = g.enemies.filter((e) => !e.dead && e.alerted && !e.hold && !e.suspended && !e.stowed && !e.egress && e.chest.distanceTo(eye) < 38 && !this.tracked.includes(e))
      .sort((a, b) => a.chest.distanceToSquared(eye) - b.chest.distanceToSquared(eye)).slice(0, 8);
    const list = [...this.tracked.filter((e) => e && !e.dead), ...threats];
    while (this.markerEls.length < list.length) { const d = document.createElement('div'); d.className = 'mk'; d.innerHTML = '<i></i><b></b>'; this.el.markers.appendChild(d); this.markerEls.push(d); }
    const W = innerWidth, H = innerHeight, cx = W / 2, cy = H / 2;
    this.markerEls.forEach((el, i) => {
      const e = list[i];
      if (!e) { el.style.display = 'none'; return; }
      const p = this._p.copy(e.chest).project(g.camera);
      let x = (p.x * 0.5 + 0.5) * W, y = (-p.y * 0.5 + 0.5) * H;
      const behind = p.z > 1;
      if (behind) { x = W - x; y = H - y; }
      const mx = W * 0.44, my = H * 0.4;
      let dx = x - cx, dy = y - cy;
      const off = behind || Math.abs(dx) > mx || Math.abs(dy) > my;
      const straggler = i < list.length - threats.length;
      if (!straggler && !off) { el.style.display = 'none'; return; } // on screen: you can see it
      el.style.display = 'block';
      if (off) { const k = 1 / Math.max(Math.abs(dx) / mx, Math.abs(dy) / my, 1e-3); dx *= k; dy *= k; if (behind && Math.hypot(dx, dy) < 1) dy = my; }
      const dist = e.chest.distanceTo(eye), hot = e.token || dist < 7;
      el.classList.toggle('off', off); el.classList.toggle('hot', !straggler && hot); el.classList.toggle('far', !straggler && !hot && dist > 20);
      // a straggler holding the room shut says how far, and whether it's above or below you (down a well, up a catwalk)
      el.classList.toggle('str', straggler);
      if (straggler) {
        const rise = e.chest.y - eye.y, tag = `${Math.round(dist)}M${rise < -1.5 ? ' ▼' : rise > 2.5 ? ' ▲' : ''}`;
        const b = el.lastElementChild as HTMLElement;
        if (b.textContent !== tag) b.textContent = tag;
      }
      el.style.setProperty('--ms', String(straggler ? 1 : 0.8 + 0.7 * Math.max(0, 1 - dist / 25)));
      el.style.transform = `translate(${cx + dx}px, ${cy + dy}px)` + (off ? ` rotate(${Math.atan2(dy, dx) + Math.PI / 2}rad)` : '') + ' scale(var(--ms))';
    });
  }

  /** hidden HUD keeps its layout and its animations frozen mid-flight: display:none would replay every finished
   *  one-shot animation (keycard banner, lock message) when the HUD comes back after a pause */
  show(on: boolean) { const r = this.el.hudRoot; r.style.display = 'block'; r.style.visibility = on ? 'visible' : 'hidden'; r.classList.toggle('held', !on); }
  /** a new level is loading: clear everything the last one left on screen (the comms log stays: it's your memory) */
  reset() {
    this.stationHeat.reset(); this.chargeRing.reset();
    this.boss('', '', true); this.objective(null); this.inbound(null); this.hostiles(-1, []); this.subtitle(null); this.prompt('');
    this.action.reset(); this.done = null; this.working = null;
    this.frostTarget = 0; this.frostV = 0; this.breathV = 0; this.mist = 0; this.el.breath.style.opacity = '0'; this.toastT = 0; this.zoneT = 0; this.stickerT = 0;
    this.el.toast.style.opacity = '0'; this.hpLagV = 100;
    for (const el of this.markerEls) el.style.display = 'none';
    $('caption').classList.remove('on');
    this.cine({ bars: 0, hud: 1, skip: { show: 0, fill: 0, held: false, done: false }, shot: null, dip: 0 } as unknown as GuideFrame);
  }
  private slotT = 0;
  /** weapon switched: name under the ammo, and the slot strip brightens for a moment so you see what you carry */
  weapon(name: string) { this.el.weapon.textContent = name; this.slotT = 2; }
  toast(text: string, t: number) { this.el.toast.textContent = text; this.toastT = t; this.el.toast.style.opacity = '1'; this.el.toast.classList.remove('pop'); void this.el.toast.offsetWidth; this.el.toast.classList.add('pop'); }
  /** A scripted prompt under the crosshair. With a key it is an action (big lit key cap); without, a status line. */
  prompt(text: string, key?: string, verb?: string) {
    this.el.prompt.classList.toggle('status', !!text && !key);
    this.scripted.set(text ? { key: key ?? '', text, verb } : null);
  }
  setFrost(v: number) { this.frostTarget = v; }
  zone(name: string) { this.el.zone.textContent = name; this.zoneT = 3.5; }
  fade(v: number) { this.el.fade.style.opacity = String(v); }
  hitmarker(kind: 'hit' | 'weak' | 'kill' | 'cryo' | 'blocked') {
    this.el.hit.className = 'hm ' + kind; this.hitT = kind === 'kill' || kind === 'cryo' ? 0.3 : 0.12;
  }
  sticker(text: string) { const s = this.el.sticker; s.textContent = text; s.classList.remove('go'); void s.offsetWidth; s.classList.add('go'); this.stickerT = 1.2; }
  cards(set: Set<string>, fresh?: Card) {
    this.el.cards.innerHTML = '';
    // both slots always visible (dim outline until collected), like a classic key HUD
    for (const c of ['cyan', 'amber'] as Card[]) {
      const k = KEYS[c], d = document.createElement('div'); d.className = 'card' + (set.has(c as never) ? ' have' : '');
      d.style.color = k.css; d.innerHTML = `<span>${k.glyph}</span><em>${k.name}</em>`; this.el.cards.appendChild(d);
    }
  }
  /** big centred refusal, e.g. BLUE KEYCARD REQUIRED, with the key's icon and colour */
  lockMsg(text: string, card?: Card) {
    const m = $('lockmsg'); m.replaceChildren();
    if (card) { const i = document.createElement('span'); i.className = 'ki'; i.textContent = KEYS[card].glyph; m.append(i); m.style.color = KEYS[card].css; } else m.style.color = '#ff5a5a';
    m.append(document.createTextNode(text));
    m.classList.remove('go'); void m.offsetWidth; m.classList.add('go');
  }
  /** big two-line announcement for story-critical moments (keycards) */
  banner(title: string, sub: string, card?: Card) {
    const b = $('banner'); b.style.color = card ? KEYS[card].css : '#dff8ff';
    b.innerHTML = ''; const g = document.createElement('div'); g.className = 'bg'; g.textContent = card ? KEYS[card].glyph : '';
    const t = document.createElement('div'); t.className = 'bt'; t.textContent = title;
    const s = document.createElement('div'); s.className = 'bs'; s.textContent = sub;
    b.append(g, t, s); b.classList.remove('go'); void b.offsetWidth; b.classList.add('go');
  }
  private inb: { pos: THREE.Vector3; k: number } | null = null;
  /** the bearing to a squad port counting down (heat-director.ts): a diamond on it, or an arrow at the screen edge */
  inbound(pos: THREE.Vector3 | null, k = 0) {
    this.inb = pos ? { pos, k } : null;
    const el = $('inbound'); if (el.hidden !== !pos) el.hidden = !pos;
  }
  private updateInbound(g: Game) {
    if (!this.inb) return;
    const el = $('inbound'), W = innerWidth, H = innerHeight, cx = W / 2, cy = H / 2;
    const p = this._p.copy(this.inb.pos).project(g.camera);
    let x = (p.x * 0.5 + 0.5) * W, y = (-p.y * 0.5 + 0.5) * H;
    const behind = p.z > 1;
    if (behind) { x = W - x; y = H - y; }
    let dx = x - cx, dy = y - cy;
    const mx = W * 0.42, my = H * 0.38, off = behind || Math.abs(dx) > mx || Math.abs(dy) > my;
    if (off) { const k = 1 / Math.max(Math.abs(dx) / mx, Math.abs(dy) / my, 1e-3); dx *= k; dy *= k; if (behind && Math.hypot(dx, dy) < 1) dy = my; }
    el.classList.toggle('off', off); el.classList.toggle('late', this.inb.k > 0.8);
    el.style.setProperty('--ib-a', `${Math.atan2(dy, dx) + Math.PI / 2}rad`);
    el.style.setProperty('--ib-s', (1 + 0.25 * Math.max(0, Math.sin(performance.now() / 1000 * (6 + this.inb.k * 10)))).toFixed(3));
    el.style.transform = `translate(${cx + dx}px, ${cy + dy}px)`;
    el.querySelector('.il')!.textContent = `INBOUND  ${Math.round(this.inb.pos.distanceTo(g.player.pos))} M`;
  }
  private obj: { pos: THREE.Vector3; label: string } | null = null;
  /** world-space objective marker (diamond + label + distance; an arrow at the edge while it is out of view); null clears it */
  objective(pos: THREE.Vector3 | null, css = '#fff', label = '') {
    this.obj = pos ? { pos, label } : null;
    const o = $('objective'); o.style.display = pos ? 'block' : 'none'; o.style.color = css;
  }
  private updateObjective(g: Game) {
    if (!this.obj) return;
    const o = $('objective'), W = innerWidth, H = innerHeight, cx = W / 2, cy = H / 2;
    const v = this._p.copy(this.obj.pos).applyMatrix4(g.camera.matrixWorldInverse), behind = v.z > 0, side = v.x < 0 ? -1 : 1, rise = v.y / Math.max(1, Math.hypot(v.x, v.z));
    const p = this._p.copy(this.obj.pos).project(g.camera);
    let x = (p.x * 0.5 + 0.5) * W, y = (-p.y * 0.5 + 0.5) * H;
    // out of view it is an arrow at the edge, on the side to turn to, clear of the plates in the lower corners
    const mx = cx - 100, off = behind || Math.abs(x - cx) > mx || y < 60 || y > H - 80;
    if (behind) { x = cx + side * mx; y = cy - THREE.MathUtils.clamp(rise, -1, 1) * H * 0.2; }
    else if (off) { const k = Math.min(1, mx / Math.max(1, Math.abs(x - cx)), (cy - 60) / Math.max(1, Math.abs(y - cy))); x = cx + (x - cx) * k; y = cy + (y - cy) * k; }
    if (off) { y = Math.min(y, H - 280); o.style.setProperty('--ob-a', `${Math.atan2(y - cy, x - cx) + Math.PI / 2}rad`); }
    o.classList.toggle('off', off);
    o.style.transform = `translate(${x}px, ${y}px)`;
    o.querySelector('.ol')!.textContent = `${this.obj.label}  ${Math.round(this.obj.pos.distanceTo(g.player.pos))} M`;
  }
  private ammoSt = '';
  ammoState(st: 'ok' | 'low' | 'empty') { if (st === this.ammoSt) return; this.ammoSt = st; $('armament').dataset.st = st; }
  /** heat arc around the crosshair; while overheated it shows the cooldown draining */
  heatRing(h: number, over: boolean, cool: number) {
    const r = $('heatring');
    r.style.opacity = h > 0.05 || over ? '1' : '0';
    r.style.setProperty('--h', String(over ? cool : h));
    r.classList.toggle('over', over); r.classList.toggle('hot', !over && h > 0.7); r.classList.remove('cold', 'set');
  }
  /** the quench gun's canister going in: the same arc, cold, filling to the moment it will fire. null: nothing to load */
  breech(loaded: number | null) {
    const r = $('heatring'), ready = loaded !== null && loaded >= 1;
    r.className = ready ? 'cold set' : 'cold';
    r.style.setProperty('--h', String(loaded ?? 0));
    r.style.opacity = loaded !== null && !ready ? '1' : '0';
  }
  /**
   * Boss bar. On arrival the plate drops in and the bar charges from empty (you see how much there is to take off);
   * damage leaves a pale trail that holds a beat, then drains; heavy hits shake the plate. The boss's own bossBar()
   * adds phase pips and notches, a hatched armour floor, part pips and a status line. Clearing it after the boss died
   * stamps DESTROYED and fades; `now` hides it at once (level change).
   */
  boss(name: string, sub = '', now = false) {
    const b = this.el.boss;
    if (name) {
      this.bossOn = true; this.bossE = null; this.bossShown = 0; this.bossLagV = 0; this.bossIntro = 1.3; this.bossOutT = 0; this.bossSig = '';
      this.el.bossName.textContent = name; this.el.bossSub.textContent = sub;
      b.classList.remove('down', 'low', 'hit'); b.classList.add('on'); this.el.hudRoot.classList.add('bossfight');
      return;
    }
    if (!this.bossOn && !b.classList.contains('on')) return;
    this.bossOn = false; this.el.hudRoot.classList.remove('bossfight');
    const died = !now && !!this.bossE && (this.bossE.dead || this.bossE.hp <= 0);
    if (died) { this.bossOutT = 2.6; b.classList.add('down'); b.classList.remove('low'); this.el.bossFill.style.width = '0%'; }
    else { this.bossOutT = 0; b.classList.remove('on', 'down', 'low', 'hit'); }
    this.bossE = null;
  }
  private updateBoss(g: Game, dt: number) {
    const b = this.el.boss;
    if (this.bossOutT > 0) {
      this.bossOutT -= dt; this.bossLagV = Math.max(0, this.bossLagV - dt * 0.6); this.el.bossLag.style.width = `${this.bossLagV * 100}%`;
      if (this.bossOutT <= 0) b.classList.remove('on', 'down');
      return;
    }
    if (!this.bossOn) return;
    if (!this.bossE || this.bossE.dead) this.bossE = g.enemies.find((e) => e.boss && !e.dead) ?? this.bossE;
    const e = this.bossE; if (!e) return;
    const f = THREE.MathUtils.clamp(e.hp / e.maxHp, 0, 1), info: BossBar = e.bossBar();
    if (this.bossIntro > 0) {
      // the charge-up: ease out to the real value
      this.bossIntro = Math.max(0, this.bossIntro - dt); const k = 1 - this.bossIntro / 1.3;
      this.bossShown = f * (1 - Math.pow(1 - k, 3)); this.bossLagV = this.bossShown; this.bossLast = f;
    } else {
      const lost = this.bossLast - f;
      if (lost > 0.0005) {
        this.bossHold = 0.55; this.bossHitT = 0.07; this.bossShake = Math.min(1, this.bossShake + lost * 40);
        if (this.bossLagV < this.bossShown) this.bossLagV = this.bossShown;
      }
      this.bossLast = f; this.bossShown = f;
      this.bossHold -= dt;
      if (this.bossHold <= 0) this.bossLagV = Math.max(f, this.bossLagV - dt * Math.max(0.12, (this.bossLagV - f) * 2.5));
      if (this.bossLagV < f) this.bossLagV = f;
    }
    this.el.bossFill.style.width = `${this.bossShown * 100}%`;
    this.el.bossLag.style.width = `${this.bossLagV * 100}%`;
    this.bossHitT -= dt; b.classList.toggle('hit', this.bossHitT > 0);
    b.classList.toggle('low', f < 0.22 && this.bossIntro <= 0);
    // shake: a decaying jitter, scaled by how big the last chunk was
    this.bossShake = Math.max(0, this.bossShake - dt * 3.5);
    const sh = this.bossShake * this.bossShake * 7;
    b.style.setProperty('--bx', `${((Math.random() - 0.5) * sh).toFixed(1)}px`); b.style.setProperty('--by', `${((Math.random() - 0.5) * sh * 0.6).toFixed(1)}px`);
    // armour floor: hatched from the left up to the floor while it holds
    const fl = info.floor ?? 0;
    this.el.bossArmour.classList.toggle('on', fl > 0); if (fl > 0) this.el.bossArmour.style.width = `${fl * 100}%`;
    // the structural parts only change when their signature does (no DOM churn every frame)
    const parts = info.parts ?? [];
    const sig = `${info.phase}/${info.phases}|${info.notches.join(',')}|${parts.map((p) => p.label + (p.kind ?? '')).join(',')}`;
    if (sig !== this.bossSig) {
      this.bossSig = sig;
      this.el.bossPhase.replaceChildren(document.createTextNode(info.phases > 1 ? 'PHASE ' : ''));
      if (info.phases > 1) for (let i = 1; i <= info.phases; i++) { const d = document.createElement('i'); d.className = i < info.phase ? 'on' : i === info.phase ? 'now' : ''; this.el.bossPhase.append(d); }
      this.el.bossNotches.replaceChildren(...info.notches.map((n) => { const d = document.createElement('div'); d.className = 'notch'; d.style.left = `${n * 100}%`; return d; }));
      this.el.bossParts.replaceChildren(...parts.map((p) => { const d = document.createElement('div'); d.className = 'pt ' + (p.kind ?? ''); d.innerHTML = `${p.label ? `<span>${p.label}</span>` : ''}<s><u></u></s>`; return d; }));
    }
    info.notches.forEach((n, i) => (this.el.bossNotches.children[i] as HTMLElement | undefined)?.classList.toggle('past', f < n));
    parts.forEach((p, i) => {
      const d = this.el.bossParts.children[i] as HTMLElement | undefined; if (!d) return;
      (d.querySelector('u') as HTMLElement).style.width = `${p.v * 100}%`; d.classList.toggle('gone', p.v <= 0);
    });
    const st = this.bossIntro > 0 ? 'TARGET ACQUIRED' : info.status ?? '';
    if (this.el.bossStatus.textContent !== st) this.el.bossStatus.textContent = st;
    this.el.bossStatus.classList.toggle('alert', !!info.alert && this.bossIntro <= 0);
  }
  private subFull = ''; private subN = 0; private subOn = false;
  subtitle(s: { who: Speaker; text: string } | null) {
    if (!s) { if (this.subOn) { this.el.sub.classList.remove('on'); this.subOn = false; } return; }
    this.subOn = true;
    this.el.sub.classList.add('on');
    this.el.sub.className = 'on ' + s.who;
    this.el.subWho.textContent = WHO_LABEL[s.who];
    this.subFull = s.text; this.subN = 0; this.el.subText.textContent = '';
  }
  private log: { who: Speaker; text: string }[] = [];
  logLine(who: Speaker, text: string) {
    this.log.push({ who, text }); if (this.log.length > 14) this.log.shift();
    const el = $('commslog-list'); el.innerHTML = '';
    for (const l of this.log) { const d = document.createElement('div'); d.className = 'cl ' + l.who; d.innerHTML = `<b>${WHO_LABEL[l.who]}</b>`; d.append(document.createTextNode(l.text)); el.appendChild(d); }
  }
  commsLog(show: boolean) { $('commslog').classList.toggle('on', show && this.log.length > 0); }
  private captionGen = 0;
  /** typed caption card (cold open). No lines: the card fades out where it stands and stops typing (a skip). */
  caption(lines: string[]) {
    const c = $('caption'), gen = ++this.captionGen, live = () => gen === this.captionGen;
    if (!lines.length) { c.classList.remove('on'); return; }
    c.innerHTML = ''; c.classList.add('on');
    let delay = 0.3;
    for (const l of lines) {
      const d = document.createElement('div'); c.appendChild(d);
      setTimeout(() => { let i = 0; const iv = setInterval(() => { if (!live()) { clearInterval(iv); return; } d.textContent = l.slice(0, ++i) + (i < l.length ? '▌' : ''); if (i >= l.length) clearInterval(iv); }, 28); }, delay * 1000);
      delay += l.length * 0.028 + 0.35;
    }
    setTimeout(() => { if (live()) c.classList.remove('on'); }, (delay + 2.6) * 1000);
  }
  damageFrom(from: THREE.Vector3, p: Player, amount = 0) {
    const d = from.clone().sub(p.pos);
    const ang = Math.atan2(d.x, -d.z) + p.yaw; // clockwise from straight ahead, as CSS turns
    const el = document.createElement('div'); el.className = 'arc';
    el.style.transform = `translate(-50%,-50%) rotate(${ang}rad)`;
    const k = Math.min(1, amount / T.hurt.full);
    el.style.setProperty('--w', `${(6 + 12 * k).toFixed(1)}px`);
    this.el.dmg.appendChild(el); this.dmgArcs.push({ el, t: T.hurt.edge });
    // the edge of the visor reddens on that side: ahead at the top, behind at the bottom
    this.el.vignette.style.setProperty('--hx', `${50 - 34 * Math.sin(ang)}%`);
    this.el.vignette.style.setProperty('--hy', `${50 + 34 * Math.cos(ang)}%`);
  }

  private interaction(g: Game, dt: number) {
    const p = g.player, hg = g.handGear;
    let gear = hg.focused;
    const last = this.working;
    if (!gear && last && last.def.kind !== 'button' && g.flags.has(last.def.signal)) this.done = { gear: last, t: 0.95 };
    this.working = gear;
    if (this.done && (gear || (this.done.t -= dt) <= 0)) this.done = null;
    if (!gear && this.done) gear = this.done.gear;
    if (hg.pressing) gear = null; // the hand is on its way: leave the button in clear view
    const state: PromptState = this.done ? 'done' : hg.refused ? 'refused' : hg.engaged ? 'working' : 'idle';
    const pad = document.body.classList.contains('controller');
    if (p.dead) this.action.set(null);
    else if (gear) {
      const verb = state === 'done' ? 'DONE' : state === 'refused' ? 'LOCKED OUT' : gear.def.kind === 'button' ? 'PRESS' : 'HOLD';
      this.action.set({ key: state === 'done' ? '✓' : pad ? '□' : 'E', verb, text: gear.def.label }, gear.progress, state);
    } else this.action.set(null);
    this.brackets.update(g.camera, gear && !p.dead ? gear.grip : null, state);
  }

  /** the visor's focus: a frame that closes in as the glass comes up and shows its power */
  private focus(g: Game) {
    const k = g.focus.amount, el = this.el.focus;
    this.el.hudRoot.classList.toggle('focusing', k > 0.3);
    if (k <= 0) { if (el.style.opacity !== '0') el.style.opacity = '0'; return; }
    el.style.opacity = k.toFixed(3); el.style.setProperty('--k', k.toFixed(3));
    this.el.focusPower.textContent = `×${g.focus.magnification.toFixed(1)}`;
  }

  update(g: Game, dt: number) {
    const p = g.player, w = g.weapons;
    this.focus(g);
    this.interaction(g, dt);
    const hp = Math.max(0, p.health);
    this.el.hp.style.width = `${hp}%`; this.el.hpNum.textContent = String(Math.ceil(hp));
    // health colour: cool white when healthy, amber when hurt, red when critical
    const vit = this.el.hudRoot.querySelector('#vitals') as HTMLElement;
    const [c1, c2, gl] = hp > 60 ? ['#f2fbff', '#9fe8ff', 'rgba(170,230,255,.5)'] : hp > 30 ? ['#ffd27a', '#ff9a30', 'rgba(255,160,48,.55)'] : ['#ff5a5a', '#ff2b3a', 'rgba(255,43,58,.7)'];
    vit.style.setProperty('--hpc', c1); vit.style.setProperty('--hpc2', c2); vit.style.setProperty('--hpg', gl);
    (this.el.sh.closest('.vrow') as HTMLElement).classList.toggle('off', p.shield <= 0);
    this.hpLagV = Math.max(hp, this.hpLagV - dt * 40); this.el.hpLag.style.width = `${this.hpLagV}%`;
    this.el.sh.style.width = `${100 * p.shield / T.player.maxShield}%`; this.el.shNum.textContent = String(Math.ceil(p.shield));
    this.el.hp.classList.toggle('low', hp < 30);
    this.el.ammo.textContent = w.current === 'wrench' ? '∞' : w.ammoText();
    const arm = $('armament'); if (arm.dataset.w !== (w.current ?? '')) arm.dataset.w = w.current ?? '';
    $('ammo-unit').textContent = w.current === 'wrench' ? 'MELEE · HOLD TO CHARGE' : w.current === 'scatter' ? 'SHELLS' : w.current === 'lance' ? 'LANCE ROUNDS' : w.current === 'nova' ? 'NOVA SHELLS' : w.current === 'quench' ? 'CANISTERS · NO HEAT' : w.current ? 'CELLS' : '';
    this.slotT -= dt; $('slots').classList.toggle('flash', this.slotT > 0);
    const quench = w.current === 'quench', load = w.reload.empty ? 0 : w.reload.progress;
    for (const el of $('slots').children as HTMLCollectionOf<HTMLElement>) {
      const id = el.dataset.w as typeof w.current, own = w.owned.has(id!);
      const dry = own && !w.hasAmmo(id!);
      el.className = 'slot' + (own ? '' : ' none') + (id === w.current ? ' cur' : '') + (dry ? ' dry' : '');
      if (id === 'quench') el.style.setProperty('--load', !own || quench || load >= 1 ? '0' : String(load)); // still loading, out of your hands
    }
    this.el.heat.style.width = `${w.current === 'pulse' ? w.heat * 100 : quench ? load * 100 : 0}%`;
    $('heat-label').textContent = !quench ? 'HEAT' : w.reload.ready ? 'READY' : w.reload.empty ? '' : 'LOADING';
    arm.classList.toggle('loading', quench && !w.reload.ready);
    this.el.heat.classList.toggle('over', w.overheated > 0);
    // dash pips: full charges lit, the recharging one fills up
    const pips = this.el.dash.children;
    for (let i = 0; i < pips.length; i++) {
      const pip = pips[i] as HTMLElement, b = pip.firstElementChild as HTMLElement;
      const full = i < p.dashCharges, filling = i === p.dashCharges;
      pip.className = full ? 'full' : filling ? 'fill' : '';
      b.style.width = full ? '100%' : filling ? `${Math.max(0, 1 - p.dashRecharge / T.player.dashRecharge) * 100}%` : '0';
    }
    // chain
    if (g.chain > 1) { this.el.chain.style.opacity = '1'; this.el.chain.firstChild!.textContent = `CHAIN ×${g.chain} `; this.el.chainBar.style.width = `${(g.chainT / 3) * 100}%`; }
    else this.el.chain.style.opacity = '0';
    this.el.overclock.style.display = g.overclock > 0 ? 'block' : 'none';
    // toast & markers
    this.toastT -= dt; if (this.toastT <= 0) this.el.toast.style.opacity = '0';
    this.hitT -= dt; if (this.hitT <= 0) this.el.hit.className = 'hm';
    this.zoneT -= dt; this.el.zone.style.opacity = this.zoneT > 0 ? String(Math.min(1, this.zoneT)) : '0';
    // frost overlay + hurt vignette
    const lowHp = p.critical * (0.08 + p.beatPulse * 0.18);
    this.el.hudRoot.classList.toggle('critical', p.critical > 0.3 && !p.dead);
    this.frostV += (Math.max(this.frostTarget, p.frostSlow > 0 ? 0.5 : 0, p.dead ? 1 : 0) - this.frostV) * Math.min(1, dt * 3);
    this.el.frost.style.opacity = String(this.frostV);
    this.breath(g, dt);
    this.el.vignette.style.opacity = String(Math.min(1, p.hurtFlash + lowHp));
    for (let i = this.dmgArcs.length - 1; i >= 0; i--) { const a = this.dmgArcs[i]; a.t -= dt; a.el.style.opacity = String(Math.max(0, a.t)); if (a.t <= 0) { a.el.remove(); this.dmgArcs.splice(i, 1); } }
    this.cine(g.guide.frame);
    this.stationHeat.update(g.stationHeat, dt);
    this.updateMarkers(g); this.updateObjective(g); this.updateInbound(g);
    if (this.subOn && this.subN < this.subFull.length) { this.subN = Math.min(this.subFull.length, this.subN + dt * 70); const n = Math.ceil(this.subN), rest = document.createElement('span'); rest.className = 'rest'; rest.textContent = this.subFull.slice(n); this.el.subText.replaceChildren(document.createTextNode(this.subFull.slice(0, n)), rest); }
    // boss
    this.updateBoss(g, dt);
    // crosshair spread
    const spread = 6 + Math.min(14, w.burst * 1.2);
    this.el.cross.style.setProperty('--s', `${spread}px`);
    const wide = w.current === 'scatter';
    this.el.cross.classList.toggle('wide', wide);
    if (wide) {
      const px = innerHeight / 2 / Math.tan(g.camera.fov * Math.PI / 360); // pixels for a tangent of 1
      this.el.cross.style.setProperty('--rx', `${(T.scatter.across * px).toFixed(1)}px`);
      this.el.cross.style.setProperty('--ry', `${(T.scatter.up * px).toFixed(1)}px`);
    }
    this.el.cross.classList.toggle('charged', w.wind.ready && !p.dead);
    if (p.dead) this.chargeRing.reset(); else this.chargeRing.update(w.wind, dt, g.enemies.find((e) => e.boss && !e.dead && e.alerted && e.pos.distanceTo(p.pos) < 16)?.chargedDoes);
  }
}
