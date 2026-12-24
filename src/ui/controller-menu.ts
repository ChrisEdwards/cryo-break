import { B, type Controller } from '../game/controller';
import { T } from '../tuning';

interface Hooks {
  /** the settings' next tab (1) or the one before (-1) */
  turnTab(by: number): void;
  /** take back a "SURE?" */
  disarm(): void;
  sound(name: 'ui_click' | 'ui_confirm'): void;
}
type Hint = [buttons: string, does: string];

/**
 * The menus from a controller, the way PlayStation games do it: ✕ selects, ○ goes back one step, D-pad or left stick moves
 * (and changes the value of a setting), L1 / R1 turn the settings' tabs, the right stick scrolls. Options is main.ts's.
 */
export class ControllerMenu {
  private selected: HTMLElement | null = null;
  private screen: HTMLElement | null = null;
  private openedAt = 0;
  /** where you were on each screen, by id or data-nav: settings are drawn anew on every tab */
  private places = new Map<string, string>();
  private direction = 0;
  private repeatAt = 0;
  private repeats = 0;
  private hints = document.getElementById('padhints')!;
  private hinted = '';
  constructor(private hooks: Hooks) {}

  private select(el: HTMLElement | null) {
    if (this.selected !== el) this.selected?.classList.remove('pad-focus');
    this.selected = el;
    if (!el) return;
    el.classList.add('pad-focus');
    if (this.screen) this.places.set(this.screen.id, key(el));
    el.scrollIntoView({ block: 'nearest' });
  }

  /** The mouse or keyboard took over: the place is kept. */
  hide() { this.select(null); this.direction = 0; }
  /** The menus open anew. */
  clear() { this.hide(); this.places.clear(); this.screen = null; }

  update(pad: Controller, now: number, dt: number) {
    const screen = document.querySelector<HTMLElement>('.screen.on');
    if (!screen) return;
    if (screen !== this.screen) { this.screen = screen; this.openedAt = now; this.select(null); }
    const settings = screen.id === 'settings';

    const [dx, dy] = heading(pad), dir = dy * 2 || dx, fresh = dir !== this.direction;
    const move = !!dir && (fresh || now >= this.repeatAt);
    if (move) { this.repeats = fresh ? 0 : this.repeats + 1; this.repeatAt = now + (fresh ? T.pad.repeatDelay : T.pad.repeat); }
    this.direction = dir;

    if (settings && (pad.hit(B.l1) || pad.hit(B.r1))) {
      this.hooks.turnTab(pad.hit(B.r1) ? 1 : -1); this.hooks.sound('ui_click');
      this.places.delete(screen.id); this.select(null);
    }

    const items = [...screen.querySelectorAll<HTMLElement>(settings ? '[data-nav]' : 'button')].filter(el => el.getClientRects().length);
    if (!items.length) return;
    if (!this.selected || !items.includes(this.selected)) {
      const place = this.places.get(screen.id), shown = !!this.selected;
      this.select(items.find(el => key(el) === place) ?? items.find(el => el.matches('.mbtns .primary, #resumeBtn')) ?? items[0]!);
      // Nothing was marked yet: a direction only shows where you are.
      if (!shown && move) { this.hint(screen); return; }
    }
    const current = this.selected!;
    if (pad.aimY) (screen.querySelector('.set-list') ?? screen).scrollTop += pad.aimY * T.pad.scroll * Math.min(dt, 0.05);

    // The report comes up in the middle of a jump: don't let that press answer it.
    const ready = screen.id !== 'report' || now - this.openedAt > T.pad.reportGuard;
    if (pad.hit(B.circle)) this.back(screen);
    else if (pad.hit(B.cross) && ready) this.confirm(screen, current);
    else if (move && dy) this.step(items, current, 0, dy, fresh);
    else if (move && dx) {
      if (current.matches('.set-row')) { if (adjust(current, dx, this.repeats)) this.hooks.sound('ui_click'); }
      else this.step(items, current, dx, 0, fresh);
    }
    this.hint(screen);
  }

  private confirm(screen: HTMLElement, el: HTMLElement) {
    if (el.matches('.set-row')) { if (press(el)) this.hooks.sound('ui_click'); return; }
    this.hooks.sound('ui_confirm');
    el.click();
    if (el.id === 'lvlBtn' && screen.querySelector('#lvlsel.on')) this.select(screen.querySelector('.lcard'));
  }

  /** One step back, never two: a "SURE?", then the level list or the settings, then the pause menu. */
  private back(screen: HTMLElement) {
    if (screen.querySelector('.btn.armed')) this.hooks.disarm();
    else if (screen.id === 'settings') screen.querySelector<HTMLElement>('[data-nav=back]')?.click();
    else if (screen.id === 'pause') document.getElementById('resumeBtn')!.click();
    else if (screen.querySelector('#lvlsel.on')) { const levels = document.getElementById('lvlBtn')!; levels.click(); this.select(levels); }
    else return;
    this.hooks.sound('ui_click');
  }

