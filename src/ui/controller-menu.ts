import { B, type Controller } from '../game/controller';
import { T } from '../tuning';

export class ControllerMenu {
  private selected: HTMLElement | null = null;
  private direction = 0;
  private repeatAt = 0;

  private select(el: HTMLElement | null) {
    this.selected?.classList.remove('pad-focus');
    this.selected = el;
    el?.classList.add('pad-focus');
    el?.scrollIntoView({ block: 'nearest' });
  }

  clear() { this.select(null); this.direction = 0; }

  update(pad: Controller, now: number) {
    const x = Number(pad.down(B.right) || pad.x > T.pad.menuThreshold) - Number(pad.down(B.left) || pad.x < -T.pad.menuThreshold);
    const y = Number(pad.down(B.down) || pad.y > T.pad.menuThreshold) - Number(pad.down(B.up) || pad.y < -T.pad.menuThreshold);
    const dir = y * 2 || x;
    const move = dir && (dir !== this.direction || now >= this.repeatAt);
    if (move) this.repeatAt = now + (dir === this.direction ? T.pad.repeat : T.pad.repeatDelay);
    this.direction = dir;
    if (!move && !pad.active && this.selected?.closest('.screen.on')) return;

    const screen = document.querySelector<HTMLElement>('.screen.on:not(#swap)');
    if (!screen) return;
    const items = [...screen.querySelectorAll<HTMLElement>('button, input')].filter(el => el.getClientRects().length);
    if (!items.length) return;
    if (!this.selected || !items.includes(this.selected)) {
      this.select(items.find(el => el.matches('.mbtns .primary, .set-tab.on, #resumeBtn')) ?? items[0]);
    }
    const current = this.selected!;
    if (pad.hit(B.circle)) {
      if (screen.id === 'settings') screen.querySelector<HTMLElement>('.set-foot .primary')?.click();
      else if (screen.id === 'pause') document.getElementById('resumeBtn')!.click();
      else if (screen.querySelector('#lvlsel.on')) {
        const levels = document.getElementById('lvlBtn')!;
        levels.click(); this.select(levels);
      }
      return;
    }
    if (pad.hit(B.cross)) {
      current.click();
      if (current.id === 'lvlBtn' && screen.querySelector('#lvlsel.on')) this.select(screen.querySelector('.lcard'));
      return;
    }
    if (!move) return;
    if (!y && current instanceof HTMLInputElement) {
      current.stepUp(x);
      current.dispatchEvent(new Event('input'));
      return;
    }
    // Follow the rendered rows, including wrapped cards and scrollable settings.
    const rect = current.getBoundingClientRect();
    let best: HTMLElement | null = null, score = Infinity;
    for (const el of items) {
      const r = el.getBoundingClientRect();
      const dx = r.left - rect.left + (r.width - rect.width) / 2;
      const dy = r.top - rect.top + (r.height - rect.height) / 2;
      const sameRow = Math.abs(dy) < Math.min(rect.height, r.height) / 2;
      if (y ? sameRow || dy * y <= 0 : !sameRow || dx * x <= 0) continue;
      const cost = y ? Math.abs(dy) + Math.abs(dx) * 0.15 : Math.abs(dx);
      if (cost < score) { score = cost; best = el; }
    }
    if (best) this.select(best);
  }
}
