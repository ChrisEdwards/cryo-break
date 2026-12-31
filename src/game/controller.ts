import { T } from '../tuning';
import type { Input } from './player';

// Browser standard mapping, named for DualShock 4.
export const B = {
  cross: 0, circle: 1, square: 2, triangle: 3, l1: 4, r1: 5, l2: 6, r2: 7,
  share: 8, options: 9, l3: 10, r3: 11, up: 12, down: 13, left: 14, right: 15, touch: 17,
};

function stick(x: number, y: number, dead: number, curve: number) {
  const length = Math.hypot(x, y);
  if (length <= dead) return [0, 0];
  const scale = Math.min(1, (length - dead) / (T.pad.outer - dead)) ** curve / length;
  return [x * scale, y * scale];
}

type Pad = Pick<Gamepad, 'connected' | 'mapping' | 'index' | 'axes' | 'buttons'>;
const touched = (p: Pad) => p.buttons.some(b => b.pressed) || p.axes.slice(0, 4).some(a => Math.abs(a) > T.pad.menuThreshold);

export class Controller {
  private index = -1;
  private buttons = 0;
  private edges = 0;
  private blocked = 0;
  x = 0; y = 0;
  aimX = 0; aimY = 0;
  sensitivity = 1;
  dead: number = T.pad.dead;
  active = false;
  lost = false;

  down(button: number) { return !!(this.buttons & ~this.blocked & (1 << button)); }
  hit(button: number) { return !!(this.edges & (1 << button)); }
  /** the pad in hand, with its motors */
  held<P extends Pick<Gamepad, 'index'>>(pads: readonly (P | null)[]) { return pads.find((p) => p?.index === this.index) ?? null; }
  // A held menu confirmation must never jump or skip the opening.
  suppressHeld() { this.blocked = this.buttons; this.edges = 0; }

  poll(pads: readonly (Pad | null)[]) {
    const ready = pads.filter(p => p?.connected && p.mapping === 'standard');
    this.lost = this.index >= 0 && !ready.some(p => p!.index === this.index);
    // Follow the one in the player's hands: a second pad, or a device that only calls itself one, may come first in the list.
    const held = ready.find(p => p!.index === this.index);
    const pad = this.lost ? null : held && touched(held) ? held : ready.find(p => touched(p!)) ?? held ?? ready[0];
    this.index = pad?.index ?? -1;
    const axes = pad?.axes ?? [];
    [this.x, this.y] = stick(axes[0] ?? 0, axes[1] ?? 0, this.dead, 1);
    [this.aimX, this.aimY] = stick(axes[2] ?? 0, axes[3] ?? 0, this.dead, T.pad.curve);
    let mask = 0;
    pad?.buttons.forEach((b, i) => {
      if (b.pressed || b.value >= T.pad.trigger) mask |= 1 << i;
    });
    this.blocked &= mask;
    this.edges = mask & ~this.buttons;
    this.buttons = mask;
    this.active = !!(this.edges || this.x || this.y || this.aimX || this.aimY);
  }

  apply(input: Input, dt: number, mouseSensitivity: number) {
    input.padKeys.clear();
    input.strafe = this.x; input.forward = -this.y;
    // Join the existing look path before inversion, scripted camera restraint and weapon sway.
    const gain = this.sensitivity * (this.down(B.l2) ? T.pad.precision : 1) * Math.min(dt, 0.05) / mouseSensitivity;
    input.mouseDX += this.aimX * T.pad.yaw * gain;
    input.mouseDY += this.aimY * T.pad.pitch * gain;
    input.padFocus = this.down(B.l2);
    input.padFire = this.down(B.r2);
    if (this.hit(B.r2)) input.firePressed = true;
    if (this.down(B.cross)) input.padKeys.add('Space');
    if (this.down(B.square)) input.padKeys.add('KeyE');
    if (this.down(B.touch) || this.down(B.share)) input.padKeys.add('Tab');
    if (this.hit(B.cross)) input.pressed.add('Space');
    if (this.hit(B.square)) input.pressed.add('KeyE');
    if (this.hit(B.circle) || this.hit(B.l3)) input.pressed.add('ShiftLeft');
    if (this.hit(B.r1) || this.hit(B.triangle)) input.wheel++;
    if (this.hit(B.l1)) input.wheel--;
    if (this.hit(B.r3)) input.pressed.add('Digit1');
    if (this.hit(B.up)) input.pressed.add('Digit2');
    if (this.hit(B.right)) input.pressed.add('Digit3');
    if (this.hit(B.left)) input.pressed.add('Digit4');
    if (this.hit(B.down)) input.pressed.add('Digit5');
  }
}