  /** Follow the rendered rows, including wrapped cards. A fresh press past the last row comes round to the first. */
  private step(items: HTMLElement[], from: HTMLElement, x: number, y: number, wrap: boolean) {
    const rows = items.filter(el => el.matches('.set-row'));
    if (y && rows.length) {
      // In list order: a setting scrolled out of sight is drawn, as far as its place tells, below the buttons at the foot.
      const n = rows.length + 1, i = rows.indexOf(from), to = (i < 0 ? n - 1 : i) + y;
      if (wrap || (to >= 0 && to < n)) this.go(from, rows[(to + n) % n] ?? items.find(el => el.dataset.nav === 'back')!);
      return;
    }
    const rect = from.getBoundingClientRect();
    let best: HTMLElement | null = null, score = Infinity, round: HTMLElement | null = null, far = 0;
    for (const el of items) {
      const r = el.getBoundingClientRect();
      const dx = r.left - rect.left + (r.width - rect.width) / 2;
      const dy = r.top - rect.top + (r.height - rect.height) / 2;
      const sameRow = Math.abs(dy) < Math.min(rect.height, r.height) / 2;
      if (y && !sameRow && -dy * y > far + 1) { far = -dy * y; round = el; }
      if (y ? sameRow || dy * y <= 0 : !sameRow || dx * x <= 0) continue;
      const cost = y ? Math.abs(dy) + Math.abs(dx) * 0.15 : Math.abs(dx);
      if (cost < score) { score = cost; best = el; }
    }
    this.go(from, best ?? (wrap ? round : null));
  }
  private go(from: HTMLElement, to: HTMLElement | null) {
    if (!to) return;
    if (from.matches('.armed')) this.hooks.disarm();
    this.select(to); this.hooks.sound('ui_click');
  }

  private hint(screen: HTMLElement) {
    const el = this.selected, row = el?.matches('.set-row');
    const list: Hint[] = [];
    if (row) list.push(['◀ ▶', 'Change']);
    if (!row || !el!.querySelector('input')) list.push(['✕', row ? 'Switch' : el?.matches('.armed') ? 'Confirm' : 'Select']);
    if (screen.querySelector('.btn.armed')) list.push(['○', 'Cancel']);
    else if (screen.id === 'pause') list.push(['○', 'Resume']);
    else if (screen.id === 'settings' || screen.querySelector('#lvlsel.on')) list.push(['○', 'Back']);
    const text = JSON.stringify(list);
    if (text === this.hinted) return;
    this.hinted = text;
    this.hints.replaceChildren(...list.map(([button, does]) => {
      const span = document.createElement('span'), cap = document.createElement('kbd');
      cap.textContent = cap.dataset.b = button; span.append(cap, does); return span;
    }));
  }
}

const key = (el: HTMLElement) => el.dataset.nav ?? el.id;

/** Where the D-pad or the left stick points, one way at a time: a stick is never pushed quite straight. */
function heading(pad: Controller): [number, number] {
  const x = Number(pad.down(B.right)) - Number(pad.down(B.left)), y = Number(pad.down(B.down)) - Number(pad.down(B.up));
  if (x || y) return y ? [0, y] : [x, 0];
  const across = Math.abs(pad.x) > Math.abs(pad.y);
  if (Math.abs(across ? pad.x : pad.y) < T.pad.menuThreshold) return [0, 0];
  return across ? [Math.sign(pad.x), 0] : [0, Math.sign(pad.y)];
}

/** Left / right on a setting. A slider moves one step a press, and faster the longer it is held. */
function adjust(row: HTMLElement, by: number, held: number): boolean {
  const range = row.querySelector<HTMLInputElement>('input[type=range]');
  if (range) {
    const was = range.value, steps = (Number(range.max) - Number(range.min)) / Number(range.step);
    range.stepUp(by * Math.max(1, Math.round(Math.min(1, held / 12) * steps / 20)));
    if (range.value === was) return false;
    range.dispatchEvent(new Event('input')); return true;
  }
  const toggle = row.querySelector<HTMLElement>('.set-toggle');
  if (toggle) { if (toggle.classList.contains('on') === by > 0) return false; toggle.click(); return true; }
  const options = [...row.querySelectorAll<HTMLElement>('.set-seg button')], next = options[options.findIndex(o => o.classList.contains('on')) + by];
  next?.click(); return !!next;
}

/** ✕ on a setting: flip a switch, or the next choice, round to the first. */
function press(row: HTMLElement): boolean {
  const toggle = row.querySelector<HTMLElement>('.set-toggle');
  if (toggle) { toggle.click(); return true; }
  const options = [...row.querySelectorAll<HTMLElement>('.set-seg button')];
  if (!options.length) return false;
  options[(options.findIndex(o => o.classList.contains('on')) + 1) % options.length]!.click(); return true;
}
