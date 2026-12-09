import type { Game, Speaker } from '../game/game';
import type { Enemy, BossBar } from '../game/enemies';
import type { Card } from '../game/level';
import { KEYS } from '../game/keys';
import type { Player } from '../game/player';
import * as THREE from 'three';
import { T } from '../tuning';

const $ = (id: string) => document.getElementById(id)!;

export class Hud {
  private el = {
    hp: $('hp-fill'), hpLag: $('hp-lag'), hpNum: $('hp-num'), sh: $('sh-fill'), shNum: $('sh-num'),
    ammo: $('ammo'), weapon: $('weapon'), chain: $('chain'), chainBar: $('chain-bar'), cards: $('cards'),
    toast: $('toast'), sub: $('subtitle'), subWho: $('sub-who'), subText: $('sub-text'), prompt: $('prompt'),
    hit: $('hitmarker'), sticker: $('sticker'), frost: $('frost'), vignette: $('hurt'), zone: $('zone'),
    boss: $('boss'), bossName: $('boss-name'), bossSub: $('boss-sub'), bossFill: $('boss-fill'), bossLag: $('boss-lag'), bossArmour: $('boss-armour'),
    bossPhase: $('boss-phase'), bossStatus: $('boss-status'), bossParts: $('boss-parts'), bossNotches: $('boss-notches'), fade: $('fade'), dash: $('dash'), heat: $('heat'),
    dmg: $('dmgdir'), overclock: $('overclock'), cross: $('crosshair'), hudRoot: $('hud'),
    hostiles: $('hostiles'), hostN: $('host-n'), markers: $('markers'),
  };
  constructor() {
    // frost creeping in from the visor's edges (no sunrays): crystals drawn once into a texture
    const c = document.createElement('canvas'); c.width = 800; c.height = 450; const x = c.getContext('2d')!;
    let seed = 31; const r = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    const g = x.createRadialGradient(400, 225, 120, 400, 225, 470); g.addColorStop(0, 'rgba(220,240,255,0)'); g.addColorStop(0.7, 'rgba(220,240,255,.35)'); g.addColorStop(1, 'rgba(235,248,255,.9)');
    x.fillStyle = g; x.fillRect(0, 0, 800, 450); x.lineCap = 'round';
    const fern = (px: number, py: number, a: number, len: number, w: number, d: number): void => {
      if (d <= 0) return; const ex = px + Math.cos(a) * len, ey = py + Math.sin(a) * len;
      x.strokeStyle = `rgba(245,252,255,${0.2 + d * 0.12})`; x.lineWidth = w; x.beginPath(); x.moveTo(px, py); x.lineTo(ex, ey); x.stroke();
      for (let k = 1; k <= 3; k++) { const t = k / 4, bx = px + (ex - px) * t, by = py + (ey - py) * t; fern(bx, by, a + 1, len * 0.4, w * 0.6, d - 1); fern(bx, by, a - 1, len * 0.4, w * 0.6, d - 1); }
      fern(ex, ey, a + (r() - 0.5) * 0.4, len * 0.65, w * 0.8, d - 1);
    };
    for (let i = 0; i < 40; i++) { const s = Math.floor(r() * 4), t = r(); const [px, py, a] = s === 0 ? [t * 800, 0, Math.PI / 2] : s === 1 ? [t * 800, 450, -Math.PI / 2] : s === 2 ? [0, t * 450, 0] : [800, t * 450, Math.PI]; fern(px, py, a + (r() - 0.5), 30 + r() * 60, 2, 4); }
    this.el.frost.style.background = `url(${c.toDataURL()}) center / 100% 100% no-repeat`;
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
    const eye = g.player.eye();
    const threats = g.enemies.filter((e) => !e.dead && e.alerted && !e.hold && !e.suspended && e.chest.distanceTo(eye) < 38 && !this.tracked.includes(e))
      .sort((a, b) => a.chest.distanceToSquared(eye) - b.chest.distanceToSquared(eye)).slice(0, 8);
    const list = [...this.tracked.filter((e) => e && !e.dead), ...threats];
    while (this.markerEls.length < list.length) { const d = document.createElement('div'); d.className = 'mk'; d.innerHTML = '<i></i>'; this.el.markers.appendChild(d); this.markerEls.push(d); }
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
      el.style.setProperty('--ms', String(straggler ? 1 : 0.8 + 0.7 * Math.max(0, 1 - dist / 25)));
      el.style.transform = `translate(${cx + dx}px, ${cy + dy}px)` + (off ? ` rotate(${Math.atan2(dy, dx) + Math.PI / 2}rad)` : '') + ' scale(var(--ms))';
    });
  }

  /** hidden HUD keeps its layout and its animations frozen mid-flight: display:none would replay every finished
   *  one-shot animation (keycard banner, lock message) when the HUD comes back after a pause */
  show(on: boolean) { const r = this.el.hudRoot; r.style.display = 'block'; r.style.visibility = on ? 'visible' : 'hidden'; r.classList.toggle('held', !on); }
  /** a new level is loading: clear everything the last one left on screen (the comms log stays: it's your memory) */
  reset() {
    this.boss('', '', true); this.objective(null); this.hostiles(-1, []); this.subtitle(null); this.prompt('');
    this.frostTarget = 0; this.frostV = 0; this.toastT = 0; this.zoneT = 0; this.stickerT = 0;
    this.el.toast.style.opacity = '0'; this.hpLagV = 100;
    for (const el of this.markerEls) el.style.display = 'none';
    $('caption').classList.remove('on');
  }
  private slotT = 0;
  /** weapon switched: name under the ammo, and the slot strip brightens for a moment so you see what you carry */
  weapon(name: string) { this.el.weapon.textContent = name; this.slotT = 2; }
  toast(text: string, t: number) { this.el.toast.textContent = text; this.toastT = t; this.el.toast.style.opacity = '1'; this.el.toast.classList.remove('pop'); void this.el.toast.offsetWidth; this.el.toast.classList.add('pop'); }
  prompt(text: string) { this.el.prompt.textContent = text; this.el.prompt.style.opacity = text ? '1' : '0'; }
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
  private obj: { pos: THREE.Vector3; label: string } | null = null;
  /** world-space objective marker (diamond + label + distance); null clears it */
  objective(pos: THREE.Vector3 | null, css = '#fff', label = '') {
    this.obj = pos ? { pos, label } : null;
    const o = $('objective'); o.style.display = pos ? 'block' : 'none'; o.style.color = css;
  }
  private updateObjective(g: Game) {
    if (!this.obj) return;
    const o = $('objective'), W = innerWidth, H = innerHeight;
    const p = this._p.copy(this.obj.pos).project(g.camera);
    let x = (p.x * 0.5 + 0.5) * W, y = (-p.y * 0.5 + 0.5) * H;
    if (p.z > 1) { x = W - x; y = H - 40; }
    x = Math.min(W - 60, Math.max(60, x)); y = Math.min(H - 80, Math.max(60, y));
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
    r.classList.toggle('over', over); r.classList.toggle('hot', !over && h > 0.7);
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
    this.el.subWho.textContent = s.who === 'spark' ? 'SPARK' : 'HALCYON';
    this.subFull = s.text; this.subN = 0; this.el.subText.textContent = '';
  }
  private log: { who: Speaker; text: string }[] = [];
  logLine(who: Speaker, text: string) {
    this.log.push({ who, text }); if (this.log.length > 14) this.log.shift();
    const el = $('commslog-list'); el.innerHTML = '';
    for (const l of this.log) { const d = document.createElement('div'); d.className = 'cl ' + l.who; d.innerHTML = `<b>${l.who === 'spark' ? 'SPARK' : 'HALCYON'}</b>`; d.append(document.createTextNode(l.text)); el.appendChild(d); }
  }
  commsLog(show: boolean) { $('commslog').classList.toggle('on', show && this.log.length > 0); }
  /** typed caption card (cold open) */
  caption(lines: string[]) {
    const c = $('caption'); c.innerHTML = ''; c.classList.add('on');
    let delay = 0.3;
    for (const l of lines) {
      const d = document.createElement('div'); c.appendChild(d);
      setTimeout(() => { let i = 0; const iv = setInterval(() => { d.textContent = l.slice(0, ++i) + (i < l.length ? '▌' : ''); if (i >= l.length) clearInterval(iv); }, 28); }, delay * 1000);
      delay += l.length * 0.028 + 0.35;
    }
    setTimeout(() => c.classList.remove('on'), (delay + 2.6) * 1000);
  }
  damageFrom(from: THREE.Vector3, p: Player) {
    const d = from.clone().sub(p.pos);
    const ang = Math.atan2(d.x, -d.z) + p.yaw; // relative to view
    const el = document.createElement('div'); el.className = 'arc';
    el.style.transform = `translate(-50%,-50%) rotate(${-ang}rad)`;
    this.el.dmg.appendChild(el); this.dmgArcs.push({ el, t: 0.9 });
  }

  update(g: Game, dt: number) {
    const p = g.player, w = g.weapons;
    const hp = Math.max(0, p.health);
    this.el.hp.style.width = `${hp}%`; this.el.hpNum.textContent = String(Math.ceil(hp));
    // health colour: cool white when healthy, amber when hurt, red when critical
    const vit = this.el.hudRoot.querySelector('#vitals') as HTMLElement;
    const [c1, c2, gl] = hp > 60 ? ['#f2fbff', '#9fe8ff', 'rgba(170,230,255,.5)'] : hp > 30 ? ['#ffd27a', '#ff9a30', 'rgba(255,160,48,.55)'] : ['#ff5a5a', '#ff2b3a', 'rgba(255,43,58,.7)'];
    vit.style.setProperty('--hpc', c1); vit.style.setProperty('--hpc2', c2); vit.style.setProperty('--hpg', gl);
    (this.el.sh.closest('.vrow') as HTMLElement).classList.toggle('off', p.shield <= 0.5);
    this.hpLagV = Math.max(hp, this.hpLagV - dt * 40); this.el.hpLag.style.width = `${this.hpLagV}%`;
    this.el.sh.style.width = `${Math.min(100, p.shield)}%`; this.el.shNum.textContent = String(Math.ceil(p.shield));
    this.el.hp.classList.toggle('low', hp < 30);
    this.el.ammo.textContent = w.current === 'wrench' ? '∞' : w.ammoText();
    const arm = $('armament'); if (arm.dataset.w !== (w.current ?? '')) arm.dataset.w = w.current ?? '';
    $('ammo-unit').textContent = w.current === 'wrench' ? 'MELEE · HOLD TO CHARGE' : w.current === 'scatter' ? 'SHELLS' : w.current === 'lance' ? 'LANCE ROUNDS' : w.current === 'nova' ? 'NOVA SHELLS' : w.current ? 'CELLS' : '';
    this.slotT -= dt; $('slots').classList.toggle('flash', this.slotT > 0);
    for (const el of $('slots').children as HTMLCollectionOf<HTMLElement>) {
      const id = el.dataset.w as typeof w.current, own = w.owned.has(id!);
      const dry = own && !w.hasAmmo(id!);
      el.className = 'slot' + (own ? '' : ' none') + (id === w.current ? ' cur' : '') + (dry ? ' dry' : '');
    }
    this.el.heat.style.width = `${w.current === 'pulse' ? w.heat * 100 : 0}%`;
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
    this.el.vignette.style.opacity = String(Math.min(1, p.hurtFlash + lowHp));
    for (let i = this.dmgArcs.length - 1; i >= 0; i--) { const a = this.dmgArcs[i]; a.t -= dt; a.el.style.opacity = String(Math.max(0, a.t)); if (a.t <= 0) { a.el.remove(); this.dmgArcs.splice(i, 1); } }
    this.updateMarkers(g); this.updateObjective(g);
    if (this.subOn && this.subN < this.subFull.length) { this.subN = Math.min(this.subFull.length, this.subN + dt * 70); const n = Math.ceil(this.subN), rest = document.createElement('span'); rest.className = 'rest'; rest.textContent = this.subFull.slice(n); this.el.subText.replaceChildren(document.createTextNode(this.subFull.slice(0, n)), rest); }
    // boss
    this.updateBoss(g, dt);
    // crosshair spread
    const spread = 6 + Math.min(14, w.burst * 1.2) + (w.current === 'scatter' ? 10 : 0);
    this.el.cross.style.setProperty('--s', `${spread}px`);
    this.el.cross.classList.toggle('charged', w.current === 'wrench' && w.charge >= 1);
  }
}
